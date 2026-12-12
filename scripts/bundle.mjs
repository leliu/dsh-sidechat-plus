import { translate } from '../setup/i18n.cjs'
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import {
  copyFileSync,
  chmodSync,
  lstatSync,
  utimesSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { tmpdir } from 'node:os'
import { fileURLToPath } from 'node:url'
const root = fileURLToPath(new URL('..', import.meta.url))
const { name, version } = JSON.parse(readFileSync(join(root, 'package.json')))
const dest = resolve(process.argv[2] ?? join(root, 'release'))
const scratch = mkdtempSync(join(tmpdir(), 'sidechat-distribution-'))
const folder = 'SideChat-Plus-' + version + '-macOS'
const kit = join(scratch, folder)
const tgz = name + '-' + version + '.tgz'
const zip = folder + '.zip'
const shasum = file => createHash('sha256').update(readFileSync(file)).digest('hex')
try {
  await import('./build.mjs')
  mkdirSync(dest, { recursive: true })
  mkdirSync(kit)
  execFileSync(
    'npm',
    ['pack', '--silent', '--ignore-scripts', '--pack-destination', kit, '--cache', join(scratch, 'cache')],
    {
      cwd: root,
    },
  )
  writeFileSync(join(kit, 'package.json'), JSON.stringify({ name, version, private: true }) + '\n')
  // Copy only the files used by the launcher. Local logs, settings, and
  // editor leftovers from the setup folder must never enter a public ZIP.
  const checked = [tgz, 'package.json']
  const sources = [
    'README.md',
    'README.en.md',
    ...(existsSync(join(root, 'LICENSE')) ? ['LICENSE'] : []),
    'setup/plan.cjs',
    'setup/host.cjs',
    'setup/desktop.cjs',
    'setup/i18n.cjs',
    'setup/locales/en.json',
    'setup/locales/zh.json',
  ]
  for (const relative of sources) {
    const src = join(root, relative)
    const target = join(kit, relative)
    if (!lstatSync(src).isFile()) throw Error('Not a release file: ' + relative)
    mkdirSync(dirname(target), { recursive: true })
    copyFileSync(src, target)
    checked.push(relative)
  }
  mkdirSync(join(kit, 'English'))
  for (const [action, zh, en] of [
    ['check', '1-检查组件', '1-Check'],
    ['install', '2-安装', '2-Install'],
    ['upgrade', '3-更新', '3-Update'],
    ['remove', '4-撤销安装', '4-Uninstall'],
  ])
    for (const language of ['zh', 'en']) {
      const label = language === 'zh' ? zh : 'English/' + en
      // Quote all localized text as shell data, including apostrophes.
      const line = key => "'" + translate(language, 'launcher.' + key).replaceAll("'", "'\\''") + "'"
      const script = [
        '#!/bin/zsh',
        'set -eu',
        'cd -- "$' + (language === 'zh' ? '{0:A:h}"' : '{0:A:h:h}"'),
        'export DSH_PLUS_LANG=' + language,
        'app="$' + '{DSH_APP:-/Applications/DeepSeek Harness.app}"',
        'exe="$app/Contents/MacOS/DeepSeek Harness"',
        'if [[ ! -x "$exe" ]]; then print -r -- ' + line('missing') + '; exit 1; fi',
        '/usr/bin/shasum -a 256 -c SHA256SUMS',
        ...(action === 'check'
          ? []
          : [
              'print -r -- ' + line('quit'),
              'print -r -- ' + line(action),
              'print -rn -- ' + line('confirm') + ' " "',
              'read -r ok',
              '[[ "$ok" == [yY] ]] || exit 0',
            ]),
        'ELECTRON_RUN_AS_NODE=1 DSH_APP="$app" "$exe" "$PWD/setup/desktop.cjs" ' + action,
        '',
      ].join('\n')
      writeFileSync(join(kit, label + '.command'), script, { mode: 0o755 })
      checked.push(label + '.command')
    }
  writeFileSync(join(kit, 'SHA256SUMS'), checked.map(p => shasum(join(kit, p)) + '  ' + p + '\n').join(''))
  // Stable order, modes, timestamps and no host-specific ZIP attributes.
  // SHA256SUMS covers every entry apart from the checksum file itself.
  const files = [...checked, 'SHA256SUMS'].sort()
  const epoch = 315532800 // 1980-01-01 UTC, the first representable ZIP date
  for (const name of files) {
    const file = join(kit, name)
    chmodSync(file, name.endsWith('.command') ? 0o755 : 0o644)
    utimesSync(file, epoch, epoch)
  }
  execFileSync('zip', ['-Xq', zip, ...files.map(name => join(folder, name))], {
    cwd: scratch,
    env: { ...process.env, TZ: 'UTC' },
  })
  execFileSync('unzip', ['-tqq', zip], { cwd: scratch })
  copyFileSync(join(kit, tgz), join(dest, tgz))
  copyFileSync(join(scratch, zip), join(dest, zip))
  const hashes = [zip, tgz].map(p => shasum(join(dest, p)) + '  ' + p + '\n').join('')
  writeFileSync(join(dest, 'SHA256SUMS'), hashes)
  console.log(dest + '\n' + hashes)
} finally {
  rmSync(scratch, { recursive: true, force: true })
}
