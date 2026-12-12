import { test } from 'node:test'
import assert from 'node:assert/strict'
import { transfer, installQueue } from '../lib/queue.js'

function sample() {
  const queue = ['a', 'b', 'c'].map(id => ({
    id,
    content: [{ type: 'text', text: id }],
    source: { kind: 'user' },
  }))
  const source = {
    id: 'root',
    session: { header: {} },
    inbox: {
      nextTurn: queue,
      remove: id =>
        queue.splice(
          queue.findIndex(m => m.id === id),
          1,
        ).length,
      splice: (_, i, n, items) => queue.splice(i, n, ...items),
    },
  }
  const child = {
    session: { header: { origin: 'side', parentSession: 'root' } },
    inbox: { nextTurn: [] },
    followup() {
      throw Error('offline')
    },
  }
  return { source, child, queue }
}
test('queue rollback and stale edit leave untouched items in their original order', () => {
  const { source, child, queue } = sample()
  assert.throws(() => transfer(source, child, 'b', 'changed'), /修改/)
  assert.throws(() => transfer(source, child, 'b', 'b'), /offline/)
  assert.deepEqual(
    queue.map(m => m.id),
    ['a', 'b', 'c'],
  )
})
test('if a queued item starts during a fork it is not sent twice', async () => {
  const { source, child, queue } = sample()
  let archived = false
  const ctx = {
    agents: new Map([
      ['root', source],
      ['made', child],
    ]),
    workspaceRegistry: { archivedSessionIds: [] },
    get: () => ({
      fork: async () => {
        source.inbox.remove('b')
        return { sessionId: 'made' }
      },
      archiveUnused: async () => {
        archived = true
      },
    }),
  }
  await assert.rejects(
    installQueue(ctx)({ sessionId: 'root', itemId: 'b', expected: 'b' }, new AbortController().signal),
    /已开始/,
  )
  assert.ok(archived)
  assert.deepEqual(
    queue.map(m => m.id),
    ['a', 'c'],
  )
})
