const assert = require('node:assert/strict')
module.exports = async ({ ctx, post, requests, fixture }) => {
  const { parent, side, branch, source, current, messageId } = fixture
  assert.ok(!ctx.agents.get(side), 'fixture starts with a cold side conversation')
  assert.deepEqual(await post('source', { sessionId: branch }), source)
  const list = await post('list', { sessionId: branch, relation: 'parent' })
  assert.equal(list.items[0].id, side)
  assert.equal(list.items[0].title, '查找样例')
  assert.equal(list.items[0].live, false)
  const history = await post('history', { sessionId: parent, targetId: side, limit: 5 })
  assert.equal(history.items.at(-1).text, 'Echo confirmed')
  const receipt = (await post('receipts', { sessionId: parent })).items.find(r => r.id === messageId)
  assert.equal(receipt.phase, 'completed')
  assert.equal(receipt.answer, 'Echo confirmed')
  const replay = await post('send', current)
  assert.equal(replay.messageId, messageId)
  assert.ok(replay.duplicate)
  assert.equal(requests.length, 0)
  assert.ok(!ctx.agents.get(side))
  const parentAgent = (await ctx.sessionController.resolveAgent(parent)).agent
  const tool = parentAgent.ctx.tools.get('session_search', parentAgent)
  const text = await tool.execute(
    { query: 'HISTORYNEEDLE6116', session_ids: [side] },
    { agent: parentAgent, signal: AbortSignal.timeout(10000) },
  )
  assert.match(text, new RegExp(side))
  assert.ok(!ctx.agents.get(side))
  console.log(
    'PASS restart, exact direct source, detached search, cold history and receipts, durable idempotent replay',
  )
  const { randomUUID } = require('node:crypto')
  const delivered = await post('send', { ...current, requestId: randomUUID(), text: 'AFTER-RESTART' })
  const child = ctx.agents.get(side)
  await child.whenIdle()
  const own = (await child.session.readEvents()).filter(e => e.type === 'user/message')
  assert.equal(own.filter(m => m.data.id === messageId).length, 1)
  assert.equal(own.filter(m => m.data.id === delivered.messageId).length, 1)
  assert.equal(requests.length, 1)
  assert.ok(!ctx.agents.get(branch))
  console.log('PASS explicit send wakes only the selected cold recipient once')
  const stopped = (await ctx.sessionController.resolveAgent(fixture.stopped)).agent
  assert.equal(stopped.model.current().model, 'demo')
  assert.equal(requests.length, 1)
  console.log('PASS recovered one-turn choice before the resumed agent could start new work')
}
