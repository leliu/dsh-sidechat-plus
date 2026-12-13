// Build a DSH format-1 source from the *committed* release, including its
// manifest, of which the index itself must not be a part. No branch refs.
import { execFileSync } from 'node:child_process'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { writeFileSync } from 'node:fs'

// Desktop ranks title and description tokens, so a synonym or a compound
// phrase in the other language needs its own searchable term.
const searchTerms = [
  '侧聊',
  '侧边会话',
  '分支会话',
  '会话分支',
  '跨会话',
  '跨会话消息',
  '交接',
  '回执',
  '工作树',
  '转发',
  'side chat',
  'side conversation',
  'branch navigation',
  'fork',
  'cross-session',
  'message handoff',
  'reply tracking',
]

export function buildIndex({ manifest, zh, en, icon, commit, published }) {
  const { author, name, repository, version, engines, keywords } = manifest
  if (!/^[a-f0-9]{40}$/.test(commit)) throw Error('Supply the full release commit SHA.')
  if (!Number.isSafeInteger(published) || published <= 0) throw Error('Expected a Unix timestamp in seconds.')
  const url = repository.url.replace(/^git\+/, '').replace(/\.git$/, '')
  if (!/^https:\/\/github\.com\/[\w-]+\/[\w.-]+$/.test(url))
    throw Error('Expected a public GitHub repository URL.')
  const localized = field => {
    if (!zh.meta?.[field]?.trim() || !en.meta?.[field]?.trim())
      throw Error('Missing Chinese or English ' + field)
    return { en: en.meta[field], zh: zh.meta[field] }
  }
  if (icon.length > 32 * 1024 || !icon.length) throw Error('Invalid inline icon size.')
  return {
    format: 1,
    title: { en: 'SideChat Plus', zh: 'SideChat Plus · 会话增强' },
    description: localized('description'),
    metadata: { categories: { session: { title: { en: 'Sessions', zh: '会话' } } } },
    plugins: [
      {
        name,
        author,
        title: localized('title'),
        description: localized('description'),
        icon: 'data:image/svg+xml;base64,' + icon.toString('base64'),
        repository: { url },
        homepage: url,
        metadata: { category: 'session', keywords: [...new Set([...(keywords ?? []), ...searchTerms])] },
        versions: [
          {
            version,
            publishTimestamp: published,
            engines: { dsh: engines.dsh },
            source: { type: 'git', url, commit },
          },
        ],
      },
    ],
  }
}

export function readRelease(directory, commit, { preview = false } = {}) {
  if (!/^[a-f0-9]{40}$/.test(commit)) throw Error('Supply the full release commit SHA.')
  const git = (...args) => execFileSync('git', args, { cwd: directory })
  const file = path => git('show', commit + ':' + path.replace(/^\.\//, ''))
  const json = path => JSON.parse(file(path))
  const manifest = json('package.json')
  if (manifest.name !== 'dsh-sidechat-plus' || !manifest.dsh?.bundle?.patch)
    throw Error('Expected a SideChat Plus bundle.')
  if (manifest.private && !preview) throw Error('A private package can only be previewed.')
  for (const hook of ['preinstall', 'install', 'postinstall', 'prepare', 'prepack']) {
    if (Object.hasOwn(manifest.scripts ?? {}, hook))
      throw Error('Release needs a build-free install. Remove ' + hook)
  }
  const paths = [
    manifest.dsh.bundle.patch,
    manifest.main,
    manifest.exports['./client'],
    'README.md',
    'README.en.md',
    'lib/locales/zh.json',
    'lib/locales/en.json',
  ]
  for (const path of paths) if (!file(path).length) throw Error('Empty release file ' + path)
  return buildIndex({
    manifest,
    commit,
    published: Number(git('show', '-s', '--format=%ct', commit).toString().trim()),
    icon: file('icon.svg'),
    zh: json('locale/zh.json'),
    en: json('locale/en.json'),
  })
}

if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  const [commit, output, ...flags] = process.argv.slice(2)
  if (!output || flags.some(flag => flag !== '--preview'))
    throw Error('Usage: node scripts/market-index.mjs COMMIT FILE [--preview]')
  const index = readRelease(process.cwd(), commit, { preview: flags.includes('--preview') })
  writeFileSync(output, JSON.stringify(index, null, 2) + '\n', { flag: 'wx' })
}
