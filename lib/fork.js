import { check, requireId } from './api.js'
import { project } from './git.js'
import { inspect } from './history.js'

// Explicit history cuts must point at a settled turn. An implicit fork during
// generation keeps the last committed event. The host builds synthetic closers.
export function boundary(events, atSeq) {
  const started = events.findLast(e => e.type === 'turn/start')
  check(started, '请先在来源会话里开始一轮对话。', 409)
  if (atSeq !== undefined) {
    const end = events.find(e => e.seq === atSeq)
    check(
      end?.type === 'turn/end' && end.data.reason.kind !== 'forked',
      '只能从已经结束的真实轮次分支。',
      409,
    )
    return { seq: end.seq, turn: end.data.turn, running: false }
  }
  const end = events.findLast(e => e.type === 'turn/end')
  const running = !end || end.seq < started.seq
  return {
    seq: running ? events.at(-1).seq : end.seq,
    turn: running ? started.data.turn : end.data.turn,
    running,
  }
}

export async function forkInfo(ctx, { sessionId, atSeq }, signal) {
  const id = requireId(sessionId)
  check(!ctx.workspaceRegistry.archivedSessionIds.includes(id), '来源已归档，请先恢复。', 409)
  return inspect(ctx, id, signal, async lease => {
    check(lease.header.origin !== 'subagent', '请从普通会话或侧聊创建分支。', 403)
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
