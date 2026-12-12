import { diagnostic } from './i18n.js'
import { check, requireId } from './api.js'
import { project } from './git.js'
import { inspect } from './history.js'

// Explicit history cuts must point at a settled turn. An implicit fork during
// generation keeps the last committed event. The host builds synthetic closers.
export function boundary(events, atSeq) {
  const started = events.findLast(e => e.type === 'turn/start')
  check(started, diagnostic('fork.first'), 409)
  if (atSeq !== undefined) {
    const end = events.find(e => e.seq === atSeq)
    check(end?.type === 'turn/end' && end.data.reason.kind !== 'forked', diagnostic('fork.turn'), 409)
    return { seq: end.seq, turn: end.data.turn, running: false }
  }
  const end = events.findLast(e => e.type === 'turn/end')
  const running = !end || end.seq < started.seq
  if (running) return { seq: events.at(-1).seq, turn: started.data.turn, running }
  // A completed /compact and a restored model selection can both follow
  // turn/end. Preserve the settled prefix without inheriting the next input,
  // an unfinished command, or a partially written summary.
  let seq = end.seq
  let compacting = false
  const commands = new Set()
  for (const event of events.slice(events.lastIndexOf(end) + 1)) {
    // /compact rewrites the surface using a synthetic user/message with
    // a replace operation. Only an appended prompt begins a new input.
    if (
      event.type === 'turn/start' ||
      event.type === 'agent/inbox/spliced' ||
      (event.type === 'user/message' && event.surfaceOp?.op !== 'replace')
    )
      break
    if (event.type === 'command/run') commands.add(event.data.commandId)
    if (event.type === 'command/done') commands.delete(event.data.commandId)
    if (event.type === 'compaction/start') compacting = true
    if (event.type === 'compaction/end') compacting = false
    if (!commands.size && !compacting) seq = event.seq
  }
  return { seq, turn: end.data.turn, running }
}

export async function forkInfo(ctx, { sessionId, atSeq }, signal) {
  const id = requireId(sessionId)
  check(!ctx.workspaceRegistry.archivedSessionIds.includes(id), diagnostic('fork.archived'), 409)
  return inspect(ctx, id, signal, async lease => {
    check(lease.header.origin !== 'subagent', diagnostic('fork.type'), 403)
    const events = await lease.data.readEvents(0, lease.persistedEventCount ?? lease.cursor + 1)
    const cut = boundary(events, atSeq)
    const agent = ctx.agents.get(id)
    const wd = ctx.get('workingDirectory')
    const previous = events.findLast(e => e.type === 'workspace-root/change')?.data
    const remote = agent && wd ? wd.host(agent.session) : previous?.host
    const cwd = (agent && wd?.get(agent.session)) ?? previous?.cwd ?? lease.header.cwd
    const git = await project({ cwd: (previous?.cwd ?? lease.header.cwd) ? cwd : undefined, remote }, signal)
    return { ...cut, cwd, remote: !!remote, git }
  })
}

export function sourceOf(store, { sessionId }) {
  const entry = store.branches.get(requireId(sessionId))
  return entry ?? null
}
