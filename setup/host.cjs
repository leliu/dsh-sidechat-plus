'use strict'
const { t } = require('./i18n.cjs')
const { createRequire } = require('node:module')
const { spawnSync } = require('node:child_process')
const { join, resolve } = require('node:path')
const { homedir } = require('node:os')
const { existsSync, readFileSync } = require('node:fs')
const { plan } = require('./plan.cjs')
const app = resolve(process.env.DSH_APP || '/Applications/DeepSeek Harness.app')
const resources = join(app, 'Contents/Resources')
const electron = join(app, 'Contents/MacOS/DeepSeek Harness')
const root = join(resources, 'app.asar/dsh')
const runtime = join(resources, 'runtime/primary-runtime')
const home = resolve(process.env.DSH_HOME || join(homedir(), '.dsh'))
const dir = join(home, 'profiles/desktop')
const patchPath = join(dir, 'cordis.patch.yml')
const installAnchor = join(root, 'node_modules/@deepseek-ai/dsh/package.json')
const optional = path => (existsSync(path) ? readFileSync(path, 'utf8') : undefined)

function runInDesktop() {
  if (process.versions.electron) return
  const child = spawnSync(electron, [...process.argv.slice(1)], {
    stdio: 'inherit',
    env: { ...process.env, DSH_PRIMARY_RUNTIME: runtime, ELECTRON_RUN_AS_NODE: '1' },
  })
  if (child.error) throw child.error
  process.exit(child.status ?? 1)
}
function hostAdapter() {
  const host = createRequire(join(root, 'package.json'))
  const boot = host('@deepseek-ai/dsh-app-boot')
  const version = boot.getDshRuntimeVersion()
  const { runPluginCommand } = host('@deepseek-ai/dsh-plugin-manager/operations')
  const read = () => boot.readProfileManifest('dsh', dir)
  const describe = () => {
    if (!existsSync(join(dir, 'package.json'))) throw Error(t('host.profile'))
    const manifest = read()
    // loadProfileDirectory can retire old bundles on disk. Read the individual
    // bundle layers instead, so even an old profile stays byte-identical on check.
    const layers = (manifest.dsh?.profile?.bundles ?? []).flatMap(name => {
      const pkg = boot.resolveBundleDir('dsh', name, installAnchor, dir)
      const info = boot.readProfileManifest('dsh', pkg)
      if (!info.dsh?.bundle) throw Error(t('host.bundle', { name }))
      return boot.bundlePatchPaths(pkg, info.dsh.bundle).flatMap(p => boot.loadOverlayPatches('dsh', p))
    })
    const local = boot.loadOptionalPatches('dsh', patchPath) ?? []
    const shared = boot.loadOptionalPatches('dsh', join(home, 'cordis.patch.yml')) ?? []
    const inspect = (extra = []) =>
      plan(boot.composeEntries([structuredClone([...layers, ...local, ...extra, ...shared])]))
    const result = inspect()
    const verify = inspect(result.patches)
    if (verify.patches.length) throw Error(t('host.override'))
    return result
  }
  async function operation(args, expected) {
    const result = await runPluginCommand(
      { profile: 'desktop', home, dir, installAnchor, cwd: dir },
      [...args, '--config.ignore-scripts=true'],
      {
        execution: 'service',
        outputBytes: 1024 * 48,
        idleTimeoutMs: 120000,
        expected,
        command: join(runtime, 'dependencies/node/bin/node'),
        args: [join(runtime, 'dependencies/pnpm/bin/pnpm.cjs')],
        env: {
          PATH: process.env.PATH,
          HOME: homedir(),
          CI: 'true',
          ...(process.env.DSH_SETUP_OFFLINE === '1' ? { npm_config_offline: 'true' } : {}),
        },
      },
    )
    if (result.exitCode !== 0) throw Error(t('host.manager', { path: result.logPath }))
  }
  return { dir, home, version, read, describe, operation, patchPath }
}
module.exports = { runInDesktop, hostAdapter, optional }
