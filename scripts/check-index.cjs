'use strict'
// Check against the actual parser shipped by Harness Desktop.
const { runInDesktop } = require('../setup/host.cjs')
runInDesktop()
const { createRequire } = require('node:module')
const { join, resolve } = require('node:path')
const { readFileSync } = require('node:fs')
const assert = require('node:assert/strict')
const app = resolve(process.env.DSH_APP || '/Applications/DeepSeek Harness.app')
const host = createRequire(join(app, 'Contents/Resources/app.asar/dsh/package.json'))
const { parseMarketIndex, marketInstallTarget } = host('@deepseek-ai/dsh-plugin-market-index')
const [path, sha, packageDir] = process.argv.slice(2)
const raw = JSON.parse(readFileSync(path))
const pkg = require('../package.json')
const expected = pkg.repository.url.replace(/^git\+/, '').replace(/\.git$/, '')
const httpIndex = expected.replace('github.com', 'raw.githubusercontent.com') + '/main/index.json'
for (const url of [httpIndex, 'git+' + expected + '.git']) {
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
// Exercise the installed Desktop search engine with an isolated, empty
// installation. Never register an index or enable a bundle in the daily profile.
// Only the opt-in live check downloads the published JSON.
async function verifyDiscovery() {
  const { default: PluginMarket } = host('@deepseek-ai/dsh-plugin-market')
  const lifetime = new AbortController()
  const live = process.env.DSH_CHECK_PUBLIC_INDEX === '1'
  const service = Object.create(PluginMarket.prototype, {
    lifetime: { value: lifetime },
    config: {
      value: {
        indexes: { get: () => [httpIndex] },
        maxBytes: 128 * 1024 * 1024,
        fetchTimeoutMs: 30000,
        cacheTtlMs: 60000,
      },
    },
    cache: { value: new Map() },
    pending: { value: new Map() },
    errors: { value: new Map() },
    ctx: {
      value: {
        pluginManager: {
          listBundles: async () => [],
          listVersionExemptions: () => ({ exemptions: [] }),
        },
      },
    },
  })
  if (!live) service.fetchIndex = async url => parseMarketIndex(raw, url)
  const query = { offset: 0, limit: 2, sort: { kind: 'relevance' }, category: 'session' }
  const terms = [
    '侧边会话',
    '侧聊',
    '分支会话',
    '交接',
    '跨会话',
    '回信',
    'side chat',
    'branch navigation',
    'handoff',
    'reply tracking',
  ]
  try {
    for (const text of terms) {
      const page = await service.search(httpIndex, { ...query, text })
      assert.equal(page.total, 1, 'Missing discovery result for ' + text)
      const [entry] = page.entries
      assert.equal(entry.name, pkg.name)
      assert.equal(entry.defaultVersion, pkg.version)
      assert.equal(entry.versions[0].install.spec, 'git+' + expected + '.git#' + sha)
    }
    assert.equal((await service.search(httpIndex, { ...query, category: 'theme' })).total, 0)
    assert.deepEqual(service.cache.get(httpIndex).document.index, parseMarketIndex(raw, httpIndex))
    console.log(
      'PASS Desktop Discover, ' +
        terms.length +
        ' queries, category and version (' +
        (live ? 'published' : 'offline') +
        ')',
    )
  } finally {
    lifetime.abort()
  }
}

Promise.all([verifyDetails(), verifyDiscovery()]).catch(error => {
  console.error(error)
  process.exitCode = 1
})
