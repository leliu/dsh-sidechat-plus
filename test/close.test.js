import assert from 'node:assert/strict'
import { test } from 'node:test'
import { protectTabs } from '../client/close.js'
import { sideAddress } from '../client/navigation.js'
function sample() {
  const tabs = [
    { id: '1', kind: 'sidechat', contentId: sideAddress('side') },
    { id: '2', kind: 'terminal' },
  ]
  const list = {
    byId: { side: { parentId: 'a' } },
    projectionsBySession: { a: { values: { sideConversations: [] } } },
  }
  const closed = [],
    pending = [],
    archived = []
  const sidebar = { tabsIn: () => tabs, closeIn: (owner, id) => closed.push(id) }
  const cleanup = protectTabs(
    {
      sidebarRight: sidebar,
      workspaces: { list: { getSnapshot: () => ({ archivedSessionIds: archived }) } },
      sessions: { scope: () => undefined, list: { getSnapshot: () => list } },
    },
    req => pending.push(req),
    () => true,
  )
  return { tabs, list, closed, pending, archived, sidebar, cleanup }
}
test('cancel and teardown preserve original close semantics, stale confirmation cannot close a replacement', () => {
  const { sidebar, closed, pending, tabs, cleanup } = sample()
  sidebar.closeIn('a', '1')
  sidebar.closeIn('a', '2')
  assert.deepEqual(closed, ['2'])
  tabs[0].contentId = sideAddress('replacement')
  pending[0].finish()
  assert.deepEqual(closed, ['2'])
  cleanup()
  sidebar.closeIn('a', '1')
  assert.deepEqual(closed, ['2', '1'])
})
test('temporary close is confirmed, ordinary completed tabs and archive updates defer to SideChat', () => {
  const { sidebar, closed, pending, archived, list } = sample()
  sidebar.closeIn('a', '1')
  pending[0].finish()
  list.projectionsBySession.a.values.sideConversations.push('side')
  sidebar.closeIn('a', '1')
  list.byId.side.running = true
  sidebar.closeIn('a', '1')
  assert.equal(pending[1].running, true)
  archived.push('side')
  sidebar.closeIn('a', '1')
  assert.deepEqual(closed, ['1', '1', '1'])
})
