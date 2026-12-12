const assert = require('node:assert/strict')
module.exports = async ({ ctx, create, a, say, post }) => {
  const parent = await create(),
    other = await create()
  const started = agent =>
    new Promise(resolve => {
      const off = ctx.on('session/event', (session, event) => {
        if (session.id === agent.id && event.type === 'user/message') {
          off()
          resolve()
        }
      })
    })
  const both = Promise.all([started(parent), started(other)])
  const work = Promise.all([say(parent, 'SLOW-ATTENTION'), say(other, 'SLOW-ATTENTION')])
  await both
  const ac = new AbortController()
  const decision = ctx.approval.request({
    agent: parent,
    toolName: 'test-only',
    reason: 'Local mock, no tool will run',
    signal: ac.signal,
  })
  try {
    const targets = [{ threadId: other.id }, { threadId: parent.id }]
    const result = await post('wait', { sessionId: a.id, targets, timeoutMs: 800 })
    assert.equal(result.completed.length, 1, JSON.stringify(result))
    const ready = result.completed[0]
    assert.equal(ready.threadId, parent.id)
    assert.equal(ready.phase, 'attention')
    assert.deepEqual(ready.pending, ['approval'])
    targets[1].afterCursor = ready.cursor
    const next = await post('wait', { sessionId: a.id, targets, timeoutMs: 5 })
    assert.equal(next.timedOut, true)
    const side = ctx.agents.get((await ctx.sidechat.fork({ sessionId: parent.id })).sessionId)
    const state = agent => ctx.sessionController.state({ sessionId: agent.id }, AbortSignal.timeout(2500))
    assert.deepEqual((await state(side)).pendingInput, [])
    assert.deepEqual((await state(parent)).pendingInput, ['approval'])
    assert.equal((await state(parent)).running, true)
    await say(side, 'CHECK-SIDE-ONLY')
    assert.deepEqual((await state(parent)).pendingInput, ['approval'])
  } finally {
    ac.abort()
    await decision
    await work
  }
  console.log(
    'PASS real host approval wins two-target wait, same cursor does not repeat, side never takes over approval',
  )
}
