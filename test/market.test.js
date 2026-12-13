import assert from 'node:assert/strict'
import test from 'node:test'
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync, copyFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { buildIndex, readRelease } from '../scripts/market-index.mjs'

const read = path => readFileSync(new URL('../' + path, import.meta.url))
const sample = {
  manifest: JSON.parse(read('package.json')),
  zh: JSON.parse(read('locale/zh.json')),
  en: JSON.parse(read('locale/en.json')),
  icon: read('icon.svg'),
  commit: 'a'.repeat(40),
  published: 1700000000,
}

test('market listing includes bilingual metadata, declared permissions and an immutable source', () => {
  const { manifest } = sample
  const index = buildIndex(sample)
  assert.equal(index.format, 1)
  const [p] = index.plugins
  assert.equal(p.title.zh, sample.zh.meta.title)
  assert.equal(p.description.en, sample.en.meta.description)
  assert.equal(p.versions[0].source.commit, sample.commit)
  assert.equal(p.versions[0].engines.dsh, manifest.engines.dsh)
  assert.ok(p.metadata.keywords.includes('dsh-plugin'))
  assert.ok(p.metadata.keywords.includes('deepseek-harness'))
  assert.equal(p.metadata.category, 'session')
  for (const lang of ['zh', 'en']) assert.ok(manifest.dsh.catalog.summary[lang].length <= 200)
  for (const cap of ['session-query', 'git', 'child-process'])
    assert.ok(manifest.dsh.catalog.capabilities.includes(cap))
  for (const commit of ['main', 'HEAD', '123', '../dir'])
    assert.throws(() => buildIndex({ ...sample, commit }), /commit SHA/)
  assert.throws(() => buildIndex({ ...sample, zh: { meta: {} } }), /Chinese/)
  assert.throws(
    () =>
      buildIndex({
        ...sample,
        manifest: { ...manifest, repository: { url: 'https://user:secret@example.test/path' } },
      }),
    /repository URL/,
  )
})

test('discovery covers English and Chinese session terms while keeping the release source unchanged', () => {
  const keywords = ['dsh-plugin', 'side chat', '侧聊']
  const input = { ...sample, manifest: { ...sample.manifest, keywords } }
  const [entry] = buildIndex(input).plugins
  const found = entry.metadata.keywords
  for (const term of [
    'dsh-plugin',
    '侧聊',
    '侧边会话',
    '分支会话',
    '交接',
    '跨会话',
    'side chat',
    'branch navigation',
    'reply tracking',
  ])
    assert.ok(found.includes(term), term)
  assert.deepEqual([...new Set(found)], found)
  assert.deepEqual(keywords, ['dsh-plugin', 'side chat', '侧聊'])
  assert.equal(entry.versions[0].source.commit, sample.commit)
})

test('Desktop details open the matching packaged guide for each language', () => {
  for (const [lang, guide, heading] of [
    ['zh', 'README.md', '## 语言'],
    ['en', 'README.en.md', '## Language'],
  ]) {
    assert.equal(sample[lang].meta.detail, guide)
    assert.ok(sample.manifest.files.includes(guide))
    assert.ok(read(guide).toString().includes(heading))
    assert.ok(
      read(guide)
        .toString()
        .includes('v' + sample.manifest.version),
    )
  }
})

test('index is generated from the exact committed files and a private preview requires an explicit flag', t => {
  const dir = mkdtempSync(join(tmpdir(), 'sidechat-index-test-'))
  t.after(() => rmSync(dir, { force: true, recursive: true }))
  const git = (...args) =>
    execFileSync(
      'git',
      [
        '-c',
        'core.hooksPath=/dev/null',
        '-c',
        'user.name=Test',
        '-c',
        'user.email=test@example.invalid',
        '-c',
        'commit.gpgsign=false',
        ...args,
      ],
      { cwd: dir, encoding: 'utf8' },
    ).trim()
  git('init', '-q')
  for (const path of [
    'README.md',
    'README.en.md',
    'icon.svg',
    'lib/index.js',
    'dist/client.js',
    'locale/zh.json',
    'locale/en.json',
    'lib/locales/zh.json',
    'lib/locales/en.json',
    'cordis.patch.yml',
  ]) {
    mkdirSync(dirname(join(dir, path)), { recursive: true })
    copyFileSync(new URL('../' + path, import.meta.url), join(dir, path))
  }
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ ...sample.manifest, private: true }))
  git('add', '.')
  git('commit', '-qm', 'test snapshot')
  const sha = git('rev-parse', 'HEAD')
  writeFileSync(join(dir, 'locale/en.json'), '{}')
  assert.throws(() => readRelease(dir, sha), /private package/)
  assert.equal(readRelease(dir, sha, { preview: true }).plugins[0].title.en, sample.en.meta.title)
  writeFileSync(
    join(dir, 'package.json'),
    JSON.stringify({ ...sample.manifest, private: false, scripts: { prepare: 'build' } }),
  )
  git('add', 'package.json')
  git('commit', '-qm', 'test lifecycle detection')
  assert.throws(() => readRelease(dir, git('rev-parse', 'HEAD')), /prepare/)
})
