const assert = require('node:assert/strict')
const { setTimeout: delay } = require('node:timers/promises')

exports.createFixture = async ({ ctx, post, say, create, requests, holdNext, envelope }) => {
  const origin = await create(),
    other = await create()
  await say(origin, 'retain this marker 8251')
  await say(other, 'different marker 7214')
  const title = '同名来源对照'
  for (const a of [origin, other]) await ctx.sessionController.rename({ sessionId: a.id, title })
  const id = (await ctx.sessionController.fork({ sessionId: origin.id })).sessionId
  const child = ctx.agents.get(id)
  await say(child, 'independent fork')
  const sideId = (await ctx.sidechat.fork({ sessionId: origin.id, titlePrefix: '取回样例' })).sessionId
  const side = ctx.agents.get(sideId)
  const before = requests.length
  const release = holdNext()
  const active = say(side, 'temporary side in progress')
  try {
    for (let n = 0; n < 80 && requests.length === before; n++) await delay(5)
    assert.equal(side.status, 'running')
    await assert.rejects(ctx.workspaceRegistry.archiveSession(sideId))
    assert.equal(ctx.workspaceRegistry.archivedSessionIds.includes(sideId), false)
    const stopping = ctx.workspaceRegistry.archiveSession(sideId, { stopActivity: true })
    release()
    await stopping
  } finally {
    release()
  }
  await active
  assert.ok(ctx.workspaceRegistry.archivedSessionIds.includes(sideId))
  await ctx.workspaceRegistry.unarchiveSession(sideId)
  assert.ok(!ctx.workspaceRegistry.archivedSessionIds.includes(sideId))
  await ctx.workspaceRegistry.archiveSession(origin.id)
  const old = await post('list', { sessionId: id, archived: true, relation: 'parent' })
  assert.deepEqual(
    old.items.map(x => x.id),
    [origin.id],
  )
  assert.ok(!ctx.workspaceRegistry.archivedSessionIds.includes(id))
  await ctx.workspaceRegistry.unarchiveSession(origin.id)
  const message = await envelope(child, origin, 'stale - must not deliver')
  console.log(
    'PASS active side archive refusal, explicit stop and restore, parent archive and unique branch source',
  )
  return { origin: origin.id, other: other.id, id, sideId, title, message }
}

exports.verify = async ({ ctx, post, missing: fixture, restored }) => {
  const { origin, other, id, sideId, title, message } = fixture
  const source = await post('source', { sessionId: id })
  assert.equal(source.parent, origin)
  const named = await post('list', { sessionId: id, title })
  assert.equal(named.items.find(i => i.id === other)?.relation, 'other')
  for (const sessionId of [id, sideId]) {
    const found = await post('list', { sessionId, relation: 'parent' })
    assert.deepEqual(
      found.items.map(i => i.id),
      restored ? [origin] : [],
    )
    assert.equal(found.current.parent, restored ? origin : undefined)
  }
  if (!restored) {
    await post('send', message, 404)
    await post('history', { sessionId: id, targetId: origin }, 403)
    assert.ok(!ctx.agents.get(other))
    const held = await post('history', { sessionId: id, targetId: id })
    assert.ok(held.items.some(m => m.text === 'retain this marker 8251'))
  }
  console.log(
    restored
      ? 'PASS original side and branch relink after the exact parent returns'
      : 'PASS missing parent leaves independent history intact and never falls back to a namesake',
  )
}
