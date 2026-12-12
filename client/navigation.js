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

export function ready(store, pick, timeout = 6000) {
  if (pick(store.getSnapshot())) return Promise.resolve()
  return new Promise((resolve, reject) => {
    const finish = error => {
      clearTimeout(timer)
      stop()
      error ? reject(error) : resolve()
    }
    const timer = setTimeout(() => finish(new Error('等待会话就绪超时，请刷新后重试。')), timeout)
    const stop = store.subscribe(() => {
      if (pick(store.getSnapshot())) finish()
    })
    if (pick(store.getSnapshot())) finish()
  })
}

export async function openConversation(ctx, row) {
  if (row.archived) throw new Error('请先在归档页恢复此会话。')
  const home = row.kind === 'side' ? row.parent : row.id
  if (
    !home ||
    !ctx.sessions.list.getSnapshot().byId[home] ||
    ctx.workspaces.list.getSnapshot().archivedSessionIds.includes(home)
  ) {
    throw new Error('来源会话不在当前列表中或已归档。')
  }
  if (row.kind === 'side' && !ctx.get('remote.sidechat')) throw new Error('请启用官方侧边对话插件。')
  if (ctx.sidebarRight.isFullscreen()) ctx.sidebarRight.exitFullscreen()
  if (ctx.sidebarRight.mounted.getSnapshot() !== home) ctx.uiWorkspace.openSession(home)
  if (row.kind === 'side') {
    await ready(ctx.sidebarRight.mounted, id => id === home)
    ctx.sidebarRight.openResourceIn(home, sideAddress(row.id), { kind: 'sidechat' })
  }
}
