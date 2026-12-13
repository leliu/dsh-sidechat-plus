import { spawnSync } from 'node:child_process'
import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  writeFileSync,
  rmSync,
  realpathSync,
  statSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { createHash } from 'node:crypto'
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
const { version } = JSON.parse(readFileSync(join(project, 'package.json')))
const folder = 'SideChat-Plus-' + version + '-macOS'
const kit = join(dir, '验收 安装包', folder)
const commands = {
  check: '1-检查组件.command',
  install: '2-安装.command',
  upgrade: '3-更新.command',
  remove: '4-撤销安装.command',
}
const english = {
  check: 'English/1-Check.command',
  install: 'English/2-Install.command',
  upgrade: 'English/3-Update.command',
  remove: 'English/4-Uninstall.command',
}
function prepareKit() {
  let zip = process.env.DSH_SETUP_ZIP
  if (!zip) {
    const bundle = spawnSync(process.execPath, [join(project, 'scripts/bundle.mjs'), dir], {
      cwd: project,
      encoding: 'utf8',
    })
    assert.equal(bundle.status, 0, bundle.stderr)
    zip = join(dir, folder + '.zip')
  }
  const extract = spawnSync('unzip', ['-q', resolve(zip), '-d', join(dir, '验收 安装包')], {
    encoding: 'utf8',
  })
  assert.equal(extract.status, 0, extract.stderr)
  const checksums = readFileSync(join(kit, 'SHA256SUMS'), 'utf8').trimEnd().split('\n')
  const inventory = checksums.map(line => {
    const [, expected, path] = /^([0-9a-f]{64})  (.+)$/.exec(line)
    assert.equal(
      createHash('sha256')
        .update(readFileSync(join(kit, path)))
        .digest('hex'),
      expected,
      path,
    )
    assert.equal(Boolean(statSync(join(kit, path)).mode & 0o111), path.endsWith('.command'), path)
    return path
  })
  const files = readdirSync(kit, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => join(entry.parentPath, entry.name).slice(kit.length + 1))
  assert.deepEqual(files.sort(), [...inventory, 'SHA256SUMS'].sort())
  for (const file of [...Object.values(commands), ...Object.values(english), 'README.md', 'README.en.md'])
    assert.ok(inventory.includes(file), file)
  const archive = join(kit, plus + '-' + version + '.tgz')
  const listed = spawnSync('tar', ['-tzf', archive], { encoding: 'utf8' })
  assert.equal(listed.status, 0, listed.stderr)
  const entries = listed.stdout.trimEnd().split('\n')
  for (const name of entries)
    assert.match(
      name,
      /^package\/(lib\/[\w-]+\.js|(?:lib\/locales|locale)\/(?:zh|en)\.json|icon\.svg|dist\/client\.js|cordis\.patch\.yml|package\.json|README(?:\.en)?\.md|LICENSE)$/,
    )
  for (const path of [
    'package.json',
    'lib/index.js',
    'dist/client.js',
    'cordis.patch.yml',
    'README.md',
    'README.en.md',
    'locale/zh.json',
    'locale/en.json',
    'lib/locales/zh.json',
    'lib/locales/en.json',
  ])
    assert.ok(entries.includes('package/' + path), path)
  console.log('PASS all ZIP entries, checksums, launcher modes and distribution-only tarball contents')
  return archive
}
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
  const run = (mode, input = 'y\n', language = 'zh') => {
    const fromZip = variant === 'default'
    const proc = spawnSync(
      fromZip ? join(kit, (language === 'en' ? english : commands)[mode]) : process.execPath,
      fromZip ? [] : [main, mode],
      {
        input,
        cwd: dir,
        // Each registry fetch can wait for a retry. Keep the installer's own
        // 120-second idle deadline and give a progressing online run more time.
        timeout: !side && mode === 'install' ? 360000 : 130000,
        encoding: 'utf8',
        env: {
          PATH: process.env.PATH,
          LANG: 'en_US.UTF-8',
          HOME: root,
          TMPDIR: tmpdir(),
          DSH_HOME: root,
          DSH_APP: process.env.DSH_APP,
          DSH_PLUS_LANG: fromZip ? undefined : language,
          DSH_PLUS_TGZ: fromZip ? undefined : tarball,
          DSH_SIDECHAT_TGZ: side && resolve(side),
          DSH_SETUP_OFFLINE: side ? '1' : '0',
        },
      },
    )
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
  tarball = prepareKit()
  const bare = fixture('default', '# local settings\n[]\n')
  const initial = bare.text()
  assert.match(bare.run('check'), /待安装.*sidechat/)
  assert.match(bare.run('check', '\n', 'en'), /To install.*sidechat/)
  assert.equal(bare.text(), initial)
  assert.match(bare.run('install', 'n\n', 'en'), /Type y and press Return/)
  bare.run('install', 'n\n')
  assert.equal(bare.text(), initial)
  assert.deepEqual(bare.bundles(), base)
  assert.deepEqual(bare.read().dependencies, {})
  assert.match(bare.run('install', 'y\n', 'en'), /Verified. Changes take effect/)
  assert.deepEqual(bare.bundles(), [...base, official, plus])
  const live = bare.text()
  assert.match(live, /first-search/)
  assert.match(bare.run('install'), /没有重复安装/)
  assert.equal(bare.text(), live)
  assert.match(bare.run('upgrade', 'y\n', 'en'), /Settings backup/)
  bare.run('upgrade')
  assert.equal(bare.text(), live)
  assert.deepEqual(bare.bundles(), [...base, official, plus])
  exercise(bare)
  // General > Language rewrites flow JSON and can insert a preference above
  // the installer's closing comment. Reproduce that layout without touching
  // a real setting and prove that removal preserves it.
  const preference =
    '- id: locale\n  name: "@deepseek-ai/dsh-client-locale"\n  config:\n    preference: en\n\n'
  const changed = live
    .replace(
      /^- (\{.*\})$/gm,
      (_, line) => '- ' + JSON.stringify(JSON.parse(line), null, 2).replaceAll('\n', '\n  '),
    )
    .replace('# END ', preference + '# END ')
  writeFileSync(bare.config, changed)
  assert.match(bare.run('check', '\n', 'en'), /Harness settings to change 0/)
  assert.match(bare.run('remove', 'y\n', 'en'), /Existing components and conversation data were kept/)
  assert.match(bare.run('remove'), /没有由本安装程序管理/)
  assert.deepEqual(bare.bundles(), base)
  assert.equal(bare.text(), initial.replace('[]', '# []') + preference)
  console.log('PASS saving a language preference preserves it through uninstall')
  console.log(
    'PASS English and Chinese macOS ZIP launchers from a Unicode path, cancel, install, re-install, upgrade and removal',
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
