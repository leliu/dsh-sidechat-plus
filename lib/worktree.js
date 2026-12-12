import { diagnostic } from './i18n.js'
import { homedir } from 'node:os'
import { basename, dirname, isAbsolute, join, relative, sep } from 'node:path'
import { mkdir, realpath, rmdir, stat } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { check, InputError, requireId } from './api.js'
import { gitAt, materialize, project, snapshot } from './git.js'

export function worktreeName(id) {
  return 'sidechat-' + createHash('sha256').update(requireId(id)).digest('hex').slice(0, 14)
}
const exists = path =>
  stat(path).then(
    () => true,
    e => {
      if (e.code !== 'ENOENT') throw e
      return false
    },
  )
const inside = (outer, inner) => {
  const delta = relative(outer, inner)
  return !isAbsolute(delta) && !delta.split(sep).includes('..')
}

async function verifyTarget(tree, signal) {
  const git = await gitAt(tree.path, signal)
  const current = await project({ cwd: tree.path }, signal)
  const common = async run =>
    realpath((await run(['rev-parse', '--path-format=absolute', '--git-common-dir'])).toString().trimEnd())
  const src = await gitAt(tree.root, signal)
  check(
    current.root === tree.path &&
      current.head === tree.head &&
      (await git(['symbolic-ref', '--short', 'HEAD'])).toString().trim() === tree.branch &&
      (await common(git)) === (await common(src)),
    diagnostic('tree.changed', { path: tree.path }),
    409,
  )
  return current
}

// A deterministic per-child checkout and an uncoupled directory switch make a
// retry safe after loss of the response or rejection by the host access policy.
async function prepare(tree, changes, owned, signal) {
  const git = await gitAt(tree.root, signal)
  if (!(await exists(tree.path))) {
    check(!owned, diagnostic('tree.moved'), 409)
    await git(['worktree', 'add', '-b', tree.branch, '--', tree.path, tree.head])
  }
  const current = await verifyTarget(tree, signal)
  if (!changes) {
    check(!current.dirty, diagnostic('tree.dirty', { path: tree.path }), 409)
    return
  }
  if (current.dirty) {
    check(
      (await snapshot(tree.path, signal)).digest === changes.digest,
      diagnostic('tree.preserved', { path: tree.path }),
      409,
    )
  } else await materialize(tree.path, changes, signal)
}

async function validateChild(ctx, agent, parent) {
  const archived = ctx.workspaceRegistry.archivedSessionIds
  check(!archived.includes(parent.id) && !archived.includes(agent.id), diagnostic('tree.archived'), 409)
  const events = await agent.session.readEvents(agent.session.inheritedEventCount)
  check(
    !events.some(
      e => e.type === 'turn/start' || e.type === 'user/message' || e.type === 'workspace-root/change',
    ) &&
      !agent.inbox.nextTurn.length &&
      !agent.inbox.nextStep.length,
    diagnostic('tree.started'),
    409,
  )
  check(
    ctx.agents.get(agent.id) === agent && ctx.agents.get(parent.id) === parent,
    diagnostic('tree.session'),
    409,
  )
}

