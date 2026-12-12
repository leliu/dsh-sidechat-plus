import { test } from 'node:test'
import assert from 'node:assert/strict'
import { page, inspect } from '../lib/history.js'
const message = (id, kind = 'user') => ({
  id,
  source: { kind },
  content: [
    { type: 'text', text: '一😊二' + id },
    { type: 'thinking', text: 'private' },
  ],
})
const events = [
  { type: 'turn/start', data: { turn: 1 } },
  { type: 'user/message', data: message(1) },
  { type: 'user/message', data: message(2, 'system-reminder') },
  { type: 'assistant/message', data: { message: message(3) } },
  { type: 'turn/start', data: { turn: 2 } },
  { type: 'user/message', data: message(5, 'agent-message') },
  { type: 'tool/result', data: { message: message(6), meta: 'private' } },
  { type: 'assistant/message', data: { message: message(7) } },
].map((e, seq) => ({ ...e, seq }))
test('history navigation excludes reasoning and hidden context and round trips pages', () => {
  const recent = page(events, { limit: 2 })
  const prev = page(events, { limit: 2, before: recent.before })
  assert.deepEqual(
    prev.items.map(x => x.seq),
    [1, 3],
  )
  assert.deepEqual(page(events, { limit: 2, after: prev.after }), recent)
  assert.equal(recent.items[0].role, 'relay')
  const tools = page(events, { turn: 2, includeTools: true })
  assert.deepEqual(
    tools.items.map(x => x.seq),
    [5, 6, 7],
  )
  assert.ok(!JSON.stringify(tools).includes('private'))
  assert.equal(page(events, { seq: 6 }).total, 0)
  assert.throws(() => page(events, { after: 1, before: 2 }))
})
test('history longer than the limit is resumable and never splits emoji', () => {
  let offset = 0,
    text = ''
  while (offset !== null) {
    const item = page(events, { seq: 7, maxChars: 1, offset }).items[0]
    assert.ok(item.text.isWellFormed())
    text += item.text
    offset = item.nextOffset
  }
  assert.equal(text, '一😊二7')
  assert.throws(() => page(events, { seq: 7, offset: 2 }))
})
test('releases observations even if reading or validation fails', async () => {
  let released = 0
  const host = { sessionQuery: { observeSession: async () => ({ [Symbol.dispose]: () => released++ }) } }
  await assert.rejects(
    inspect(host, 'agent', null, async () => {
      throw Error('offline')
    }),
  )
  assert.equal(released, 1)
})
