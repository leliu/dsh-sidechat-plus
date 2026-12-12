import { problem } from './feedback.js'
import { translator } from './i18n.js'
const sidePrefix = 'dsh-resource://sidechat/session/'
export const sideAddress = id => sidePrefix + encodeURIComponent(id)
export function sideId(address) {
  if (typeof address !== 'string' || !address.startsWith(sidePrefix)) return
  try {
    return decodeURIComponent(address.slice(sidePrefix.length)) || undefined
  } catch {
    return undefined
  }
}

export function ready(ctx, store, pick, timeout = 6000) {
  const t = translator(ctx)
  if (pick(store.getSnapshot())) return Promise.resolve()
  return new Promise((resolve, reject) => {
    const finish = error => {
      clearTimeout(timer)
      stop()
      error ? reject(error) : resolve()
    }
    const timer = setTimeout(() => finish(problem(t, 'nav.timeout')), timeout)
    const stop = store.subscribe(() => {
      if (pick(store.getSnapshot())) finish()
    })
    if (pick(store.getSnapshot())) finish()
  })
}

export async function openConversation(ctx, row) {
  const t = translator(ctx)
  if (row.archived) throw problem(t, 'nav.restore')
  const home = row.kind === 'side' ? row.parent : row.id
  if (
    !home ||
    !ctx.sessions.list.getSnapshot().byId[home] ||
    ctx.workspaces.list.getSnapshot().archivedSessionIds.includes(home)
  ) {
    throw problem(t, 'nav.missing')
  }
  if (row.kind === 'side' && !ctx.get('remote.sidechat')) throw problem(t, 'nav.enable')
  if (ctx.sidebarRight.isFullscreen()) ctx.sidebarRight.exitFullscreen()
  if (ctx.sidebarRight.mounted.getSnapshot() !== home) ctx.uiWorkspace.openSession(home)
  if (row.kind === 'side') {
    await ready(ctx, ctx.sidebarRight.mounted, id => id === home)
    ctx.sidebarRight.openResourceIn(home, sideAddress(row.id), { kind: 'sidechat' })
  }
}
