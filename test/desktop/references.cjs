const assert = require('node:assert/strict')

// Check the host service used by both native @ mentions and workspace drops.
// No other session should start a turn when the referenced snapshot is read.
module.exports = async ({ ctx, create, say, requests }) => {
  const agent = await create()
  const sources = []
  for (let i = 0; i < 4; i++) {
    const origin = await create()
    await say(origin, 'REFERENCE-' + i + '-427')
    sources.push(origin)
  }
  const resolver = ctx.sessionReferenceResolver
  const read = list =>
    resolver.prepare(
      agent,
      [{ type: 'text', text: 'read only' }],
      list.map(a => ({ sessionId: a.id })),
      agent.model.current(),
      AbortSignal.timeout(6000),
    )
  const before = requests.length
  const triple = await read([sources[2], sources[0], sources[0], sources[1]])
  const context = triple.additionalContext
  assert.equal(context.source.kind, 'session-reference')
  assert.deepEqual(
    context.source.references.map(r => r.sessionId),
    [sources[2].id, sources[0].id, sources[1].id],
  )
  assert.ok(context.source.references.every(r => !r.truncated))
  await assert.rejects(read(sources), { code: 'SESSION_REFERENCE_TOO_MANY' })
  await assert.rejects(read([agent]), { code: 'SESSION_REFERENCE_SELF_REFERENCE' })
  assert.equal(requests.length, before)

  const candidates = await resolver.remoteExportCandidates(agent, sources[0].id, AbortSignal.timeout(3000))
  const entry = candidates.find(c => c.sessionId === sources[0].id)
  assert.ok(entry?.mention)
  await say(agent, entry.mention + ' snapshot')
  const history = async () =>
    (await agent.session.readEvents()).find(
      e => e.type === 'user/message' && e.data.source?.kind === 'session-reference',
    )
  const saved = await history()
  assert.ok(JSON.stringify(saved.data.content).includes('REFERENCE-0-427'))
  const snapshot = structuredClone(saved.data)
  await say(sources[0], 'NEW-CONTENT-865')
  assert.deepEqual((await history()).data, snapshot)
  const later = (await read([sources[0]])).additionalContext
  assert.ok(JSON.stringify(later.content).includes('NEW-CONTENT-865'))
  assert.ok(later.source.references[0].capturedThroughSeq > snapshot.source.references[0].capturedThroughSeq)

  // Local Echo exposes 128k tokens, so the default per-source budget is 102,400 bytes.
  await say(sources[3], '很长的快照🌳'.repeat(6500))
  const long = (await read([sources[3], sources[1]])).additionalContext
  const [large, small] = long.source.references
  assert.equal(large.truncated, true)
  assert.ok(large.omittedBytes > 0)
  assert.equal(small.truncated, false)
  assert.match(long.content[0].text, /Reference omissions/)
  assert.match(long.content[0].text, /REFERENCE-1-427/)
  assert.equal(long.content[0].text.isWellFormed(), true)
  console.log(
    'PASS native reference limit, deduplication, immutable snapshot, per-source budget and explicit omissions',
  )
}
