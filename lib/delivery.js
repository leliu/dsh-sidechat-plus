import { createHash, randomUUID } from 'node:crypto'
import { check, requireId } from './api.js'
import { validateModel } from './override.js'
import { SEND } from './capabilities.js'
import { catalog, sameFolder } from './relations.js'

export function validateEnvelope(rows, args) {
  const from = rows.get(requireId(args.sessionId))
  const to = rows.get(requireId(args.targetId))
  check(from && to, '来源或收件会话已不可用。', 404)
  check(from.id !== to.id, '不能发送给当前会话。')
  check(!from.archived && !to.archived, '会话已归档，请先恢复。', 409)
  check(
    to.title === args.expected?.title &&
      to.cwd === args.expected?.cwd &&
      to.host === args.expected?.host &&
      to.hostCwd === args.expected?.hostCwd,
    '收件会话已发生变化，请重新选择。',
    409,
  )
  check(sameFolder(from, to) || args.confirmFolder === true, '请确认向另一个目录发送。', 403)
  check(typeof args.text === 'string' && args.text.trim() && args.text.isWellFormed(), '请输入要发送的内容。')
  check(Buffer.byteLength(args.text) <= 256 * 1024, '消息超过 256 KiB，未发送。请分段或使用文件引用。', 413)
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
      check(prior.hash === hash, '同一发送编号不能换人或更改正文。', 409)
      check(prior.messageId, '上次投递结果暂时无法确认。请先检查收件会话，避免重复发送。', 409)
      return { messageId: prior.messageId, duplicate: true }
    }
    const { from, to } = validateEnvelope(await catalog(ctx, store, signal), args)
    if (args.replyTo !== undefined) {
      const ref = store.receipts.get(requireId(args.replyTo))
      check(ref?.from === to.id && ref.to === from.id, '来信与回复对象不匹配。', 409)
    }
    const actor = await ctx.sessionController.resolveAgent(from.id)
    check(actor.agent && actor.agent.session.header.origin !== 'subagent', '无法使用此发件会话。', 403)
    const agent = actor.agent
    check(agent.ctx.tools.get(SEND, agent), '请启用官方消息投递或检查当前会话权限。', 403)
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
      check(!result?.isError, '官方投递未成功，请检查权限及收件状态。', 409)
      const messageId = result?.value?.message_id
      check(typeof messageId === 'string', '结果尚不明确，请先查看收件会话。', 409)
      await store.outbox.put(key, { ...record, messageId })
      return { messageId, duplicate: false }
    } finally {
      manual.delete(id)
    }
  }
  function send(args, signal) {
    const key = args.requestId
    check(typeof key === 'string' && /^[a-z0-9-]{16,80}$/i.test(key), '缺少唯一发送编号。')
    const hash = signature(args)
    const task = active.get(key)
    if (task) {
      check(task.hash === hash, '同一发送编号不能更改消息。', 409)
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
