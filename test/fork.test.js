import { test } from 'node:test'
import assert from 'node:assert/strict'
import { boundary } from '../lib/fork.js'
const sample = [
  { seq: 0, type: 'turn/start', data: { turn: 1 } },
  { seq: 1, type: 'turn/end', data: { turn: 1, reason: { kind: 'completed' } } },
  { seq: 2, type: 'turn/start', data: { turn: 2 } },
  { seq: 3, type: 'step/start', data: { turn: 2 } },
]
test('implicit in-progress fork closes at the last recorded event, explicit cuts require ended turns', () => {
  assert.deepEqual(boundary(sample), { seq: 3, turn: 2, running: true })
  assert.deepEqual(boundary(sample, 1), { seq: 1, turn: 1, running: false })
  assert.throws(() => boundary(sample, 3), /已经结束/)
  assert.throws(() => boundary([]), /开始/)
})

test('the latest settled cut includes completed compactions but never partial summaries or queued input', () => {
  const events = sample.slice(0, 2)
  const add = (type, data) => events.push({ seq: events.length, type, data })
  add('model/selection', { model: 'restored' })
  add('command/run', { commandId: 'c1' })
  add('compaction/start')
  add('compaction/summary')
  events.push({
    seq: events.length,
    type: 'user/message',
    surfaceOp: { op: 'replace', startSeq: 0, endSeq: 1 },
  })
  assert.equal(boundary(events).seq, 2)
  add('compaction/end')
  assert.equal(boundary(events).seq, 2)
  add('command/done', { commandId: 'c1' })
  assert.equal(boundary(events).seq, 8)
  assert.equal(boundary(events, 1).seq, 1)
  add('compaction/start')
  assert.equal(boundary(events).seq, 8)
  add('compaction/end')
  add('agent/inbox/spliced')
  add('session/title')
  assert.equal(boundary(events).seq, 10)
})
