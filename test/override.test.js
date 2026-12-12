import { test } from 'node:test'
import assert from 'node:assert/strict'
import { restoreNeeded } from '../lib/override.js'
const previous = { provider: 'p', model: 'a' },
  selection = { provider: 'p', model: 'b', reasoningEffort: 'high' }
const record = { from: 'a', messageId: 'm', route: { previous, selection } }
const events = [
  {
    type: 'agent/inbox/spliced',
    seq: 2,
    data: { inserted: [{ id: 'm', source: { senderSessionId: 'a', form: 'relay' } }] },
  },
  { type: 'model/selection', seq: 3, data: selection },
]
test('recover only the unresolved single-message override, never a later user selection', () => {
  assert.ok(restoreNeeded(record, events, selection))
  assert.equal(restoreNeeded(record, events, previous), false)
  assert.equal(restoreNeeded({ ...record, messageId: 'different' }, events, selection), false)
  assert.equal(restoreNeeded(record, [...events, { ...events[1], seq: 4 }], selection), false)
  assert.equal(
    restoreNeeded(
      record,
      [...events, { seq: 4, type: 'user/message', data: { source: { kind: 'user' } } }],
      selection,
    ),
    false,
  )
})
