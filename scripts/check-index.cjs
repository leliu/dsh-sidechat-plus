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
const [path, sha] = process.argv.slice(2)
const raw = JSON.parse(readFileSync(path))
const pkg = require('../package.json')
const expected = pkg.repository.url.replace(/^git\+/, '').replace(/\.git$/, '')
for (const url of [expected + '/index.json', 'git+' + expected + '.git']) {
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
  const root = resolve(process.argv[4] || join(__dirname, '..'))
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
verifyDetails().catch(error => {
  console.error(error)
  process.exitCode = 1
})
