// Opt-in only. Leaves one linked checkout for inspection. Does not modify the
// source worktree, publish a branch, or remove any existing checkout.
const assert = require('node:assert/strict')
const { join, dirname, basename } = require('node:path')
const { execFileSync } = require('node:child_process')
const { readFile, writeFile, unlink } = require('node:fs/promises')
const { randomUUID } = require('node:crypto')
module.exports = async ({ ctx, post, source, worktreeRoot, create, say }) => {
  const workspace = await ctx.workspaceRegistry.create(source, 'Git fork test')
  const a = await create(workspace.id)
  await say(a, 'git-branch-start')
  const current = await post('cut', { sessionId: a.id })
  assert.equal(current.worktreeRoot, worktreeRoot)
  assert.equal(current.git.root, source)
  const b = (await ctx.sessionController.fork({ sessionId: a.id, atSeq: current.seq })).sessionId
  const args = { sessionId: a.id, childId: b, cwd: current.cwd, head: current.git.head, copy: true }
  await post('locate', { ...args, head: '1'.repeat(40) }, 409)
  const tree = await post('locate', args)
  console.log('LINKED_CHECKOUT', tree.path)
  assert.equal(dirname(dirname(tree.path)), worktreeRoot)
  assert.equal(basename(tree.path), basename(source))
  const git = (dir, ...argv) => execFileSync('git', argv, { cwd: dir, encoding: 'utf8' }).trim()
  assert.equal(git(tree.path, 'rev-parse', 'HEAD'), args.head)
  assert.equal(git(tree.path, 'branch', '--show-current'), tree.branch)
  assert.equal(git(source, 'status', '--short'), git(tree.path, 'status', '--short'))
  assert.equal((await post('locate', args)).path, tree.path)
  assert.equal(ctx.workingDirectory.get(ctx.agents.get(b).session), tree.path)
  assert.equal(ctx.workingDirectory.get(a.session), source)
  const name = 'test-only-' + randomUUID()
  const path = join(tree.path, name)
  await writeFile(path, 'isolation', { flag: 'wx' })
  try {
    await assert.rejects(readFile(join(source, name)), { code: 'ENOENT' })
  } finally {
    await unlink(path)
  }
  const local = await post('list', { sessionId: a.id })
  assert.ok(!local.items.some(r => r.id === b))
  const global = await post('list', { sessionId: a.id, allFolders: true })
  const target = global.items.find(r => r.id === b)
  assert.equal(target.relation, 'branch')
  assert.equal(target.otherFolder, true)
  await post('history', { sessionId: a.id, targetId: b }, 403)
  const send = {
    sessionId: a.id,
    targetId: b,
    expected: { title: target.title, cwd: target.cwd },
    text: 'isolation test',
    requestId: randomUUID(),
  }
  await post('send', send, 403)
  await post('send', { ...send, confirmFolder: true })
  await ctx.agents.get(b).whenIdle()
  console.log(
    'PASS isolated Git checkout, commit, file independence, retry, cross-tree read and explicit send',
  )
}
