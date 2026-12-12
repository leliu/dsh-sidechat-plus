import { sideId } from './navigation.js'
const key = 'sidechat-plus.confirm-close-v1'
export function asksBeforeClose() {
  try {
    return localStorage.getItem(key) !== 'off'
  } catch {
    return true
  }
}
export function askBeforeClose(enabled) {
  try {
    enabled ? localStorage.removeItem(key) : localStorage.setItem(key, 'off')
  } catch {
    /* Nonpersistent context. */
  }
}

// The host only allows one per-kind cleanup handler. Preserve the official
// handler and defer its caller so Cancel can leave the tab and draft intact.
// Guard this version-specific integration and undo only our own wrapper.
export function protectTabs(ctx, ask, enabled = asksBeforeClose) {
  const sidebar = ctx.sidebarRight
  const close = sidebar.closeIn
  if (typeof close !== 'function' || typeof sidebar.tabsIn !== 'function' || !Object.isExtensible(sidebar))
    return () => {}
  const previous = Object.getOwnPropertyDescriptor(sidebar, 'closeIn')
  if (previous && !previous.configurable) return () => {}
  let active = true
  function guarded(owner, tabId) {
    if (!active || !enabled()) return close.call(this, owner, tabId)
    const tabs = sidebar.tabsIn(owner)
    const tab = tabs.find(t => t.id === tabId)
    const address = tab?.contentId
    const id = sideId(address)
    if (
      !id ||
      tab.kind !== 'sidechat' ||
      tabs.some(t => t.id !== tabId && t.contentId === tab.contentId) ||
      ctx.workspaces.list.getSnapshot().archivedSessionIds.includes(id)
    )
      return close.call(this, owner, tabId)
    const list = ctx.sessions.list.getSnapshot()
    const row = list.byId[id]
    if (!row || row.parentId !== owner) return close.call(this, owner, tabId)
    const scope = ctx.sessions.scope(id)
    const snapshot = scope && ctx.conversation.input.for(scope).state.getSnapshot()
    const draft = !!(snapshot?.draft || snapshot?.attachmentIds?.length)
    const temporary = !list.projectionsBySession[owner]?.values?.sideConversations?.includes(id)
    if (!temporary && !draft && !row.running) return close.call(this, owner, tabId)
    ask({
      sessionId: owner,
      tabId,
      title: row.displayTitle,
      draft,
      temporary,
      running: row.running,
      finish: () => {
        if (active && sidebar.tabsIn(owner).some(t => t.id === tabId && t.contentId === address))
          close.call(this, owner, tabId)
      },
    })
  }
  Object.defineProperty(sidebar, 'closeIn', { configurable: true, value: guarded, writable: true })
  return () => {
    active = false
    if (sidebar.closeIn !== guarded) return
    if (previous) Object.defineProperty(sidebar, 'closeIn', previous)
    else delete sidebar.closeIn
  }
}
