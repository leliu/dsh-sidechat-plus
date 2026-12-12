import { diagnostic } from './i18n.js'
import { setTimeout as delay } from 'node:timers/promises'
import { check, requireId } from './api.js'
import { inspect, plain } from './history.js'
import { catalog, sameFolder } from './relations.js'
import { registerTool } from './tools.js'

// A splice proves acceptance. Only consumption of this exact message plus its
// own subsequent turn/end can close it. A busy recipient may finish older work first.
export function track(events, messageId, state, reveal = true, isMail = () => true) {
  let accepted,
    consumed,
    turn,
    ending,
    final,
    finalSeq,
    shared = false,
    relayCount = 0
  for (const { type, data, seq } of events) {
    if (type === 'turn/start' || type === 'step/start') {
      turn = data.turn
      if (type === 'turn/start') relayCount = 0
    }
    if (type === 'agent/inbox/spliced') {
      const message = data.inserted.find(m => m.id === messageId)
      if (message) accepted = message
    }
    // Native tree messages and completion notices can enter the same turn.
    // Only another tracked handoff makes this a shared mail response.
    if (type === 'user/message' && data.source?.kind === 'agent-message' && isMail(data.id)) {
      relayCount++
      if (data.id === messageId) consumed = seq
      if (consumed !== undefined && relayCount > 1) shared = true
    }
    if (consumed === undefined) continue
    if (type === 'assistant/message' && !data.interrupted && (turn === undefined || data.turn === turn)) {
      final = plain(data.message)
      finalSeq = seq
    }
    if (type === 'turn/end' && (turn === undefined || turn === data.turn)) {
      ending = { reason: data.reason.kind, seq }
      turn = data.turn
      break
    }
  }
  const pending = state.pendingInput ?? []
  const phase = ending
    ? ending.reason
    : pending.length
      ? 'attention'
      : consumed !== undefined
        ? 'processing'
        : state.queue?.some(m => m.id === messageId)
          ? 'queued'
          : state.running
            ? 'delivered'
            : 'not-pending'
  const result = {
    phase,
    consumed,
    turn: consumed === undefined ? undefined : turn,
    end: ending?.seq,
    pending: ending ? [] : pending,
    shared,
    cursor: (ending?.seq ?? state.cursor) + ':' + phase + ':' + (ending ? '' : pending.join(',')),
  }
  if (reveal) {
    // The first block is the sender label in Harness relay messages.
    if (accepted) {
      const body = plain({ content: accepted.content.slice(1) })
      result.message = clip(body, 1000)
      result.messageClipped = body.length > 1000
    }
    if (ending?.reason === 'completed' && final) {
      result.answer = clip(final, 2500)
      result.truncated = final.length > 2500
      result.answerSeq = finalSeq
    }
  }
  return result
}

const clip = (text, n) => text.slice(0, /[\uDC00-\uDFFF]/.test(text[n] ?? '') ? n - 1 : n)

function references(store) {
  const replyByRequest = new Map(),
    replyByMessage = new Map()
  for (const [, value] of store.outbox.entries()) {
    if (value.replyTo && value.messageId) {
      replyByRequest.set(value.replyTo, value.messageId)
      replyByMessage.set(value.messageId, value.replyTo)
    }
  }
  return { replyByRequest, replyByMessage }
}

async function receipt(ctx, store, id, entry, state, signal, reveal) {
  return inspect(ctx, entry.to, signal, async lease => {
    const through = Math.min(state.cursor, lease.cursor)
    check(entry.seq <= through, diagnostic('receipts.stale'), 404)
    const events = await lease.data.readEvents(entry.seq, through + 1)
    signal.throwIfAborted()
    return track(events, id, state, reveal, key => key === id || store.receipts.get(key)?.to === entry.to)
  })
}