export function installWorktrees(ctx, store, config = {}) {
  const pending = new Set()
  return async function locate({ sessionId, childId, cwd, head, copy = false }, signal) {
    const record = store.branches.get(requireId(childId))
    const parent = ctx.agents.get(requireId(sessionId))
    const child = ctx.agents.get(childId)
    const wd = ctx.get('workingDirectory')
    check(
      record?.parent === sessionId &&
        child &&
        parent &&
        wd &&
        childId !== sessionId &&
        child.session.inheritedEventCount === record.cut + 1,
      diagnostic('tree.source'),
      409,
    )
    check(!pending.has(childId), diagnostic('tree.busy'), 409)
    check(
      cwd && cwd === wd.get(parent.session) && !wd.host(parent.session) && !wd.host(child.session),
      diagnostic('tree.host'),
      409,
    )
    pending.add(childId)
    const save = tree => store.branches.put(childId, { ...record, tree })
    let tree = record.tree,
      newFolder
    try {
      if (tree?.stage === 'ready' || (tree?.directory && wd.get(child.session) === tree.directory)) {
        check(wd.get(child.session) === tree.directory, diagnostic('tree.switched'), 409)
        return tree
      }
      await validateChild(ctx, child, parent)
      if (head === undefined) {
        if (wd.get(child.session) !== cwd) await wd.set(child, cwd, signal)
        // If a later host policy denied switching the session, the user can
        // still open this same child locally. Never erase an existing checkout.
        return { directory: cwd, ...(tree ? { retained: tree.path } : {}) }
      }
      const info = await project({ cwd }, signal)
      check(info.available && info.head === head, diagnostic('tree.commit'), 409)
      check(typeof copy === 'boolean', diagnostic('tree.copy'))
      const name = worktreeName(childId)
      const branch = 'codex/' + name
      const official = ctx.get('worktrees')
      if (
        !tree &&
        !copy &&
        !config.worktreeRoot &&
        !info.subdirectory &&
        wd.get(child.session) === cwd &&
        typeof official?.create === 'function'
      ) {
        const result = await official.create(child, { name: branch, from: head, fetch: false }, signal)
        tree = {
          root: info.root,
          head,
          path: result.path,
          directory: result.path,
          branch,
          stage: 'ready',
          native: true,
        }
        await save(tree)
        return tree
      }
      const changes = copy ? await snapshot(info.root, signal) : null
      if (tree)
        check(
          tree.root === info.root && tree.head === head && tree.digest === changes?.digest,
          diagnostic('tree.check', { path: tree.path }),
          409,
        )
      else {
        const pool = config.worktreeRoot ?? join(homedir(), '.dsh', 'worktrees')
        check(isAbsolute(pool) && !inside(info.root, pool), diagnostic('tree.outside'), 409)
        await mkdir(pool, { recursive: true, mode: 0o700 })
        const canonical = await realpath(pool)
        check(!inside(info.root, canonical), diagnostic('tree.inside'), 409)
        const folder = join(canonical, name)
        const path = join(folder, basename(info.root))
        check(!(await exists(folder)), diagnostic('tree.occupied'), 409)
        tree = {
          root: info.root,
          head,
          path,
          branch,
          stage: 'reserved',
          ...(changes ? { digest: changes.digest } : {}),
        }
        await save(tree)
        await mkdir(folder, { mode: 0o700 })
        newFolder = folder
      }
      check(
        tree.branch === branch &&
          basename(dirname(tree.path)) === name &&
          basename(tree.path) === basename(info.root) &&
          (await realpath(dirname(tree.path))) === dirname(tree.path),
        diagnostic('tree.target'),
        409,
      )
      await prepare(tree, changes, tree.stage === 'prepared', signal)
      const directory = await realpath(join(tree.path, info.subdirectory))
      check(inside(tree.path, directory), diagnostic('tree.subpath'), 409)
      tree = { ...tree, directory, stage: 'prepared' }
      await save(tree)
      await validateChild(ctx, child, parent)
      check(wd.get(parent.session) === cwd && !wd.host(parent.session), diagnostic('tree.stale'), 409)
      await wd.set(child, directory, signal)
      tree = { ...tree, stage: 'ready' }
      await save(tree)
      return tree
    } catch (error) {
      if (tree?.stage === 'reserved' && !(await exists(tree.path).catch(() => true))) {
        if (newFolder) await rmdir(newFolder).catch(() => {}) // empty, owned directory only
        const { parent, cut } = record
        await store.branches.put(childId, { parent, cut })
        tree = undefined
      }
      if (error instanceof InputError || signal.aborted) throw error
      const reason =
        error.code === 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER'
          ? diagnostic('tree.size')
          : error.code === 'EACCES'
            ? diagnostic('tree.access')
            : diagnostic('tree.failed')
      const hint = tree ? diagnostic('tree.retry', { path: tree.path }) : diagnostic('tree.fallback')
      throw new InputError({ zh: reason.zh + hint.zh, en: reason.en + hint.en }, 409)
    } finally {
      pending.delete(childId)
    }
  }
}
