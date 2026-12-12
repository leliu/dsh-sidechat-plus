import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { mkdtemp, mkdir, writeFile, readFile, symlink, rm, realpath, unlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { project, snapshot, materialize } from '../lib/git.js'

function git(cwd, ...args) {
  return execFileSync(
    'git',
    [
      '-c',
      'core.hooksPath=/dev/null',
      '-c',
      'commit.gpgsign=false',
      '-c',
      'user.name=Test',
      '-c',
      'user.email=fixture@example.invalid',
      ...args,
    ],
    { cwd, encoding: 'utf8' },
  ).trim()
}
async function fixture(t) {
  const dir = await realpath(await mkdtemp(join(tmpdir(), 'sidechat-files-')))
  t.after(() => rm(dir, { recursive: true, force: true }))
  return dir
}

test('remote, detached directory, empty repository and nested project boundaries', async t => {
  const dir = await fixture(t)
  assert.equal((await project({ cwd: dir, remote: true })).available, false)
  assert.equal((await project({})).available, false)
  assert.equal((await project({ cwd: dir })).available, false)
  git(dir, 'init', '-q')
  assert.match((await project({ cwd: dir })).reason, /提交/)
  const child = join(dir, '项目')
  await mkdir(child)
  await writeFile(join(child, 'file'), 'contents')
  git(dir, 'add', '.')
  git(dir, 'commit', '-qm', 'fixture')
  assert.deepEqual(await project({ cwd: child }), {
    available: true,
    root: dir,
    head: git(dir, 'rev-parse', 'HEAD'),
    subdirectory: '项目',
    dirty: false,
  })
})

test('staged, unstaged, binary, deleted and untracked files transfer without touching original or ignored files', async t => {
  const dir = await fixture(t)
  const src = join(dir, 'source'),
    dst = join(dir, 'dest')
  await mkdir(src)
  git(src, 'init', '-q')
  await writeFile(join(src, '.gitignore'), 'private\n')
  await writeFile(join(src, 'private'), 'do not copy')
  await writeFile(join(src, 'a'), 'v1\n')
  await writeFile(join(src, 'delete'), 'old')
  git(src, 'add', '.')
  git(src, 'commit', '-qm', 'fixture')
  git(dir, 'clone', '-q', '--local', 'source', 'dest')
  await writeFile(join(src, 'a'), 'v2\n')
  await writeFile(join(src, 'binary'), Buffer.from([0, 1, 255, 4]))
  git(src, 'add', 'a', 'binary')
  await writeFile(join(src, 'a'), 'v3\n')
  await unlink(join(src, 'delete'))
  await mkdir(join(src, '新建'))
  await writeFile(join(src, '新建', 'copy\none'), 'untracked')
  assert.equal((await project({ cwd: src })).dirty, true)
  const before = await snapshot(src)
  assert.equal(before.files.length, 1)
  await materialize(dst, before)
  assert.equal(git(dst, 'show', ':a'), 'v2')
  assert.equal(await readFile(join(dst, 'a'), 'utf8'), 'v3\n')
  assert.equal(await readFile(join(dst, '新建', 'copy\none'), 'utf8'), 'untracked')
  await assert.rejects(readFile(join(dst, 'private')), { code: 'ENOENT' })
  assert.equal(git(src, 'status', '--porcelain'), git(dst, 'status', '--porcelain'))
  await writeFile(join(dst, 'a'), 'changed independently')
  assert.equal((await snapshot(src)).digest, before.digest)
  assert.notEqual((await snapshot(dst)).digest, before.digest)
})

test('untracked links never copy contents outside the repository', async t => {
  const src = await fixture(t)
  git(src, 'init', '-q')
  git(src, 'commit', '--allow-empty', '-qm', 'fixture')
  await symlink('../outside', join(src, 'link'))
  await assert.rejects(snapshot(src), /链接/)
})
