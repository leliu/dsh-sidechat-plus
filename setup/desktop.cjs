'use strict'
const { runInDesktop, hostAdapter, optional } = require('./host.cjs')
runInDesktop()
const { PLUS, SIDE, append, undo } = require('./plan.cjs')
const { version } = require('../package.json')
const { join, resolve, basename } = require('node:path')
const {
  readFileSync,
  existsSync,
  writeFileSync,
  mkdirSync,
  renameSync,
  unlinkSync,
  copyFileSync,
  chmodSync,
} = require('node:fs')
const { randomUUID, createHash } = require('node:crypto')
const mode = process.argv[2] ?? 'check'

function safeWrite(path, expected, value) {
  if (optional(path) !== expected) throw Error('配置已变化，未覆盖 ' + basename(path))
  const temp = path + '.' + randomUUID() + '.tmp'
  writeFileSync(temp, value, { flag: 'wx', mode: 0o600 })
  if (optional(path) !== expected) {
    unlinkSync(temp)
    throw Error('检测到并发编辑，请重试。')
  }
  renameSync(temp, path)
}
function stash(dir, path) {
  const data = readFileSync(path)
  const target = join(dir, createHash('sha256').update(data).digest('hex') + '.tgz')
  if (!existsSync(target)) writeFileSync(target, data, { mode: 0o600, flag: 'wx' })
  else if (!readFileSync(target).equals(data)) throw Error('文件校验失败')
  return target
}
function report(adapter, plan) {
  console.log('Harness Desktop ' + adapter.version + ' · ' + adapter.dir)
  console.log('已启用', plan.ready.join('  ') || '无')
  console.log('待安装', plan.install.join('  ') || '无')
  console.log('需要调整的官方配置项', plan.patches.length)
}
async function main() {
  if (!['check', 'install', 'upgrade', 'remove'].includes(mode))
    throw Error('可选操作为 check、install、upgrade、remove。')
  const h = hostAdapter()
  const base = join(h.home, 'sidechat-plus', 'desktop')
  const journal = join(base, 'managed.json')
  const archive = resolve(process.env.DSH_PLUS_TGZ || join(__dirname, '..', PLUS + '-' + version + '.tgz'))
  const first = h.describe()
  report(h, first)
  if (mode === 'check') return
  if (h.version !== '0.3.0-rc.1') throw Error('自动安装仅对 0.3.0-rc.1 做过验证，请按手动方式安装。')
  const before = optional(h.patchPath)
  const original = optional(journal)
  const record = original ? JSON.parse(original) : { added: {}, block: '' }
  if (mode === 'remove' && !original) {
    console.log('没有由本安装程序管理的变更。')
    return
  }
  const manifest = h.read()
  for (const name of Object.keys(record.added)) {
    if (![SIDE, PLUS].includes(name) || manifest.dependencies?.[name] !== record.added[name])
      throw Error('受管理的安装来源已改变，保留现状。请检查 ' + name)
  }
  if (mode === 'install' && !first.install.length && !first.patches.length) {
    console.log('组件已经齐全，没有重复安装。')
    return
  }
  if (mode === 'upgrade' && !record.added[PLUS])
    throw Error('升级仅适用于本程序管理的增强包，未替换其他来源。')
  const packages = mode === 'upgrade' ? [PLUS] : mode === 'install' ? first.install : []
  if (mode === 'install' && packages.some(name => manifest.dependencies?.[name]))
    throw Error('已有同名依赖但未启用，请在官方管理器检查。')
  if (packages.includes(PLUS) && !existsSync(archive)) throw Error('请先构建安装包 ' + basename(archive))
  const undone = mode === 'remove' ? undo(before ?? '', record) : undefined
  if (mode === 'install') append(before ?? '', first.patches)
  const backup = join(base, 'backups', Date.now() + '-' + randomUUID().slice(0, 8))
  mkdirSync(backup, { recursive: true, mode: 0o700 })
  for (const name of ['package.json', 'cordis.patch.yml', 'pnpm-lock.yaml', 'pnpm-workspace.yaml']) {
    const file = join(h.dir, name)
    if (existsSync(file)) {
      copyFileSync(file, join(backup, name))
      chmodSync(join(backup, name), 0o600)
    }
  }
  console.log('本次配置备份', backup)
  let saved = original
  const save = () => {
    const next = JSON.stringify(record, null, 2) + '\n'
    safeWrite(journal, saved, next)
    saved = next
  }
  if (mode === 'remove') {
    if (undone !== (before ?? '')) safeWrite(h.patchPath, before, undone)
    record.block = ''
    save()
    for (const name of [PLUS, SIDE])
      if (record.added[name]) {
        await h.operation(['remove', name])
        delete record.added[name]
        save()
      }
    renameSync(journal, join(backup, 'removed.json'))
    console.log('已移除本程序添加的配置与组件，既有组件和会话数据保留。')
    return
  }
  const store = join(base, 'packages')
  mkdirSync(store, { recursive: true, mode: 0o700 })
  for (const name of packages) {
    const expected = { name, version: name === PLUS ? version : h.version }
    const spec =
      name === PLUS
        ? stash(store, archive)
        : process.env.DSH_SIDECHAT_TGZ
          ? stash(store, resolve(process.env.DSH_SIDECHAT_TGZ))
          : SIDE + '@' + h.version
    await h.operation(['add', '--save-exact', spec], expected)
    const installed = h.read()
    if (!installed.dependencies?.[name] || !installed.dsh.profile.bundles.includes(name))
      throw Error('组件未启用 ' + name)
    record.added[name] = installed.dependencies[name]
    save()
  }
  if (mode === 'install') {
    const merged = h.describe()
    if (merged.install.length) throw Error('安装后仍有组件缺失。')
    const change = append(before ?? '', merged.patches)
    if (change.block) {
      safeWrite(h.patchPath, before, change.text)
      Object.assign(record, { block: change.block, empty: change.empty })
      save()
    }
  }
  const final = h.describe()
  if (final.patches.length || final.install.length) throw Error('仍有组件未启用，请执行 check 检查。')
  console.log('检查完成。下次启动 Desktop 时生效。')
}
main().catch(e => {
  console.error(e.message)
  process.exitCode = 1
})
