import { test } from 'node:test'
import assert from 'node:assert/strict'
import { track, waitTargets } from '../lib/receipts.js'
const accepted = {
  id: 'mine',
  source: { kind: 'agent-message' },
  content: [
    { type: 'text', text: 'label' },
    { type: 'text', text: 'payload' },
  ],
}
const events = [
  ['agent/inbox/spliced', { inserted: [accepted] }],
  ['assistant/message', { turn: 1, message: { content: [{ type: 'text', text: 'old' }] } }],
  ['turn/end', { turn: 1, reason: { kind: 'completed' } }],
  ['turn/start', { turn: 2 }],
  ['user/message', { ...accepted, id: 'another' }],
  ['user/message', accepted],
  ['assistant/message', { turn: 2, message: { content: [{ type: 'text', text: 'new' }] } }],
  ['turn/end', { turn: 2, reason: { kind: 'completed' } }],
  ['turn/start', { turn: 3 }],
].map(([type, data], seq) => ({ type, data, seq }))
test('unrelated completions and approvals must not imply consumption', () => {
  const state = { queue: [accepted], pendingInput: [], running: true, cursor: 5 }
  const queued = track(events.slice(0, 3), 'mine', state)
  assert.equal(queued.phase, 'queued')
  assert.equal(queued.answer, undefined)
  const approval = track(events.slice(0, 3), 'mine', { ...state, pendingInput: ['approval'] })
  assert.equal(approval.phase, 'attention')
  assert.equal(approval.consumed, undefined)
  assert.equal(track(events.slice(0, 7), 'mine', state).phase, 'processing')
  const done = track(events, 'mine', state)
  assert.equal(done.phase, 'completed')
  assert.equal(done.turn, 2)
  assert.equal(done.shared, true)
  assert.equal(done.message, 'payload')
  assert.equal(done.answer, 'new')
  assert.equal(track(events, 'mine', state, false).answer, undefined)
  assert.equal(
    track(
      [...events.slice(0, 7), { type: 'turn/end', data: { turn: 2, reason: { kind: 'aborted' } } }],
      'mine',
      state,
    ).phase,
    'aborted',
  )
})
test('attention, resume cursor, timeout and cancellation are independent of target execution', async () => {
  const ctx = {
    sessionController: {
      list: async () => ({ items: ['main', 'a', 'b'].map(sessionId => ({ sessionId, cwd: '/x' })) }),
      state: async ({ sessionId }) => ({
        cursor: 4,
        pendingInput: sessionId === 'b' ? ['question'] : [],
        running: true,
      }),
    },
    workspaceRegistry: { archivedSessionIds: [] },
    get: () => null,
    agents: new Map(),
  }
  const store = { branches: new Map() }
  const args = { sessionId: 'main', targets: [{ threadId: 'a' }, { threadId: 'b' }], timeoutMs: 10 }
  const ac = new AbortController()
  const first = await waitTargets(ctx, store, args, ac.signal)
  assert.equal(first.completed[0].threadId, 'b')
  args.targets[1].afterCursor = first.completed[0].cursor
  assert.equal((await waitTargets(ctx, store, args, ac.signal)).timedOut, true)
  const pending = waitTargets(ctx, store, { ...args, timeoutMs: 1000 }, ac.signal)
  ac.abort()
  await assert.rejects(pending, { name: 'AbortError' })
})

test('internal tree events alongside an ordinary handoff are not a second mail receipt', () => {
  const tracked = track(events, 'mine', { cursor: 8 }, true, id => id === 'mine')
  assert.equal(tracked.phase, 'completed')
  assert.equal(tracked.shared, false)
  assert.equal(tracked.answer, 'new')
})
