const assert = require('node:assert/strict')
const { setTimeout: delay } = require('node:timers/promises')

module.exports = async ({ ctx, create, say, post, requests, holdNext }) => {
  const parent = await create()
  await say(parent, 'INHERIT-530')
  parent.session.append('todo/write', { todos: [{ content: 'Pending parent item', status: 'in_progress' }] })
  parent.session.append('plan/mode', { active: true })
  const fork = async () =>
    ctx.agents.get((await ctx.sidechat.fork({ sessionId: parent.id, titlePrefix: '独立设置' })).sessionId)
  const first = await fork(),
    second = await fork()
  const projection = agent => ctx.sessionProjections.getProjections(agent.session, ['plan', 'todos']).values
  assert.equal(projection(parent).plan.active, true)
  assert.ok(!projection(first).plan?.active)
  assert.equal((await first.session.readEvents()).findLast(e => e.type === 'todo/write').data.todos.length, 0)
  assert.equal(
    (await parent.session.readEvents()).findLast(e => e.type === 'todo/write').data.todos.length,
    1,
  )
  const base = parent.model.current()
  first.model.select({ provider: 'local-audit', model: 'extended', reasoningEffort: 'high' })
  second.model.select({ provider: 'local-audit', model: 'demo', reasoningEffort: 'low' })
  first.session.append('approval/policy', { policy: 'never' })
  second.session.append('approval/policy', { policy: 'ask' })
  assert.equal(ctx.approval.overrideOf(first.session), 'never')
  assert.equal(ctx.approval.overrideOf(second.session), 'ask')
  assert.notEqual(ctx.approval.overrideOf(parent.session), 'never')
  const before = requests.length
  const release = holdNext()
  const slow = say(first, 'FIRST-CONTROLLED')
  try {
    for (let tries = 0; tries < 40 && requests.length === before; tries++) await delay(5)
    assert.equal(requests[before]?.model, 'extended')
    assert.equal(requests[before].reasoningEffort, 'high')
    await say(second, 'CHECK-SECOND')
    assert.equal(requests[before + 1].model, 'demo')
    assert.equal(requests[before + 1].reasoningEffort, 'low')
    assert.equal(first.status, 'running')
    ctx.sessionController.cancel({ sessionId: first.id })
  } finally {
    release()
  }
  await slow
  const end = async agent => (await agent.session.readEvents()).findLast(e => e.type === 'turn/end')
  const ended = await end(first)
  assert.equal(ended.data.reason.kind, 'aborted')
  assert.equal((await end(second)).data.reason.kind, 'completed')
  const cut = await post('cut', { sessionId: first.id, atSeq: ended.seq })
  assert.equal(cut.seq, ended.seq)
  assert.equal(cut.running, false)
  const afterStop = await ctx.sessionController.fork({ sessionId: first.id, atSeq: cut.seq })
  assert.equal((await post('source', { sessionId: afterStop.sessionId })).parent, first.id)
  assert.deepEqual(parent.model.current(), base)
  assert.equal(projection(parent).plan.active, true)
  console.log(
    'PASS independent models, reasoning and approval policies, side-scoped stop and post-stop fork, inherited plan and tasks cleared',
  )
}
