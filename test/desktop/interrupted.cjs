const assert = require('node:assert/strict')
const { setTimeout: delay } = require('node:timers/promises')

module.exports = async ({ ctx, create, post, requests, holdNext, envelope }) => {
  const sender = await create()
  const target = await create()
  const original = target.model.current()
  const selection = { provider: 'local-audit', model: 'extended', reasoningEffort: 'low' }
  const args = await envelope(sender, target, 'approval and stop')
  const count = requests.length
  const release = holdNext()
  const abort = new AbortController()
  let approval
  let messageId
  const inbox = async () =>
    (await post('receipts', { sessionId: sender.id })).items.find(row => row.id === messageId)
  const wait = afterCursor =>
    post('wait', {
      sessionId: sender.id,
      targets: [{ threadId: target.id, messageId, afterCursor }],
      timeoutMs: 500,
    })
  let cursor
  try {
    messageId = (await post('send', { ...args, selection })).messageId
    for (let n = 0; n < 80 && requests.length === count; n++) await delay(5)
    assert.equal(requests[count].reasoningEffort, 'low')
    assert.equal(requests[count].model, 'extended')
    approval = ctx.approval.request({
      agent: target,
      toolName: 'test-only',
      reason: 'inert approval fixture',
      signal: abort.signal,
    })
    const first = (await wait()).completed[0]
    assert.equal(first.phase, 'attention')
    assert.deepEqual(first.pending, ['approval'])
    const status = await inbox()
    assert.equal(status.phase, 'attention')
    assert.ok(Number.isSafeInteger(status.consumed))
    assert.equal(status.answer, undefined)
    cursor = first.cursor
    ctx.sessionController.cancel({ sessionId: target.id })
  } finally {
    abort.abort()
    release()
    await approval
    await target.whenIdle()
  }
  const stopped = (await wait(cursor)).completed[0]
  assert.equal(stopped.phase, 'aborted')
  assert.equal((await inbox()).phase, 'aborted')
  assert.deepEqual(target.model.current(), original)
  const later = await post('send', await envelope(sender, target, 'later unrelated handoff'))
  await target.whenIdle()
  assert.equal(requests.at(-1).model, original.model)
  const old = await inbox()
  assert.equal(old.phase, 'aborted')
  assert.equal(old.answer, undefined)
  assert.equal(old.replyId, undefined)
  const other = (await post('receipts', { sessionId: sender.id })).items.find(r => r.id === later.messageId)
  assert.equal(other.phase, 'completed')
  assert.equal(other.answer, 'Echo later unrelated handoff')
  console.log(
    'PASS approval on a specific delivery, stop, restored model and no false answer from later work',
  )
}
