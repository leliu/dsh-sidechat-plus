import { diagnostic, t } from './i18n.js'
import { check, requireId } from './api.js'
import { plain } from './history.js'

// The source item remains in place until the official child has been created.
// Both inbox mutations below are synchronous. No network gap between removal
// and acceptance. A stale edit or the driver winning the race cancels the move.
export function transfer(source, child, id, expected) {
  const index = source.inbox.nextTurn.findIndex(m => m.id === id)
  const item = source.inbox.nextTurn[index]
  check(item && item.source?.kind === 'user' && plain(item) === expected, diagnostic('queue.stale'), 409)
  check(
    child &&
      child.session.header.origin === 'side' &&
      child.session.header.parentSession === source.id &&
      child.inbox.nextTurn.length === 0,
    diagnostic('queue.pending'),
    409,
  )
  check(source.inbox.remove(id), diagnostic('queue.started'), 409)
  try {
    child.followup(item)
  } catch (error) {
    if (!child.inbox.nextTurn.some(m => m.id === id)) {
      source.inbox.splice('next-turn', index, 0, [item])
      throw error
    }
  }
}

export function installQueue(ctx) {
  const working = new Set()
  return async ({ sessionId, itemId, expected }, signal) => {
    const source = ctx.agents.get(requireId(sessionId))
    const side = ctx.get('sidechat')
    const archived = () => ctx.workspaceRegistry.archivedSessionIds.includes(sessionId)
    check(
      source && !archived() && !['side', 'subagent'].includes(source.session.header.origin),
      diagnostic('queue.source'),
      403,
    )
    check(side, diagnostic('queue.enable'), 409)
    const item = source.inbox.nextTurn.find(m => m.id === requireId(itemId))
    check(
      item?.source.kind === 'user' && plain(item) === expected && !working.has(itemId),
      diagnostic('queue.changed'),
      409,
    )
    working.add(itemId)
    let childId
    try {
      signal.throwIfAborted()
      try {
        childId = (await side.fork({ sessionId, titlePrefix: t('queue.title') })).sessionId
      } catch (error) {
        if (error.code === 'session/workspace-attach-failed') childId = error.details.sessionId
        else throw error
      }
      signal.throwIfAborted()
      check(ctx.agents.get(sessionId) === source && !archived(), diagnostic('queue.main'), 409)
      transfer(source, ctx.agents.get(childId), itemId, expected)
      return { id: childId }
    } catch (error) {
      if (childId) await side.archiveUnused({ sessionId: childId }).catch(() => {})
      throw error
    } finally {
      working.delete(itemId)
    }
  }
}
