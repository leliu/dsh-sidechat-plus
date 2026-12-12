const assert = require('node:assert/strict')

module.exports = async function lifecycle({ ctx, create, say, post, envelope }) {
  const owner = await create()
  const fork = id => ctx.sidechat.fork({ sessionId: id, titlePrefix: '归档测试' })
  await assert.rejects(fork(owner.id))
  await say(owner, 'LIFECYCLE-START')
  const extra = (await fork(owner.id)).sessionId
  await assert.rejects(fork(extra))
  assert.equal((await ctx.sidechat.archiveUnused({ sessionId: extra })).archived, true)
  const archived = await post('list', { sessionId: owner.id, archived: true })
  assert.ok(archived.items.some(item => item.id === extra && item.parent === owner.id))
  await ctx.workspaceRegistry.unarchiveSession(extra)
  const child = (await ctx.sessionController.resolveAgent(extra)).agent
  await say(child, 'HISTORYNEEDLE6116')
  assert.equal((await ctx.sidechat.archiveUnused({ sessionId: extra })).archived, false)
  const second = (await fork(owner.id)).sessionId
  for (const sessionId of [extra, second])
    await ctx.sessionController.rename({ sessionId, title: '重名样例' })
  const matches = await post('list', { sessionId: owner.id, relation: 'side', title: '重名样例' })
  assert.equal(matches.ambiguous, true)
  assert.equal(matches.total, 2)
  const stale = await envelope(owner, child, 'must not send')
  await ctx.sessionController.rename({ sessionId: extra, title: '查找样例' })
  await post('send', stale, 409)
  const current = await envelope(owner, child, 'confirmed')
  await ctx.workspaceRegistry.archiveSession(extra)
  await post('send', current, 409)
  await ctx.workspaceRegistry.unarchiveSession(extra)
  const tool = owner.ctx.tools.get('session_search', owner)
  const search = (query, id = extra) =>
    tool.execute({ query, session_ids: [id] }, { agent: owner, signal: AbortSignal.timeout(9000) })
  assert.match(await search('HISTORYNEEDLE6116'), new RegExp(extra))
  assert.doesNotMatch(await search('unknown6116'), new RegExp(extra))
  assert.doesNotMatch(await search('HISTORYNEEDLE6116', second), new RegExp(extra))
  const b = (await ctx.sessionController.fork({ sessionId: extra })).sessionId
  const source = await post('source', { sessionId: b })
  assert.equal(source.parent, extra)
  await ctx.workspaceRegistry.archiveSession(owner.id)
  assert.equal(ctx.workspaceRegistry.archivedSessionIds.includes(b), false)
  assert.equal((await post('source', { sessionId: b })).parent, extra)
  await ctx.workspaceRegistry.unarchiveSession(owner.id)
  const delivered = await post('send', current)
  await (await ctx.sessionController.resolveAgent(extra)).agent.whenIdle()
  console.log(
    'PASS unused side archive and restore, empty and nested rejection, duplicate titles, rename and archive races',
  )
  console.log(
    'PASS official full-text query and negative filters, ordinary branch of side persists when root is archived',
  )
  return { parent: owner.id, side: extra, branch: b, source, current, messageId: delivered.messageId }
}
