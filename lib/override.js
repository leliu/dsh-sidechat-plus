import { forTool, diagnostic } from './i18n.js'
import { AsyncLocalStorage } from 'node:async_hooks'
import { check, requireId } from './api.js'
import { SEND } from './capabilities.js'

const same = (a, b) =>
  a?.provider === b?.provider && a?.model === b?.model && a?.reasoningEffort === b?.reasoningEffort

export async function choices(ctx, id, signal) {
  const model = ctx.agents.get(requireId(id))?.model.current() ?? ctx.agentDefaultModel.currentSelection()
  const provider = model?.provider
  check(provider, diagnostic('model.none'), 409)
  const list = await ctx.llm.listModels(provider)
  signal.throwIfAborted()
  const models = await Promise.all(
    list.map(async row => {
      try {
        const info = await ctx.llm.resolveModelInfo(provider, row.id, signal)
        return {
          id: row.id,
          name: row.name,
          efforts: info.reasoning?.efforts?.map(({ name, id }) => ({ name, id })) ?? [],
        }
      } catch {
        signal.throwIfAborted()
        return null
      }
    }),
  )
  return { provider, models: models.filter(Boolean), current: model }
}

export async function validateModel(ctx, to, choice, signal) {
  if (!choice) return
  const { provider, models } = await choices(ctx, to, signal)
  const entry = models.find(model => model.id === choice.model)
  check(choice.provider === provider && entry, diagnostic('model.changed'), 409)
  const effort = choice.reasoningEffort
  check(!effort || entry.efforts.some(e => e.id === effort), diagnostic('model.effort'), 409)
  const result = await ctx.sessionController.resolveAgent(to)
  check(result.agent?.model?.current()?.provider === provider, diagnostic('model.provider'), 409)
  const state = await ctx.sessionController.state({ sessionId: to }, signal)
  check(!state.running && !state.pendingInput.length && !state.queue?.length, diagnostic('model.busy'), 409)
  const selection = { provider, model: entry.id, ...(effort ? { reasoningEffort: effort } : {}) }
  const previous = result.agent.model.current()
  return { selection, previous, after: state.cursor }
}

// Capture the ID during the official inbox insertion, before the driver
// can claim it or the RPC returns. Both entry points still use the native tool.
export function installRouting(ctx, manual, store, applyOptions) {
  // Recover a route left by an abrupt shutdown only when the last explicit
  // selection is still the one made for this exact incoming message.
  const interrupted = new Map()
  for (const [, record] of store.outbox.entries()) {
    if (record.route && (!interrupted.has(record.to) || record.time >= interrupted.get(record.to).time))
      interrupted.set(record.to, record)
  }
  async function recover({ agent }) {
    const entry = interrupted.get(agent.id)
    if (!entry) return
    interrupted.delete(agent.id)
    if (!same(agent.model.current(), entry.route.selection)) return
    try {
      const events = await agent.session.readEvents(entry.route.after + 1)
      if (restoreNeeded(entry, events, agent.model.current())) agent.model.select(entry.route.previous)
    } catch {
      ctx.logger('sidechat-plus').warn('Unable to check a temporary model choice on resume')
    }
  }
  ctx.on('agent/created', recover, { global: true })
  const restored = Promise.all(ctx.agents.list().map(agent => recover({ agent })))
  const delivery = new AsyncLocalStorage()
  const pending = new Map()
  const turns = new Map()
  ctx.on('tools/execute', (exec, next) => {
    if (exec.name !== SEND) return next()
    const route = manual.get(exec.callId)
    if (route) return route.selection ? delivery.run(route, next) : next()
    return forTool(ctx, () => applyOptions(exec, next, route => delivery.run(route, next)))
  })
  ctx.on(
    'agent/inbox/inserted',
    ({ agent, message }) => {
      const route = delivery.getStore()
      if (
        route?.to === agent.id &&
        message.source?.kind === 'agent-message' &&
        message.source.senderSessionId === route.from
      )
        pending.set(message.id, route.selection)
    },
    { global: true },
  )
  ctx.on(
    'agent/inbox/discarded',
    ({ message }) => {
      pending.delete(message.id)
    },
    { global: true },
  )
  function restore(agent) {
    const saved = turns.get(agent)
    if (!saved) return
    turns.delete(agent)
    if (same(agent.model.current(), saved.selection)) agent.model.select(saved.previous)
  }
  ctx.on(
    'agent/inbox/claimed',
    ({ agent, message, turn }) => {
      const selection = pending.get(message.id)
      pending.delete(message.id)
      if (turns.has(agent) && turns.get(agent).turn !== turn) restore(agent)
      if (!selection || turns.has(agent)) return
      const previous = agent.model.current()
      if (!previous || same(previous, selection)) return
      agent.model.select(selection)
      turns.set(agent, { turn, previous, selection })
    },
    { global: true },
  )
  ctx.on('session/event', (session, event) => {
    if (event.type !== 'turn/end' || turns.size === 0) return
    const agent = ctx.agents.get(session.id)
    const saved = turns.get(agent)
    // Session publication disallows a reentrant append.
    if (saved && saved.turn === event.data.turn)
      queueMicrotask(() => {
        if (turns.get(agent) === saved) restore(agent)
      })
  })
  ctx.effect(
    () => () => {
      for (const [agent] of turns) restore(agent)
      pending.clear()
      delivery.disable()
    },
    'sidechat-plus: restore temporary model selection',
  )
  return restored
}

export function restoreNeeded(record, events, current) {
  const { selection, previous } = record.route
  if (!previous || !selection || same(previous, selection) || !same(current, selection)) return false
  const changes = events.filter(e => e.type === 'model/selection')
  if (changes.length !== 1 || !same(changes[0].data, selection)) return false
  const match = events.find(
    e =>
      e.type === 'agent/inbox/spliced' &&
      e.data.inserted.some(
        m =>
          m.id === record.messageId && m.source?.senderSessionId === record.from && m.source.form === 'relay',
      ),
  )
  if (!match || match.seq >= changes[0].seq) return false
  // A later action by the owner takes precedence even if the model names match.
  return !events.some(
    e => e.seq > changes[0].seq && e.type === 'user/message' && e.data.source?.kind === 'user',
  )
}
