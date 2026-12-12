import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { join, resolve } from 'node:path'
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
  mkdirSync(dest, { recursive: true })
  mkdirSync(kit)
  execFileSync('npm', ['pack', '--silent', '--pack-destination', kit, '--cache', join(scratch, 'cache')], {
    cwd: root,
  })
  cpSync(join(root, 'setup'), join(kit, 'setup'), { recursive: true })
  writeFileSync(join(kit, 'package.json'), JSON.stringify({ name, version, private: true }) + '\n')
  for (const p of ['README.md', 'docs'])
    if (existsSync(join(root, p))) cpSync(join(root, p), join(kit, p), { recursive: true })
  for (const [action, label] of [
    ['check', '1-检查组件'],
    ['install', '2-安装'],
    ['upgrade', '3-更新'],
    ['remove', '4-撤销安装'],
  ]) {
    const script = [
      '#!/bin/zsh',
      'set -eu',
      'cd -- "$' + '{0:A:h}"',
      'app="$' + '{DSH_APP:-/Applications/DeepSeek Harness.app}"',
      'exe="$app/Contents/MacOS/DeepSeek Harness"',
      'if [[ ! -x "$exe" ]]; then echo "未找到 DeepSeek Harness Desktop"; exit 1; fi',
      '/usr/bin/shasum -a 256 -c SHA256SUMS',
      ...(action === 'check'
        ? []
        : [
            'echo "请先正常退出 DeepSeek Harness Desktop。"',
            action === 'install'
              ? 'echo "将补齐官方组件并启用会话查询和投递。模型可以在用户要求下给其他项目的会话发消息。"'
              : action === 'upgrade'
                ? 'echo "更新由此安装包管理的增强插件。"'
                : 'echo "撤销本安装程序添加的组件和设置，保留原有插件及聊天记录。"',
            'read -r "ok?确认继续请键入 y 并回车，其他输入退出  "',
            '[[ "$ok" == [yY] ]] || exit 0',
          ]),
      'ELECTRON_RUN_AS_NODE=1 DSH_APP="$app" "$exe" "$PWD/setup/desktop.cjs" ' + action,
      '',
    ].join('\n')
    writeFileSync(join(kit, label + '.command'), script, { mode: 0o755 })
  }
  writeFileSync(
    join(kit, 'SHA256SUMS'),
    [tgz, 'package.json', 'setup/plan.cjs', 'setup/host.cjs', 'setup/desktop.cjs']
      .map(p => shasum(join(kit, p)) + '  ' + p + '\n')
      .join(''),
  )
  execFileSync('zip', ['-Xqr', zip, folder], { cwd: scratch })
  execFileSync('unzip', ['-tqq', zip], { cwd: scratch })
  copyFileSync(join(kit, tgz), join(dest, tgz))
  copyFileSync(join(scratch, zip), join(dest, zip))
  const hashes = [zip, tgz].map(p => shasum(join(dest, p)) + '  ' + p + '\n').join('')
  writeFileSync(join(dest, 'SHA256SUMS'), hashes)
  console.log(dest + '\n' + hashes)
} finally {
  rmSync(scratch, { recursive: true, force: true })
}
