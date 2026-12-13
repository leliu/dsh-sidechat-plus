// Local preparation only. This command never calls a network or publishes.
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { readRelease } from '../../scripts/market-index.mjs'

const [dir, sha, date, output, ...flags] = process.argv.slice(2)
if (
  !output ||
  !/^\d{4}-\d\d-\d\d$/.test(date) ||
  new Date(date).toISOString().slice(0, 10) !== date ||
  flags.some(f => f !== '--preview')
)
  throw Error(
    'Usage: node docs/markets/drafts.mjs RELEASE_DIRECTORY SHA YYYY-MM-DD NEW_DIRECTORY [--preview]',
  )
const preview = flags.includes('--preview')
const [plugin] = readRelease(dir, sha, { preview }).plugins
const read = path => execFileSync('git', ['show', sha + ':' + path], { cwd: dir, encoding: 'utf8' })
const manifest = JSON.parse(read('package.json'))
const { author, name, title, homepage: url } = plugin
const {
  version,
  engines,
  dsh: {
    catalog: { summary },
  },
} = manifest
const { en, zh } = summary
const repo = url.slice('https://github.com/'.length)
const root = resolve(output)
const verifiedAgainst = '0.3.0-rc.1'
if (
  !read('README.en.md').includes('DeepSeek Harness Desktop ' + verifiedAgainst) ||
  !en.endsWith('.') ||
  !zh.endsWith('。') ||
  !manifest.keywords.includes('dsh-plugin')
)
  throw Error('Verify compatibility, descriptions and discovery keywords.')
const license = manifest.license || 'NOASSERTION'
const hasLicense =
  execFileSync('git', ['ls-tree', '--name-only', sha, '--', 'LICENSE'], {
    cwd: dir,
    encoding: 'utf8',
  }).trim() === 'LICENSE'
const source = url + '/blob/' + sha + '/'
const file = name + '-' + version + '.tgz'
const release = url + '/releases/download/v' + version + '/' + file
const cli =
  '"/Applications/DeepSeek Harness.app/Contents/Resources/runtime/cli/bin/dsh" plugin --profile desktop add ./' +
  file
const product = 'SideChat Plus'
const id = 'github:' + repo + '#' + sha
const remoteInstall = cli.replace('./' + file, release)
// A directory can pass this command straight to a visitor's terminal.
// A local archive is only present during a preview or after an explicit download.
const catalogInstall = preview ? cli : remoteInstall
const declaredVersion = 'dshTarget ' + verifiedAgainst
const readme = read('README.md')
const evidence = [
  '[Manifest](' + source + 'package.json)',
  '[Patch](' + source + 'cordis.patch.yml)',
  '[Host](' + source + 'lib/index.js)',
  '[Client](' + source + 'dist/client.js)',
  '[中文](' + source + 'README.md)',
  '[English](' + source + 'README.en.md)',
].join(' · ')
const details =
  'Tested on macOS with DeepSeek Harness Desktop ' +
  verifiedAgainst +
  '. The standalone bundle reuses official SideChat, session query and session control. The macOS installer can add missing providers. Check /sideplus after installation.'
const permissions =
  'The owner UI can read conversation history, quote messages, attach UTF-8 files and send messages using the official session tool. The recipient’s configured model may process sent text. No separate API key, relay or browser login is required. Branching may call local Git and write a worktree. The optional macOS installer modifies the Desktop profile and may download official packages.'
const risk =
  '读取会话记录，可引用文本文件并通过官方工具投递消息。正文可能由目标会话的模型服务处理。无需另填 API Key，无需浏览器登录。创建工作树会执行本机 Git 并写入文件。可选安装程序会修改 Desktop 配置，并可能联网下载官方组件。'
const write = (file, body) => {
  mkdirSync(dirname(join(root, file)), { recursive: true })
  writeFileSync(join(root, file), body.trimEnd() + '\n', { flag: 'wx' })
}
const json = (file, data) => write(file, JSON.stringify(data, null, 2))
const form = (key, repo, title, items) => {
  write(key + '/title.txt', title)
  write(key + '/issue.md', items.map(([name, value]) => '### ' + name + '\n\n' + value).join('\n\n'))
  write(key + '/target.txt', 'https://github.com/' + repo + '/issues')
}
const csv = cells => cells.map(value => '"' + value.replaceAll('"', '""') + '"').join(',')
mkdirSync(root)
write(
  'READ-ME-FIRST.md',
  [
    '# ' + (preview ? '本地预演 · Local preview only' : '待核对的投稿草稿 · Submission drafts'),
    '没有提交、发布或发送任何内容。No submission was sent.',
    preview
      ? '此处的仓库和提交编号仅用于校验格式。Do not publish these files or use these links as install sources.'
      : '按核验日重新检查引用、发布包、仓库年龄与主题，核准许可、勾选项和收录声明后再提交。',
    'Bundle ' + name + ' ' + version + ' · ' + date + ' · ' + license,
    'GitHub ' + repo + ' @ ' + sha,
    '请确认公开仓库和下载链接可用。先核对 README 中的完整安装命令和实际测试版本，再提交 AllDSH。',
    readme.includes(remoteInstall) && readme.includes(declaredVersion)
      ? 'AllDSH README fields present. Test the published asset first.'
      : 'AllDSH README fields pending. See alldsh/README.fields.md.',
    'DSH Go 需要已发布的 npm 精确版本和开源许可。DSH Plugin 需要 README 收录授权。其他验证条件见仓库的投稿说明。',
  ].join('\n\n'),
)

