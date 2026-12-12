import { spawnSync } from 'node:child_process'
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync, realpathSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const project = fileURLToPath(new URL('..', import.meta.url))
const dir = realpathSync(mkdtempSync(join(tmpdir(), 'dsh-setup-test-')))
const side = process.env.DSH_SIDECHAT_TGZ
const plus = 'dsh-sidechat-plus'
const official = '@deepseek-ai/dsh-client-ui-sidechat'
const base = ['@deepseek-ai/dsh-base', '@deepseek-ai/dsh-web-app', '@deepseek-ai/dsh-desktop-host']
const main = join(project, 'setup/desktop.cjs')
function fixture(variant, patch) {
  const root = join(dir, variant)
  const profile = join(root, 'profiles/desktop')
  mkdirSync(profile, { recursive: true })
  const meta = join(profile, 'package.json')
  const config = join(profile, 'cordis.patch.yml')
  const read = () => JSON.parse(readFileSync(meta, 'utf8'))
  const write = value => writeFileSync(meta, JSON.stringify(value))
  const bundles = () => read().dsh.profile.bundles
  write({ name: 'dsh-profile-desktop', private: true, dependencies: {}, dsh: { profile: { bundles: base } } })
  writeFileSync(join(profile, 'cordis.yml'), '[]\n')
  writeFileSync(config, patch)
  writeFileSync(
    join(profile, 'pnpm-workspace.yaml'),
    "packages:\n  - '.'\nnodeLinker: hoisted\nautoInstallPeers: false\n",
  )
  const run = mode => {
    const proc = spawnSync(process.execPath, [main, mode], {
      cwd: dir,
      timeout: 130000,
      encoding: 'utf8',
      env: {
        PATH: process.env.PATH,
        LANG: 'en_US.UTF-8',
        HOME: root,
        TMPDIR: tmpdir(),
        DSH_HOME: root,
        DSH_APP: process.env.DSH_APP,
        DSH_PLUS_TGZ: tarball,
        DSH_SIDECHAT_TGZ: side && resolve(side),
        DSH_SETUP_OFFLINE: side ? '1' : '0',
      },
    })
    if (proc.status !== 0)
      throw Error(variant + ' ' + mode + ' ' + (proc.error?.message ?? '') + proc.stdout + proc.stderr)
    return proc.stdout
  }
  return { profile, root, read, write, bundles, config, run, text: () => readFileSync(config, 'utf8') }
}

function exercise(profile) {
  const app = process.env.DSH_APP ?? '/Applications/DeepSeek Harness.app'
  const resources = join(app, 'Contents/Resources')
  const result = spawnSync(
    join(app, 'Contents/MacOS/DeepSeek Harness'),
    [join(project, 'test/desktop/runner.cjs'), 'packaged', '-', resources],
    {
      cwd: profile.root,
      timeout: 120000,
      encoding: 'utf8',
      env: {
        HOME: profile.root,
        DSH_HOME: profile.root,
        ELECTRON_RUN_AS_NODE: '1',
        DSH_TELEMETRY_DISABLED: '1',
        DSH_PRIMARY_RUNTIME: join(resources, 'runtime/primary-runtime'),
        TMPDIR: tmpdir(),
        PATH: process.env.PATH,
        LANG: 'en_US.UTF-8',
      },
    },
  )
  assert.equal(result.status, 0, result.stdout + result.stderr)
  assert.match(result.stdout + result.stderr, /PASS move one of three/)
  console.log('PASS host startup and full scenario replay against installed tarballs')
}

let tarball
try {
  const pack = spawnSync('npm', ['pack', '--pack-destination', dir, '--cache', join(dir, 'npm-cache')], {
    cwd: project,
    encoding: 'utf8',
  })
  assert.equal(pack.status, 0, pack.stderr)
  tarball = join(dir, pack.stdout.trim().split('\n').at(-1))
  const bare = fixture('default', '# local settings\n[]\n')
  const initial = bare.text()
  assert.match(bare.run('check'), /待安装.*sidechat/)
  assert.equal(bare.text(), initial)
  bare.run('install')
  assert.deepEqual(bare.bundles(), [...base, official, plus])
  const live = bare.text()
  assert.match(live, /first-search/)
  assert.match(bare.run('install'), /没有重复安装/)
  assert.equal(bare.text(), live)
  bare.run('upgrade')
  assert.equal(bare.text(), live)
  assert.deepEqual(bare.bundles(), [...base, official, plus])
  exercise(bare)
  bare.run('remove')
  assert.deepEqual(bare.bundles(), base)
  assert.equal(bare.text(), initial)
  console.log(
    'PASS default Desktop profile, official package manager install, re-install, upgrade and removal',
  )
  const custom = fixture(
    'existing',
    '# existing tools\n- id: tool-session-control\n  disabled: false\n- id: session-query-sqlite\n  config:\n    path: ":memory:"\n    openAt: first-search\n- insert:\n    - id: personal-query\n      name: "@deepseek-ai/dsh-tool-session-query"\n',
  )
  const prev = custom.text()
  custom.run('install')
  assert.equal(custom.text(), prev)
  const stateFile = join(custom.root, 'sidechat-plus/desktop/managed.json')
  const state = JSON.parse(readFileSync(stateFile, 'utf8'))
  delete state.added[official] // fixture now owns the pre-existing SideChat package
  writeFileSync(stateFile, JSON.stringify(state))
  custom.run('remove')
  assert.deepEqual(custom.bundles(), [...base, official])
  const before = custom.read().dependencies[official]
  assert.match(custom.run('check'), /待安装 dsh-sidechat-plus/)
  custom.run('install')
  assert.deepEqual(custom.bundles(), [...base, official, plus])
  assert.equal(custom.text(), prev)
  exercise(custom)
  custom.run('remove')
  assert.equal(custom.read().dependencies[official], before)
  assert.equal(custom.text(), prev)
  console.log(
    'PASS prior official SideChat plus custom query ID, no duplicated providers, original dependencies retained',
  )
  rmSync(dir, { recursive: true, force: true })
} catch (e) {
  console.error('Temporary fixture retained', dir)
  throw e
}
