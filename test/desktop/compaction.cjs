const assert = require('node:assert/strict')

module.exports = async ({ ctx, create, say, post }) => {
  const parent = await create()
  await say(parent, 'before compact one')
  const first = (await post('cut', { sessionId: parent.id })).seq
  await say(parent, 'before compact two')
  const before = await parent.session.readEvents()
  const last = before.findLast(e => e.type === 'turn/end').seq
  const result = await ctx.commands.execute(parent, '/compact', [], AbortSignal.timeout(10000))
  assert.ok(result, 'missing /compact command')
  assert.equal(result.result.kind, 'success', result.result.text)
  const events = await parent.session.readEvents()
  const summary = events.findLast(e => e.type === 'compaction/summary')
  const finished = events.findLast(e => e.type === 'compaction/end')
  assert.ok(summary && finished && last < summary.seq && summary.seq < finished.seq)
  const cut = await post('cut', { sessionId: parent.id })
  assert.ok(cut.seq >= finished.seq, 'implicit cut omitted a finished compaction')
  for (const [atSeq, compacted] of [
    [first, false],
    [last, false],
    [cut.seq, true],
  ]) {
    const { sessionId } = await ctx.sessionController.fork({ sessionId: parent.id, atSeq })
    const child = ctx.agents.get(sessionId)
    const source = await post('source', { sessionId })
    assert.equal(source.cut, atSeq)
    assert.equal(source.parent, parent.id)
    const inherited = await child.session.readEvents(0, child.session.inheritedEventCount)
    assert.equal(
      inherited.some(e => e.type === 'compaction/summary'),
      compacted,
    )
    assert.equal(
      inherited.some(e => e.type === 'compaction/end'),
      compacted,
    )
    assert.equal(
      inherited.some(
        e => e.type === 'user/message' && e.data.content.some(b => b.text === 'before compact two'),
      ),
      atSeq !== first,
    )
    await say(child, 'can resume here')
    assert.equal(
      (await post('history', { sessionId: parent.id, targetId: sessionId, limit: 1 })).items[0].text,
      'Echo can resume here',
    )
  }
  console.log('PASS completed compaction retained by default and earlier explicit cuts remain independent')
}