// DSH Market searches the card's two descriptions. It does not read the
// discovery keywords from our separate format-1 index.
const marketCard = {
  en: 'Quote side chat messages in the main conversation, track cross-session replies and use branch navigation to return to the source.',
  zh: '从侧边会话引用消息，把侧聊结论发给分支会话，追溯会话分支来源并跟踪跨会话交接和回信。',
}
write(
  'dsh-market/data/plugins/' + repo.replace('/', '__') + '.yml',
  [
    'url: ' + url,
    'name: ' + repo,
    'category: session',
    'description:',
    '  en: ' + JSON.stringify(marketCard.en),
    '  zh: ' + JSON.stringify(marketCard.zh),
    'tarball: ' + release,
  ].join('\n'),
)
json('losebird/registry/curated/' + name + '.json', {
  id: name,
  name: product,
  type: 'bundle',
  repo,
  spec: release,
  description: zh,
  longDescription: en + '\n\n' + details + '\n\n' + risk,
  tags: ['sidechat', 'handoff', 'git-worktree'],
  category: 'session',
  license,
  author: { name: author, url: 'https://github.com/' + author },
})
json('dshworks/entry.json', {
  name: product,
  repo,
  description: en,
  category: 'bundle',
  tags: ['ui', 'agents'],
  official: false,
  added: date,
  lastVerified: date,
  verifiedAgainst,
  status: 'verified',
  evidence: 'package.json#dsh.bundle',
  install: catalogInstall,
})
json('dsh-go/plugins/' + name + '.json', {
  name,
  version,
  title,
  summary,
  category: 'memory',
  tags: ['context', 'desktop'],
  keywords: ['会话', '侧聊', '分支', 'sidechat', 'branch', 'handoff'],
  homepage: url,
})
write('beancookie/README.row.md', '- [' + repo + '](' + url + ') — ' + zh)
write('beancookie/README.en.row.md', '- [' + repo + '](' + url + ') - ' + en)
write(
  'cccakeee/verified-plugins.row.csv',
  csv([
    repo,
    url,
    'installable_dsh_plugin',
    'session_chat',
    catalogInstall,
    license === 'NOASSERTION' ? 'Not found' : license,
    date,
    'verified',
    'high',
    'package.json and cordis.patch.yml at ' + sha,
    date,
    zh,
    risk,
  ]),
)
write(
  'cccakeee/README.row.md',
  '| [' +
    repo +
    '](' +
    url +
    ') | ' +
    zh +
    ' | `' +
    catalogInstall +
    '` | ' +
    (license === 'NOASSERTION' ? 'Not found' : license) +
    ' · ' +
    risk +
    ' |',
)
if (en.length >= 160) throw Error('AllDSH needs a tagline under 160 characters.')
write('alldsh/README.fields.md', [declaredVersion, '```sh', remoteInstall, '```'].join('\n'))
form('alldsh', 'alldsh/submissions', '[Submission]: ' + repo, [
  ['Repository URL', url],
  ['One-sentence description', en],
  ['Install command', remoteInstall],
  [
    'Anything a reviewer should know',
    [
      declaredVersion + '. ' + details,
      'Category: Sessions & Messages. No installation lifecycle scripts.',
      permissions,
      evidence,
    ].join('\n\n'),
  ],
  [
    'Before submitting',
    [
      '- [ ] The repository is public with visible commit history',
      '- [ ] The `dsh-plugin` topic is set on the repository',
      '- [ ] A LICENSE file exists at the repository root',
      '- [ ] The README contains the exact install command above',
    ].join('\n'),
  ],
])
form('dshopen', 'polang233/dsh-plugin-index', '[plugin-add] ' + product, [
  ['插件地址 / Plugin link', url],
  ['简短说明 / Summary', zh + '\n\n' + en],
  [
    '补充信息 / Additional details',
    [name + ' ' + version + ' (root bundle)', id, evidence, details, permissions].join('\n\n'),
  ],
])
form('dshplugin-net', 'coolbat/awesome-dsh-plugins', '[Plugin]: ' + product, [
  ['Repository', repo],
  ['Full commit SHA', sha],
  ['Manifest path', 'package.json'],
  ['Referenced patch path', 'cordis.patch.yml'],
  ['Package or Git-source identity', id],
  [
    'License, lifecycle, compatibility, and capability evidence',
    [
      evidence,
      'Repository license ' +
        (hasLicense ? '[LICENSE](' + source + 'LICENSE)' : 'not found') +
        '. Package license ' +
        license +
        '.',
      'No preinstall, install, postinstall, prepare or prepack scripts. Client assets are prebuilt.',
      'engines.dsh `' + engines.dsh + '`. ' + details,
      permissions,
    ].join('\n\n'),
  ],
  ['Review boundary', '- [ ] I understand that inclusion is not a security or compatibility endorsement.'],
])
form('dshplugin-org', 'dshplugin/dsh-plugin-hub', '[Plugin submission] ' + product, [
  ['Repository', url],
  ['One-line value', en],
  ['Category', 'Sessions & Messages (session)'],
  [
    'Install command',
    'After downloading [' +
      file +
      '](' +
      release +
      '), quit Desktop and run this from its directory.\n\n```sh\n' +
      cli +
      '\n```\n\n' +
      details,
  ],
  ['npm package', 'none'],
  ['License', license],
  [
    'Self-check',
    [
      '- [ ] The repository has the dsh-plugin topic.',
      '- [ ] The install command succeeds locally and the DSH version requirement is met.',
      '- [ ] repository in package.json matches this owner/repo.',
    ].join('\n'),
  ],
])
write(
  'web/description.md',
  [product, url, zh, en, release, details, risk, permissions, evidence].join('\n\n'),
)
console.log('Local drafts only', root)
