import { spawnSync } from 'node:child_process'
import { join, resolve } from 'node:path'
import { homedir, tmpdir } from 'node:os'
import { existsSync, mkdtempSync, rmSync, realpathSync, readFileSync, readdirSync, renameSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const app = process.env.DSH_APP ?? '/Applications/DeepSeek Harness.app'
const electron = join(app, 'Contents/MacOS/DeepSeek Harness')
const side = resolve(
  process.env.DSH_SIDECHAT_DIR ??
    join(homedir(), '.dsh/profiles/desktop/node_modules/@deepseek-ai/dsh-client-ui-sidechat'),
)
const runtime = join(app, 'Contents/Resources')
const script = fileURLToPath(new URL('../test/desktop/runner.cjs', import.meta.url))
for (const mode of ['bare', 'official']) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'sidechat-plus-test-')))
  try {
    const held = join(root, 'absent-origin')
    let originDir
    for (const phase of mode === 'bare' ? [mode] : [mode, 'restart', 'restored']) {
      if (phase === 'restart') {
        // The isolated test process has stopped. Only its mkdtemp is touched.
        // Move one test session temporarily out of the fixture's catalog.
        const { origin } = JSON.parse(readFileSync(join(root, 'fixture.json'), 'utf8')).missing
        if (!/^session-[a-z0-9-]+$/.test(origin)) throw Error('Invalid isolated fixture')
        const home = join(root, 'sessions')
        const matches = readdirSync(home)
          .map(dir => join(home, dir, origin))
          .filter(p => existsSync(p))
        if (matches.length !== 1) throw Error('Expected one isolated test session')
        originDir = matches[0]
        renameSync(originDir, held)
      }
      if (phase === 'restored') renameSync(held, originDir)
      const result = spawnSync(electron, [script, phase, side, runtime], {
        cwd: root,
        stdio: 'inherit',
        timeout: 110000,
        env: {
          DSH_TEST_WORKTREE_POOL: process.env.DSH_TEST_WORKTREE_POOL,
          PATH: process.env.PATH,
          LANG: 'en_US.UTF-8',
          TMPDIR: tmpdir(),
          HOME: root,
          DSH_HOME: root,
          ELECTRON_RUN_AS_NODE: '1',
          DSH_TELEMETRY_DISABLED: '1',
          DSH_PRIMARY_RUNTIME: join(runtime, 'runtime/primary-runtime'),
        },
      })
      if (result.error) throw result.error
      if (result.status !== 0 || !existsSync(join(root, 'pass-' + phase))) {
        console.error('Harness scenario did not complete', phase)
        process.exitCode = 1
        break
      }
    }
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
  if (process.exitCode) break
}