export async function receipts(ctx, store, { sessionId, cursor = 0, limit = 10 }, signal) {
  const self = requireId(sessionId)
  check(
    Number.isSafeInteger(cursor) && cursor >= 0 && Number.isSafeInteger(limit) && limit >= 1 && limit <= 20,
    diagnostic('receipts.page'),
  )
  const rows = await catalog(ctx, store, signal)
  const current = rows.get(self)
  check(current, diagnostic('receipts.missing'), 404)
  const caller = ctx.agents.get(self)
  const read = !!(caller?.ctx.tools ?? ctx.tools).get('session_event_read', caller)
  const { replyByRequest, replyByMessage } = references(store)
  const records = [...store.receipts.entries()]
    .filter(([, r]) => r.from === self || r.to === self)
    .sort(([a, x], [b, y]) => y.time - x.time || b.localeCompare(a))
  const items = await Promise.all(
    records.slice(cursor, cursor + limit).map(async ([id, r]) => {
      const incoming = r.to === self
      const peer = rows.get(incoming ? r.from : r.to),
        dest = rows.get(r.to)
      const entry = {
        id,
        incoming,
        time: r.time,
        replyTo: replyByMessage.get(id),
        replyId: replyByRequest.get(id),
        peer: peer && { ...peer, otherFolder: !sameFolder(current, peer) },
      }
      if (!dest || !peer) return { ...entry, phase: 'unavailable' }
      if (dest.archived) return { ...entry, phase: 'archived' }
      try {
        const state = await ctx.sessionController.state({ sessionId: r.to }, signal)
        const details = await receipt(
          ctx,
          store,
          id,
          r,
          state,
          signal,
          incoming || (read && sameFolder(current, dest)),
        )
        return { ...details, ...entry }
      } catch {
        signal.throwIfAborted()
        return { ...entry, phase: 'unavailable' }
      }
    }),
  )
  return { items, total: records.length, nextCursor: cursor + limit < records.length ? cursor + limit : null }
}

export async function waitTargets(ctx, store, { sessionId, targets, timeoutMs = 30000 }, signal) {
  check(
    Array.isArray(targets) &&
      targets.length >= 1 &&
      targets.length <= 12 &&
      Number.isSafeInteger(timeoutMs) &&
      timeoutMs >= 0 &&
      timeoutMs <= 120000,
    diagnostic('receipts.count'),
  )
  const rows = await catalog(ctx, store, signal)
  const self = rows.get(requireId(sessionId))
  const jobs = targets.map(target => {
    const row = rows.get(requireId(target?.threadId))
    check(
      row && self && !row.archived && row.id !== self.id && sameFolder(self, row),
      diagnostic('receipts.target'),
      403,
    )
    const record = target.messageId && store.receipts.get(requireId(target.messageId))
    check(
      !target.messageId || (record?.from === self.id && record.to === row.id),
      diagnostic('receipts.id'),
      403,
    )
    return { ...target, record }
  })
  const expiry = Date.now() + timeoutMs
  for (;;) {
    signal.throwIfAborted()
    const observed = await Promise.all(
      jobs.map(async ({ threadId, messageId, afterCursor, record }) => {
        if (ctx.workspaceRegistry.archivedSessionIds.includes(threadId))
          return { threadId, phase: 'archived', cursor: 'archived' }
        const state = await ctx.sessionController.state({ sessionId: threadId }, signal)
        let info
        if (record) info = await receipt(ctx, store, messageId, record, state, signal, false)
        else {
          const phase = state.pendingInput.length ? 'attention' : state.running ? 'running' : 'idle'
          info = {
            phase,
            pending: state.pendingInput,
            cursor: state.cursor + ':' + phase + ':' + state.pendingInput.join(','),
          }
        }
        const ready =
          !['running', 'processing', 'queued', 'delivered'].includes(info.phase) &&
          info.cursor !== afterCursor
        return { threadId, messageId, ...info, ready }
      }),
    )
    const completed = observed.filter(x => x.ready || x.phase === 'archived')
    if (completed.length || Date.now() >= expiry) return { timedOut: !completed.length, completed, observed }
    await delay(Math.min(300, expiry - Date.now()), undefined, { signal })
  }
}

export function registerWait(ctx, store) {
  registerTool(
    ctx,
    'sidechat_wait',
    'Passively wait for any same-folder session to finish or need attention. With a messageId from session_send_message, wait for that exact input. Completion is distinct from a reply. Reuse the returned cursor as afterCursor to skip an already reported state. Timeout does not cancel work.',
    {
      targets: {
        type: 'array',
        minItems: 1,
        maxItems: 12,
        items: {
          type: 'object',
          properties: {
            threadId: { type: 'string' },
            messageId: { type: 'string' },
            afterCursor: { type: 'string' },
          },
          required: ['threadId'],
          additionalProperties: false,
        },
      },
      timeoutMs: { type: 'integer', minimum: 0, maximum: 120000 },
    },
    ['targets'],
    (args, exec) => waitTargets(ctx, store, { ...args, sessionId: exec.agent.id }, exec.signal),
    125000,
  )
}
