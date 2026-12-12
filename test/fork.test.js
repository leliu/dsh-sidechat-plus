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
