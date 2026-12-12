import { currentText, diagnostic } from './i18n.js'
import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { constants } from 'node:fs'
import { lstat, mkdir, open, realpath, writeFile } from 'node:fs/promises'
import { dirname, isAbsolute, relative, resolve, sep } from 'node:path'
import { check, InputError } from './api.js'

const budget = 32 * 1024 * 1024
const baseFlags = [
  '-c',
  'core.hooksPath=/dev/null',
  '-c',
  'core.fsmonitor=false',
  '-c',
  'submodule.recurse=false',
]
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => !key.startsWith('GIT_')))
Object.assign(env, {
  GIT_TERMINAL_PROMPT: '0',
  GIT_NO_LAZY_FETCH: '1',
  GIT_OPTIONAL_LOCKS: '0',
  GIT_ALLOW_PROTOCOL: '',
})

// Owner actions never interpolate a command string, take a path from a model,
// fetch a remote, or run a repository hook, external diff or content filter.
function run(cwd, args, signal, stdin, allowed = []) {
  return new Promise((done, fail) => {
    const child = execFile(
      'git',
      [...baseFlags, ...args],
      {
        cwd,
        signal,
        env,
        encoding: 'buffer',
        maxBuffer: budget,
        timeout: 90000,
        windowsHide: true,
      },
      (error, out) => {
        if (error && !allowed.includes(error.code)) fail(error)
        else done(out)
      },
    )
    child.stdin.on('error', error => {
      if (error.code !== 'EPIPE') fail(error)
    })
    child.stdin.end(stdin)
  })
}

export async function gitAt(directory, signal) {
  const keys = await run(
    directory,
    ['config', '--null', '--name-only', '--get-regexp', '^filter\\.'],
    signal,
    undefined,
    [1],
  )
  const flags = []
  for (const key of new Set(keys.toString().split('\0'))) {
    if (/^filter\..+\.(clean|smudge|process|required)$/i.test(key))
      flags.push('-c', key + (key.endsWith('.required') ? '=false' : '='))
  }
  return (args, stdin) => run(directory, [...flags, ...args], signal, stdin)
}

const unavailable = reasons => ({ available: false, reason: currentText(reasons), reasons })
export async function project({ cwd, remote }, signal) {
  if (remote) return unavailable(diagnostic('git.remote'))
  if (!cwd || !isAbsolute(cwd)) return unavailable(diagnostic('git.local'))
  try {
    const git = await gitAt(cwd, signal)
    const root = await realpath(
      (await git(['rev-parse', '--show-toplevel'])).toString().replace(/\r?\n$/, ''),
    )
    const subdirectory = relative(root, await realpath(cwd))
    if (subdirectory.split(sep).includes('..') || isAbsolute(subdirectory))
      return unavailable(diagnostic('git.location'))
    const head = (
      await git(['rev-parse', '--verify', '--quiet', 'HEAD^{commit}']).catch(e => {
        if (e.code === 1) return Buffer.alloc(0)
        throw e
      })
    )
      .toString()
      .trim()
    if (!/^(?:[a-f0-9]{40}|[a-f0-9]{64})$/.test(head)) return unavailable(diagnostic('git.commit'))
    const status = await git([
      'status',
      '--porcelain=v1',
      '-z',
      '--untracked-files=normal',
      '--ignore-submodules=none',
    ])
    return { available: true, root, head, subdirectory, dirty: status.length > 0 }
  } catch (error) {
    signal?.throwIfAborted()
    return unavailable(error.code === 'ENOENT' ? diagnostic('git.notFound') : diagnostic('git.read'))
  }
}

async function safePath(root, part) {
  check(
    part &&
      !isAbsolute(part) &&
      !part.split(sep).some(s => !s || ['.', '..', '.git'].includes(s.toLowerCase())),
    diagnostic('git.path'),
    409,
  )
  const file = resolve(root, part)
  let current = dirname(file)
  while (current !== root) {
    const stat = await lstat(current).catch(e => {
      if (e.code !== 'ENOENT') throw e
    })
    check(!stat || stat.isDirectory(), diagnostic('git.link'), 409)
    current = dirname(current)
  }
  return file
}

// Capture both patches independently to preserve a partially staged file.
// Untracked content is opt-in and held only in memory during the checkout.
export async function snapshot(root, signal) {
  const git = await gitAt(root, signal)
  const diff = [
    'diff',
    '--binary',
    '--full-index',
    '--no-color',
    '--no-renames',
    '--no-ext-diff',
    '--no-textconv',
    '--src-prefix=a/',
    '--dst-prefix=b/',
    '--ignore-submodules=none',
  ]
  check(!(await git(['ls-files', '--unmerged', '-z'])).length, diagnostic('git.merge'), 409)
  const staged = await git([...diff, '--cached', 'HEAD', '--'])
  const unstaged = await git([...diff, '--'])
  const files = []
  const hash = createHash('sha256')
  const take = b => hash.update(String(b.length)).update('\0').update(b)
  take(staged)
  take(unstaged)
  let size = staged.length + unstaged.length
  const limit = diagnostic('git.limit')
  check(size <= budget, limit, 413)
  const names = new TextDecoder('utf-8', { fatal: true }).decode(
    await git(['ls-files', '--others', '--exclude-standard', '-z']),
  )
  for (const name of names.split('\0').filter(Boolean)) {
    signal?.throwIfAborted()
    const path = await safePath(root, name)
    const stat = await lstat(path)
    check(stat.isFile(), diagnostic('git.special'), 409)
    check(files.length < 2000 && stat.size <= budget - size, limit, 413)
    const fd = await open(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0))
    try {
      const data = Buffer.alloc(stat.size + 1)
      let count = 0
      while (count < data.length) {
        const read = await fd.read(data, count, data.length - count, null)
        if (!read.bytesRead) break
        count += read.bytesRead
      }
      check(count === stat.size, diagnostic('git.modified'), 409)
      const content = data.subarray(0, count)
      const mode = stat.mode & 0o777
      take(Buffer.from(name))
      take(Buffer.from(String(mode)))
      take(content)
      files.push({ name, content, mode })
      size += count
    } finally {
      await fd.close()
    }
  }
  return { staged, unstaged, files, digest: hash.digest('hex') }
}

export async function materialize(target, changes, signal) {
  const git = await gitAt(target, signal)
  const apply = ['apply', '--whitespace=nowarn', '--binary']
  if (changes.staged.length) await git([...apply, '--index', '-'], changes.staged)
  if (changes.unstaged.length) await git([...apply, '-'], changes.unstaged)
  for (const file of changes.files) {
    signal?.throwIfAborted()
    const path = await safePath(target, file.name)
    await mkdir(dirname(path), { recursive: true })
    await writeFile(path, file.content, { mode: file.mode, flag: 'wx' })
  }
  const actual = await snapshot(target, signal)
  if (actual.digest !== changes.digest) throw new InputError(diagnostic('git.partial'), 409)
}
