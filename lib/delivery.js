import { diagnostic } from './i18n.js'
import { createHash, randomUUID } from 'node:crypto'
import { check, requireId } from './api.js'
import { validateModel } from './override.js'
import { SEND } from './capabilities.js'
import { catalog, sameFolder } from './relations.js'

export function validateEnvelope(rows, args) {
  const from = rows.get(requireId(args.sessionId))
  const to = rows.get(requireId(args.targetId))
  check(from && to, diagnostic('send.missing'), 404)
  check(from.id !== to.id, diagnostic('send.self'))
  check(!from.archived && !to.archived, diagnostic('send.archived'), 409)
  check(
    to.title === args.expected?.title &&
      to.cwd === args.expected?.cwd &&
      to.host === args.expected?.host &&
      to.hostCwd === args.expected?.hostCwd,
    diagnostic('send.changed'),
    409,
  )
  check(sameFolder(from, to) || args.confirmFolder === true, diagnostic('send.folder'), 403)
  check(
    typeof args.text === 'string' && args.text.trim() && args.text.isWellFormed(),
    diagnostic('send.empty'),
  )
  check(Buffer.byteLength(args.text) <= 256 * 1024, diagnostic('send.long'), 413)
  return { from, to }
}

export function signature({ sessionId, targetId, expected, text, confirmFolder, replyTo, selection }) {
  return createHash('sha256')
    .update(
      JSON.stringify([
        sessionId,
        targetId,
        expected?.title,
        expected?.cwd,
        expected?.host,
        expected?.hostCwd,
        text,
        confirmFolder === true,
        replyTo,
        selection,
      ]),
    )
    .digest('hex')
}

export function deliveryService(ctx, store, manual, log) {
  const active = new Map()
  async function deliver(args, hash, signal) {
    const key = args.requestId
    const prior = store.outbox.get(key)
    if (prior) {
      check(prior.hash === hash, diagnostic('send.reuse'), 409)
      check(prior.messageId, diagnostic('send.unconfirmed'), 409)
      return { messageId: prior.messageId, duplicate: true }
    }
    const { from, to } = validateEnvelope(await catalog(ctx, store, signal), args)
    if (args.replyTo !== undefined) {
      const ref = store.receipts.get(requireId(args.replyTo))
      check(ref?.from === to.id && ref.to === from.id, diagnostic('send.reply'), 409)
    }
    const actor = await ctx.sessionController.resolveAgent(from.id)
    check(actor.agent && actor.agent.session.header.origin !== 'subagent', diagnostic('send.source'), 403)
    const agent = actor.agent
    check(agent.ctx.tools.get(SEND, agent), diagnostic('send.enable'), 403)
    const route = await validateModel(ctx, to.id, args.selection, signal)
    if (route) validateEnvelope(await catalog(ctx, store, signal), args)
    signal.throwIfAborted()
    const record = {
      from: from.id,
      to: to.id,
      hash,
      time: Date.now(),
      ...(route ? { route } : {}),
      ...(args.replyTo ? { replyTo: args.replyTo } : {}),
    }
    await store.outbox.put(key, record)
    const id = 'sidechat-plus-' + randomUUID()
    manual.set(id, { from: from.id, to: to.id, selection: route?.selection })
    try {
      // Use the host pipeline, including policy, permission, guard and archive checks.
      const { results } = await ctx.agents.withInitiator(agent, () =>
        agent.ctx.tools.execute({
          calls: [
            {
              type: 'tool-call',
              id,
              name: SEND,
              arguments: JSON.stringify({ session_id: to.id, message: args.text }),
            },
          ],
          agent,
          signal,
        }),
      )
      const result = results[0]?.result
      check(!result?.isError, diagnostic('send.failed'), 409)
      const messageId = result?.value?.message_id
      check(typeof messageId === 'string', diagnostic('send.check'), 409)
      await store.outbox.put(key, { ...record, messageId })
      return { messageId, duplicate: false }
    } finally {
      manual.delete(id)
    }
  }
  function send(args, signal) {
    const key = args.requestId
    check(typeof key === 'string' && /^[a-z0-9-]{16,80}$/i.test(key), diagnostic('send.id'))
    const hash = signature(args)
    const task = active.get(key)
    if (task) {
      check(task.hash === hash, diagnostic('send.duplicate'), 409)
      return task.promise
    }
    const promise = deliver(args, hash, signal).finally(() => active.delete(key))
    active.set(key, { hash, promise })
    return promise
  }
  const pending = new Set()
  // Record only delivery IDs, sequence and participants. Receipts also cover native model handoffs.
  ctx.on('session/event', (session, event) => {
    // Native send_message uses the same relay source as session_send_message.
    // A delegation and both directions of its private conversation belong to
    // the native tree, even when one endpoint is an ordinary root session.
    if (
      session.header.origin === 'subagent' ||
      event.type !== 'agent/inbox/spliced' ||
      event.seq < session.inheritedEventCount
    )
      return
    for (const message of event.data.inserted) {
      const src = message.source
      if (src?.kind !== 'agent-message' || src.form !== 'relay' || !src.senderSessionId) continue
      if (ctx.agents.get(src.senderSessionId)?.session.header.origin === 'subagent') continue
      const row = { from: src.senderSessionId, to: session.header.id, seq: event.seq, time: Date.now() }
      const task = store.receipts
        .put(message.id, row)
        .catch(() => log.warn('sidechat-plus: receipt storage unavailable'))
      pending.add(task)
      task.finally(() => pending.delete(task))
    }
  })
  ctx.effect(
    () => async () => {
      await Promise.allSettled([...active.values()].map(t => t.promise))
      await Promise.allSettled([...pending])
    },
    'sidechat-plus: drain receipts',
  )
  return { send }
}
