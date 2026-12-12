import { check, requireId } from './api.js'

// The current SessionController emits an added event with no source id for ordinary
// forks. Observe successful calls at that one boundary instead of matching transcript
// prefixes. Keep dynamic this, rejection semantics and any pre-existing wrapper.
export function observeForks(controller, findChild, branches, log) {
  const original = controller.fork
  const descriptor = Object.getOwnPropertyDescriptor(controller, 'fork')
  let live = true
  const active = new Set()
  async function record(request, childId) {
    if (request.origin === 'side') return
    const child = findChild(childId)
    const cut = (child?.session?.inheritedEventCount ?? 0) - 1
    if (cut < 0) throw new Error('missing inherited boundary')
    // A running source can have unclaimed input in its snapshot. Never replay
    // a queued source request when continuing a new, independent branch.
    if(child.inbox && (child.inbox.nextTurn.length || child.inbox.nextStep.length)) {
      const inherited=await child.session.readEvents(0,cut+1)
      const ids=new Set(inherited.filter(e=>e.type==='agent/inbox/spliced').flatMap(e=>e.data.inserted.map(m=>m.id)))
      for(const item of [...child.inbox.nextTurn,...child.inbox.nextStep]) {
        if(ids.has(item.id))child.inbox.remove(item.id)
      }
    }
    await branches.put(childId, { parent: request.sessionId, cut })
  }
  function fork(...args) {
    const operation = original.apply(this, args)
    if (!live) return operation
    const pending = Promise.resolve(operation).then(async result => {
      // A failed optional metadata write must never cause a retry of a successful fork.
      try { await record(args[0], result.sessionId) }
      catch (error) { log.warn('sidechat-plus: unable to save fork metadata', error.message) }
      return result
    })
    active.add(pending)
    const done = () => active.delete(pending)
    pending.then(done, done)
    return pending
  }
  Object.defineProperty(controller, 'fork', { configurable: true, writable: true, value: fork })
  return async () => {
    live = false
    if (controller.fork === fork) {
      if (descriptor) Object.defineProperty(controller, 'fork', descriptor)
      else delete controller.fork
    }
    await Promise.allSettled(active)
  }
}

export function catalogOf(items, archived, branches, directory) {
  const rows = new Map()
  for (const item of items) {
    const id = item.sessionId
    if (!id || item.origin === 'subagent' || item.formatStatus === 'migration-required') continue
    const record = branches.get(id)
    const parent = item.parentSessionId ?? record?.parent
    const title = item.projections?.values?.title
    rows.set(id, {
      id, title: typeof title === 'string' ? title : '', cwd: directory(item),
      parent: parent === id ? undefined : parent, cut: record?.cut,
      kind: item.origin === 'side' ? 'side' : record ? 'fork' : 'chat',
      archived: archived.has(id), running: !!item.running, live: !!item.agentAvailable,
      updatedAt: item.updatedAt, blank: item.blank,
    })
  }
  return rows
}

export async function catalog(ctx, store, signal) {
  const { items } = await ctx.sessionController.list({}, signal)
  const cwd = ctx.get('workingDirectory')
  return catalogOf(items, new Set(ctx.workspaceRegistry.archivedSessionIds), store.branches, item => {
    const agent = ctx.agents.get(item.sessionId)
    return (agent && cwd?.get(agent.session)) ?? item.projections?.values?.workingDirectory ?? item.cwd
  })
}

function ancestors(rows, id) {
  const path = new Set()
  for (let p = rows.get(id)?.parent; p && rows.has(p) && p !== id && !path.has(p); p = rows.get(p)?.parent) path.add(p)
  return path
}

export function relationship(rows, source, row) {
  if (row.id === source.id) return 'self'
  if (row.id === source.parent) return 'parent'
  if (row.parent === source.id) return row.kind === 'side' ? 'side' : 'branch'
  if (source.parent && row.parent === source.parent) return 'sibling'
  if (ancestors(rows, source.id).has(row.id)) return 'ancestor'
  if (ancestors(rows, row.id).has(source.id)) return 'descendant'
  return 'other'
}

export function sameFolder(a, b) {
  return a?.id === b?.id || (!!a?.cwd && a.cwd === b?.cwd)
}

export function listRelated(rows, sourceId, options = {}, owner = false) {
  const source = rows.get(requireId(sourceId))
  check(source, '来源会话不可用，请打开普通会话或侧聊。', 404)
  const { archived = false, relation, title, query = '', cursor = 0, limit = 40 } = options
  check(typeof query === 'string' && (title === undefined || typeof title === 'string') &&
    Number.isSafeInteger(cursor) && cursor >= 0 && Number.isSafeInteger(limit) && limit >= 1 && limit <= 100,
    '筛选或分页参数无效')
  const visible = new Map([...rows].filter(([, item]) => (owner && options.allFolders === true) || sameFolder(source,item)))
  const view = row => ({
    ...row, relation: relationship(visible, source, row),
    parent: visible.has(row.parent) ? row.parent : undefined,
    otherFolder: !sameFolder(source,row),
  })
  const q = query.trim().toLowerCase()
  const candidates = []
  for (const row of visible.values()) {
    if (row.id === sourceId || !!archived !== row.archived) continue
    if (title !== undefined && row.title !== title) continue
    if (q && ![row.id,row.title,owner ? row.cwd : ''].some(s => s?.toLowerCase().includes(q))) continue
    const candidate = view(row)
    if (options.relatedOnly && candidate.relation === 'other') continue
    if (relation && candidate.relation !== relation) continue
    candidates.push(candidate)
  }
  const rank={parent:0,side:1,branch:1,sibling:2,ancestor:3,descendant:3,other:4}
  candidates.sort((a,b) => rank[a.relation]-rank[b.relation] ||
    (b.updatedAt ?? 0) - (a.updatedAt ?? 0) || a.id.localeCompare(b.id))
  return {
    current: view(source), total: candidates.length,
    items: candidates.slice(cursor, cursor + limit),
    nextCursor: candidates.length > cursor + limit ? cursor + limit : null,
    ambiguous: candidates.length > 1 && (title !== undefined || !!relation),
  }
}
