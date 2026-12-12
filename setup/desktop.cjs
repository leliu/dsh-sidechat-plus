'use strict'
const { t } = require('./i18n.cjs')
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
  if (optional(path) !== expected) throw Error(t('config.changed', { name: basename(path) }))
  const temp = path + '.' + randomUUID() + '.tmp'
  writeFileSync(temp, value, { flag: 'wx', mode: 0o600 })
  if (optional(path) !== expected) {
    unlinkSync(temp)
    throw Error(t('config.race'))
  }
  renameSync(temp, path)
}
function stash(dir, path) {
  const data = readFileSync(path)
  const target = join(dir, createHash('sha256').update(data).digest('hex') + '.tgz')
  if (!existsSync(target)) writeFileSync(target, data, { mode: 0o600, flag: 'wx' })
  else if (!readFileSync(target).equals(data)) throw Error(t('config.hash'))
  return target
}
function report(adapter, plan) {
  console.log('Harness Desktop ' + adapter.version + ' · ' + adapter.dir)
  console.log(t('report.enabled'), plan.ready.join('  ') || t('report.none'))
  console.log(t('report.install'), plan.install.join('  ') || t('report.none'))
  console.log(t('report.patches'), plan.patches.length)
}
async function main() {
  if (!['check', 'install', 'upgrade', 'remove'].includes(mode)) throw Error(t('mode.invalid'))
  const h = hostAdapter()
  const base = join(h.home, 'sidechat-plus', 'desktop')
  const journal = join(base, 'managed.json')
  const archive = resolve(process.env.DSH_PLUS_TGZ || join(__dirname, '..', PLUS + '-' + version + '.tgz'))
  const first = h.describe()
  report(h, first)
  if (mode === 'check') return
  if (h.version !== '0.3.0-rc.1') throw Error(t('mode.version'))
  const before = optional(h.patchPath)
  const original = optional(journal)
  const record = original ? JSON.parse(original) : { added: {}, block: '' }
  if (mode === 'remove' && !original) {
    console.log(t('mode.none'))
    return
  }
  const manifest = h.read()
  for (const name of Object.keys(record.added)) {
    if (![SIDE, PLUS].includes(name) || manifest.dependencies?.[name] !== record.added[name])
      throw Error(t('mode.changed', { name }))
  }
  if (mode === 'install' && !first.install.length && !first.patches.length) {
    console.log(t('mode.ready'))
    return
  }
  if (mode === 'upgrade' && !record.added[PLUS]) throw Error(t('mode.foreign'))
  const packages = mode === 'upgrade' ? [PLUS] : mode === 'install' ? first.install : []
  if (mode === 'install' && packages.some(name => manifest.dependencies?.[name]))
    throw Error(t('mode.disabled'))
  if (packages.includes(PLUS) && !existsSync(archive))
    throw Error(t('mode.build', { name: basename(archive) }))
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
  console.log(t('mode.backup'), backup)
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
    console.log(t('mode.removed'))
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
      throw Error(t('mode.inactive', { name }))
    record.added[name] = installed.dependencies[name]
    save()
  }
  if (mode === 'install') {
    const merged = h.describe()
    if (merged.install.length) throw Error(t('mode.missing'))
    const change = append(before ?? '', merged.patches)
    if (change.block) {
      safeWrite(h.patchPath, before, change.text)
      Object.assign(record, { block: change.block, empty: change.empty })
      save()
    }
  }
  const final = h.describe()
  if (final.patches.length || final.install.length) throw Error(t('mode.check'))
  console.log(t('mode.done'))
}
main().catch(e => {
  console.error(e.message)
  process.exitCode = 1
})
