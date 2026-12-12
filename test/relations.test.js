import test from 'node:test'
import assert from 'node:assert/strict'
import { observeForks, listRelated, catalogOf } from '../lib/relations.js'

const rows = catalogOf(
  [
    ['a', 'A'],
    ['b', 'B'],
    ['s', '侧聊', 'b', 'side'],
    ['s2', '侧聊', 'b', 'side'],
    ['c', 'C'],
    ['d', '秘密', 'a', 'side', '/demo-two'],
    ['f', '归档'],
    ['x', 'X', 'a', 'subagent'],
  ].map(([sessionId, title, parentSessionId, origin, cwd = '/demo']) => ({
    sessionId,
    parentSessionId,
    origin,
    cwd,
    projections: { values: { title } },
  })),
  new Set(['f']),
  new Map([
    ['b', { parent: 'a', cut: 6 }],
    ['c', { parent: 'b', cut: 6 }],
  ]),
  item => item.cwd,
)

test('exact same-cut child records, siblings and side chat titles', () => {
  assert.equal(listRelated(rows, 'c', { relation: 'parent' }).items[0].id, 'b')
  assert.equal(listRelated(rows, 'c', { relation: 'ancestor' }).items[0].id, 'a')
  assert.equal(listRelated(rows, 'b', { relation: 'side', title: '侧聊', limit: 1 }).ambiguous, true)
  assert.equal(listRelated(rows, 's', { relation: 'sibling' }).total, 2)
  assert.equal(listRelated(rows, 's', { archived: true }).total, 1)
  assert.equal(listRelated(rows, 'a', { limit: 1 }).nextCursor, 1)
})
test('model cannot widen directory scope or address delegated children', () => {
  assert.equal(listRelated(rows, 'a', { allFolders: true, query: '秘密' }).total, 0)
  assert.equal(listRelated(rows, 'a', { allFolders: true, query: '秘密' }, true).total, 1)
  assert.throws(() => listRelated(rows, 'x'))
  assert.throws(() => listRelated(rows, 'a', { cursor: -1 }))
})
test('remove fork observer without damaging another wrapper or rethrowing metadata errors', async () => {
  const host = {
    async fork({ sessionId }) {
      if (!sessionId) throw new Error('refused')
      return { sessionId: 'new' }
    },
  }
  const original = host.fork
  const seen = []
  const stop = observeForks(
    host,
    () => ({ session: { inheritedEventCount: 7 } }),
    {
      put(id, r) {
        seen.push([id, r])
        throw Error()
      },
    },
    { warn() {} },
  )
  await assert.rejects(host.fork({}), /refused/)
  await host.fork({ sessionId: 'a', origin: 'side' })
  assert.deepEqual(await host.fork({ sessionId: 'b' }), { sessionId: 'new' })
  assert.deepEqual(seen, [['new', { parent: 'b', cut: 6 }]])
  await stop()
  assert.equal(host.fork, original)
  const off = observeForks(host, () => null, {}, console)
  const other = host.fork.bind(host)
  host.fork = other
  await off()
  assert.equal(host.fork, other)
})
test('a changing activity order cannot move a session across a pagination boundary', () => {
  const pages = new Map()
  const now = new Map([...rows].map(([id, v]) => [id, { ...v }]))
  const first = listRelated(now, 'b', { limit: 2 }, false, pages)
  const previous = listRelated(now, 'b').items.map(i => i.id)
  const latest = now.get(previous.at(-1))
  latest.updatedAt = Date.now()
  now.set('new', { ...latest, id: 'new' })
  const second = listRelated(now, 'b', { limit: 2, cursor: first.nextCursor }, false, pages)
  assert.deepEqual(
    [...first.items, ...second.items].map(i => i.id),
    previous,
  )
  assert.deepEqual(
    listRelated(now, 'b', { limit: 2, cursor: second.previousCursor }, false, pages).items,
    first.items,
  )
  assert.throws(() => listRelated(now, 's', { limit: 2, cursor: first.nextCursor }, false, pages), /过期/)
  assert.throws(() => listRelated(now, 'b', { limit: 2, cursor: first.nextCursor }, true, pages), /过期/)
  now.delete(latest.id)
  assert.throws(() => listRelated(now, 'b', { limit: 2, cursor: first.nextCursor }, false, pages), /移除/)
})
test('first-use positions respect the parent projection, archive status and host identity', () => {
  const list = catalogOf(
    [
      { sessionId: 'main', projections: { values: { sideConversations: ['a', 'b', 'c', 'd'] } } },
      ...['a', 'b', 'c', 'd'].map(sessionId => ({ sessionId, origin: 'side', parentSessionId: 'main' })),
    ],
    new Set(['a']),
    new Map(),
    () => '/demo',
    item => (item.sessionId === 'd' ? { id: 'other', cwd: '/demo' } : undefined),
  )
  assert.deepEqual(
    listRelated(list, 'main', { sideIndex: 2 }).items.map(v => v.id),
    ['c'],
  )
  assert.equal(listRelated(list, 'main', { sideIndex: 3 }).total, 0)
  assert.equal(listRelated(list, 'main', { sideIndex: 3, allFolders: true }, true).items[0].otherFolder, true)
})
