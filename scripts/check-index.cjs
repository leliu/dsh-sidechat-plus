'use strict'
// Check against the actual parser shipped by Harness Desktop.
const { runInDesktop } = require('../setup/host.cjs')
runInDesktop()
const { createRequire } = require('node:module')
const { join, resolve } = require('node:path')
const { mkdtempSync, readFileSync, rmSync } = require('node:fs')
const { tmpdir } = require('node:os')
const { execFileSync } = require('node:child_process')
const assert = require('node:assert/strict')
const app = resolve(process.env.DSH_APP || '/Applications/DeepSeek Harness.app')
const host = createRequire(join(app, 'Contents/Resources/app.asar/dsh/package.json'))
const { parseMarketIndex, marketInstallTarget } = host('@deepseek-ai/dsh-plugin-market-index')
const [path, sha, packageDir] = process.argv.slice(2)
const raw = JSON.parse(readFileSync(path))
const pkg = require('../package.json')
const expected = pkg.repository.url.replace(/^git\+/, '').replace(/\.git$/, '')
const httpIndex = expected.replace('github.com', 'raw.githubusercontent.com') + '/main/index.json'
const sources = [httpIndex, 'git+' + expected + '.git']
for (const url of sources) {
  const index = parseMarketIndex(raw, url)
  assert.equal(index.plugins.length, 1)
  const [entry] = index.plugins
  assert.equal(entry.name, pkg.name)
  assert.equal(entry.author, pkg.author)
  assert.equal(entry.repository.url, expected)
  assert.equal(entry.versions[0].version, pkg.version)
  for (const language of ['en', 'zh']) {
    const { meta } = require('../locale/' + language + '.json')
    assert.equal(entry.title[language], meta.title)
    assert.equal(entry.description[language], meta.description)
  }
  assert.match(sha, /^[a-f0-9]{40}$/)
  assert.equal(marketInstallTarget(pkg.name, entry.versions[0]).spec, 'git+' + expected + '.git#' + sha)
}
console.log('PASS Harness Desktop format 1, HTTP and Git index URLs, en/zh metadata and pinned install spec')

// Exercise the host's own resolver. A translated card can otherwise open the
// default README in every language, even when both guides are packaged.
async function verifyDetails() {
  const { languageChain, readPackageDocument, localFiles } = host('@deepseek-ai/dsh-plugin-detail')
  const root = resolve(packageDir || join(__dirname, '..'))
  const files = localFiles(root, pkg.version)
  for (const [language, path] of [
    ['zh-CN', 'README.md'],
    ['zh-Hans', 'README.md'],
    ['en-US', 'README.en.md'],
    ['fr', 'README.en.md'],
  ]) {
    const doc = await readPackageDocument(
      files,
      '',
      languageChain(language),
      1024 * 1024,
      new AbortController().signal,
    )
    assert.equal(doc?.origin, 'locale')
    assert.equal(doc.path, path)
    assert.equal(doc.markdown, readFileSync(join(root, path), 'utf8'))
  }
  console.log('PASS Desktop plugin details use Chinese, English and English fallback guides')
}

// Build a disposable instance of Desktop's market service. Only its installed
// bundle inventory is simulated. The offline path supplies the local index to
// the same search engine without network access or a persistent profile.
async function verifyDiscovery() {
  const { Context } = host('@deepseek-ai/cordis')
  const { default: PluginMarket } = host('@deepseek-ai/dsh-plugin-market')
  const live = process.env.DSH_CHECK_PUBLIC_INDEX === '1'
  const ctx = new Context()
  const detailCacheDir = mkdtempSync(join(tmpdir(), 'sidechat-market-check-'))
  try {
    ctx.provide('pluginManager')
    ctx.set('pluginManager', {
      listBundles: async () => [],
      listVersionExemptions: () => ({ exemptions: [] }),
    })
    const config = PluginMarket.Config({ indexes: sources, detailCacheDir, fetchTimeoutMs: 30000 })
    const market = new PluginMarket(ctx, config)
    if (!live) market.fetchIndex = async url => parseMarketIndex(raw, url)
    const query = { offset: 0, limit: 2, sort: { kind: 'relevance' }, category: 'session' }
    const terms = [
      '会话增强',
      '侧边会话',
      '侧边对话',
      '侧聊',
      '分支会话',
      '会话分支',
      '交接',
      '跨会话',
      '引用',
      '回信',
      '消息',
      '工作树',
      'SideChat Plus',
      'side chat',
      'side conversation',
      'branch',
      'branch navigation',
      'handoff',
      'reply tracking',
      'fork',
      'git-worktree',
      'cross-session',
    ]
    for (const url of sources) {
      for (const text of terms) {
        const page = await market.search(url, { ...query, text })
        assert.equal(page.total, 1, 'Missing discovery result for ' + text + ' at ' + url)
        const [entry] = page.entries
        assert.equal(entry.name, pkg.name)
        assert.equal(entry.defaultVersion, pkg.version)
        assert.equal(entry.versions[0].install.spec, 'git+' + expected + '.git#' + sha)
      }
      assert.equal((await market.search(url, { ...query, category: 'theme' })).total, 0)
      assert.deepEqual(market.cache.get(url).document.index, parseMarketIndex(raw, url))
      if (live) {
        for (const [language, guide] of [
          ['zh-CN', 'README.md'],
          ['en-US', 'README.en.md'],
        ]) {
          const detail = await market.readEntryDetail(url, pkg.name, pkg.version, language)
          assert.equal(detail.status, 'found')
          assert.equal(detail.origin, 'locale')
          const pinned = execFileSync('git', ['show', sha + ':' + guide], {
            cwd: join(__dirname, '..'),
            encoding: 'utf8',
          })
          assert.equal(detail.markdown, pinned)
        }
      }
      console.log(
        'PASS Desktop Discover, ' +
          terms.length +
          ' queries, category and version, ' +
          (live ? 'published with bilingual details' : 'offline') +
          ' at ' +
          url,
      )
    }
  } finally {
    try {
      await ctx.fiber.dispose()
    } finally {
      rmSync(detailCacheDir, { recursive: true, force: true })
    }
  }
}

Promise.all([verifyDetails(), verifyDiscovery()]).catch(error => {
  console.error(error)
  process.exitCode = 1
})
