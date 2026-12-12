const assert = require('node:assert/strict')
const { randomUUID } = require('node:crypto')
module.exports = async ({ ctx, post, a, side, b, c, create, root }) => {
  const envelope = async (from, to, text) => {
    const rows = await post('list', { sessionId: from.id, allFolders: true })
    const { id, title, cwd } = rows.items.find(r => r.id === to.id)
    return { sessionId: from.id, targetId: id, expected: { title, cwd }, text, requestId: randomUUID() }
  }
  const send = async (from, to, text) => {
    const args = await envelope(from, to, text)
    const [first, second] = await Promise.all([post('send', args), post('send', args)])
    assert.equal(first.messageId, second.messageId)
    await to.whenIdle()
    const third = await post('send', args)
    assert.equal(third.duplicate, true)
    assert.equal(first.messageId, third.messageId)
    await post('send', { ...args, text: 'different' }, 409)
    const messages = (await to.session.readEvents()).filter(
      e => e.type === 'user/message' && e.data.id === first.messageId,
    )
    assert.equal(messages.length, 1)
    assert.equal(messages[0].data.source.senderSessionId, from.id)
    assert.equal(messages[0].data.content.at(-1).text, text)
    return first.messageId
  }
  const fork = ctx.agents.get(b),
    later = ctx.agents.get(c)
  const side2 = ctx.agents.get(
    (await ctx.sidechat.fork({ sessionId: a.id, titlePrefix: '测试侧聊' })).sessionId,
  )
  const group = await post('list', { sessionId: a.id, relation: 'side', limit: 1 })
  const rest = await post('list', { sessionId: a.id, relation: 'side', limit: 1, cursor: group.nextCursor })
  assert.notEqual(group.items[0].id, rest.items[0].id)
  const independent = await create()
  const first = await send(a, side, 'A-B-120')
  await send(side, a, 'B-A-223')
  await send(side, side2, 'side-to-side-224')
  await send(side2, side, 'side-back-225')
  await send(later, fork, 'later-fork-226')
  await send(fork, a, 'fork-parent-227')
  await send(a, independent, 'independent-228')
  const second = await post('list', { sessionId: a.id, sideIndex: 2 })
  assert.equal(second.items[0]?.id, side2.id)
  console.log('PASS side ordinal matches recorded order despite later activity, stable list cursors')
  const receipts = ctx.storageDomain.get('sidechat_plus').table('receipts')
  assert.equal(receipts.get(first).from, a.id)
  assert.equal(receipts.size, 7)
  const bad = await envelope(a, side, 'bad')
  await post('send', { ...bad, expected: { ...bad.expected, title: 'renamed' } }, 409)
  await post('send', { ...bad, targetId: a.id }, 400)
  const dir = require('node:path').join(root, 'other')
  require('node:fs').mkdirSync(dir)
  const other = await create((await ctx.workspaceRegistry.create(dir, 'other')).id)
  const cross = await envelope(a, other, 'elsewhere')
  await post('send', cross, 403)
  await post('send', { ...cross, confirmFolder: true })
  await other.whenIdle()
  await post('history', { sessionId: a.id, targetId: other.id }, 403)
  console.log(
    'PASS seven distinct send routes, exact source and content, concurrent retries, stale selection and cross-folder checks',
  )
  const received = (await post('receipts', { sessionId: a.id })).items.find(item => item.id === first)
  assert.equal(received.phase, 'completed', JSON.stringify(received))
  assert.equal(received.message, 'A-B-120')
  assert.equal(received.answer, 'Echo A-B-120')
  assert.equal(received.replyId, undefined)
  const reply = await envelope(side, a, 'reply-331')
  const back = await post('send', { ...reply, replyTo: first })
  await a.whenIdle()
  const ack = (await post('receipts', { sessionId: a.id })).items.find(item => item.id === first)
  assert.equal(ack.replyId, back.messageId)
  const targets = [{ threadId: side.id, messageId: first }]
  const done = await post('wait', { sessionId: a.id, targets, timeoutMs: 500 })
  assert.equal(done.completed[0].phase, 'completed')
  targets[0].afterCursor = done.completed[0].cursor
  assert.equal((await post('wait', { sessionId: a.id, targets, timeoutMs: 10 })).timedOut, true)
  await post('wait', { sessionId: a.id, targets: [{ threadId: fork.id, messageId: first }] }, 403)
  const runTool = require('./tool.cjs')
  const direct = await runTool(ctx, a, 'sidechat_relations', { sideIndex: 2 })
  assert.equal(direct.items.length, 1)
  assert.equal(direct.items[0].id, side2.id)
  const idle = await runTool(ctx, a, 'sidechat_wait', { targets: [{ threadId: side.id }], timeoutMs: 0 })
  assert.equal(idle.completed[0].phase, 'idle')
  const observed = await runTool(ctx, a, 'sidechat_wait', { targets, timeoutMs: 1 })
  assert.equal(observed.timedOut, true)
  assert.equal(observed.observed[0].messageId, first)
  console.log('PASS lossless model-facing relation, history and wait tool results')
  console.log('PASS linked delivery, completion, explicit reply, wait and resume cursors')
  const long = '表格示例\nA | B\n1 | 2\n' + '中文 😊 example\n'.repeat(6200) + 'END-7829'
  const full = await send(a, independent, long)
  const log = await post('history', { sessionId: a.id, targetId: independent.id })
  const firstBlock = log.items.find(m => m.id === full)
  assert.ok(firstBlock.nextOffset)
  let combined = firstBlock.text,
    offset = firstBlock.nextOffset
  while (offset !== null) {
    const {
      items: [piece],
    } = await post('history', {
      sessionId: a.id,
      targetId: independent.id,
      seq: firstBlock.seq,
      offset,
      maxChars: 32000,
    })
    combined += piece.text
    offset = piece.nextOffset
  }
  assert.ok(combined.endsWith(long))
  console.log('PASS long Unicode and Markdown text delivered and read back without truncation')
  return { first, side2, independent, send, envelope }
}
