import { test } from 'node:test'
import { execFileSync } from 'node:child_process'
import { mkdtemp, realpath, rm, writeFile, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'
import { installWorktrees, worktreeName } from '../lib/worktree.js'

async function fixture(t) {
  const cwd = await realpath(await mkdtemp(join(tmpdir(), 'dsh-fork-test-')))
  t.after(() => rm(cwd, { recursive: true, force: true }))
  const git = (...args) =>
    execFileSync(
      'git',
      [
        '-c',
        'core.hooksPath=/dev/null',
        '-c',
        'commit.gpgsign=false',
        '-c',
        'user.name=Test',
        '-c',
        'user.email=test@example.invalid',
        ...args,
      ],
      { cwd, encoding: 'utf8' },
    ).trim()
  git('init', '-q')
  git('commit', '-qm', 'baseline', '--allow-empty')
  const head = git('rev-parse', 'HEAD')
  const parent = { id: 'a', session: { cwd } },
    events = []
  const child = {
    id: 'b',
    session: { cwd, inheritedEventCount: 10, readEvents: async () => events },
    inbox: { nextTurn: [], nextStep: [] },
  }
  const agents = new Map([
    ['a', parent],
    ['b', child],
  ])
  const workingDirectory = {
    get: s => s.cwd,
    host: s => s.host,
    set: async (a, dir) => {
      a.session.cwd = dir
    },
  }
  const record = { parent: 'a', cut: 9 }
  const branches = new Map([['b', record]])
  branches.put = branches.set
  const ctx = {
    workspaceRegistry: { archivedSessionIds: [] },
    agents,
    workingDirectory,
    get: key => ctx[key],
  }
  return {
    ctx,
    parent,
    child,
    events,
    branches,
    args: { cwd, sessionId: 'a', childId: 'b', head },
    git,
    install: config => installWorktrees(ctx, { branches }, config),
  }
}

test('a blocked checkout can use the existing conversation in place without making a branch', async t => {
  const { args, branches, install, git } = await fixture(t)
  const pool = await mkdtemp(join(tmpdir(), 'dsh-blocked-pool-'))
  t.after(() => rm(pool, { recursive: true, force: true }))
  const blocker = join(pool, 'file')
  await writeFile(blocker, 'unrelated user data')
  const locate = install({ worktreeRoot: join(blocker, 'bad') })
  const signal = AbortSignal.timeout(5000)
  await assert.rejects(locate(args, signal), /准备工作目录/)
  assert.equal(await readFile(blocker, 'utf8'), 'unrelated user data')
  assert.equal(branches.get('b').tree, undefined)
  assert.equal((await locate({ ...args, head: undefined }, signal)).directory, args.cwd)
  assert.equal(git('worktree', 'list', '--porcelain').match(/^worktree /gm).length, 1)
  assert.equal(git('branch', '--list').split('\n').length, 1)
})
test('official clean-checkout provider is preferred, with an idempotent retry', async t => {
  const { ctx, child, parent, args, install } = await fixture(t)
  const locate = install()
  const signal = AbortSignal.timeout(5000)
  let calls = 0
  ctx.worktrees = {
    async create(agent, spec) {
      calls++
      assert.equal(agent, child)
      assert.equal(spec.from, args.head)
      assert.equal(spec.name, 'codex/' + worktreeName(child.id))
      assert.equal(spec.fetch, false)
      agent.session.cwd = '/fixture-new'
      return { path: agent.session.cwd }
    },
  }
  const result = await locate(args, signal)
  assert.equal(result.native, true)
  assert.equal((await locate(args, signal)).directory, '/fixture-new')
  assert.equal(calls, 1)
  assert.equal(parent.session.cwd, args.cwd)
})
test('a host refusal preserves prepared files on fallback, stale sessions cannot move', async t => {
  const { ctx, child, branches, events, args, install } = await fixture(t)
  const locate = install()
  const signal = AbortSignal.timeout(5000)
  const prepared = join(args.cwd, 'fixture')
  await writeFile(prepared, 'preserved')
  branches.get('b').tree = { path: prepared, directory: prepared, stage: 'prepared' }
  const shared = { ...args, head: undefined }
  assert.deepEqual(await locate(shared, signal), { directory: args.cwd, retained: prepared })
  assert.equal(await readFile(prepared, 'utf8'), 'preserved')
  ctx.workspaceRegistry.archivedSessionIds.push('a')
  await assert.rejects(locate(shared, signal), /恢复/)
  ctx.workspaceRegistry.archivedSessionIds.length = 0
  child.session.host = { id: 'remote' }
  await assert.rejects(locate(shared, signal), /主机/)
  delete child.session.host
  events.push({ type: 'turn/start' })
  await assert.rejects(locate(shared, signal), /开始使用/)
})
