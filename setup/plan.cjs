'use strict'
const { t } = require('./i18n.cjs')
const SIDE = '@deepseek-ai/dsh-client-ui-sidechat'
const PLUS = 'dsh-sidechat-plus'
const CONTROL = '@deepseek-ai/dsh-tool-session-control'
const QUERY = '@deepseek-ai/dsh-tool-session-query'
const INDEX = '@deepseek-ai/dsh-session-query-sqlite'
const begin = '# BEGIN dsh-sidechat-plus managed components v1'
const end = '# END dsh-sidechat-plus managed components v1'

function flatten(rows, group = [], disabled = false) {
  return rows.flatMap(row => {
    const blocked = disabled || !!row.disabled
    return row.group && Array.isArray(row.config)
      ? flatten(row.config, [...group, row], blocked)
      : [{ ...row, group, blocked }]
  })
}

// Work with the result of the official patch composer, including alternative
// component IDs and query providers scoped to their own group.
function plan(entries) {
  const rows = flatten(entries)
  const patches = [],
    install = [],
    ready = []
  function one(name) {
    const matches = rows.filter(row => row.name === name)
    const active = matches.filter(row => !row.blocked)
    if (active.length > 1) throw Error(t('plan.multiple', { name }))
    if (active.length) {
      ready.push(name)
      return active[0]
    }
    if (!matches.length) return
    if (matches.length > 1 || matches[0].group.some(g => g.disabled) || !matches[0].id)
      throw Error(t('plan.group', { name }))
    patches.push({ id: matches[0].id, disabled: false })
    return matches[0]
  }
  if (!one(SIDE)) install.push(SIDE)
  if (!one(PLUS)) install.push(PLUS)
  if (!one(CONTROL)) throw Error(t('plan.delivery'))
  const query = one(QUERY)
  const domain = row => row.group.findLast(g => g.isolate?.sessionQuery)
  const indices = rows.filter(row => row.name === INDEX && domain(row) === (query && domain(query)))
  if (indices.length !== 1 || indices[0].blocked || !indices[0].id) throw Error(t('plan.index'))
  const index = indices[0]
  // Cordis replaces the whole config object. Keep any existing path and
  // index settings or the required path disappears and the host cannot boot.
  if (!index.config?.path || !index.config?.openAt || index.config.openAt === 'never') {
    const config = { ...index.config, path: index.config?.path || ':memory:' }
    if (!config.openAt || config.openAt === 'never') config.openAt = 'first-search'
    patches.push({ id: index.id, config })
  }
  if (!query) {
    if (rows.some(row => row.id === 'tool-session-query')) throw Error(t('plan.conflict'))
    patches.push({ insert: [{ id: 'tool-session-query', name: QUERY }] })
  }
  return { ready, install, patches }
}

function append(text, patches) {
  if (!patches.length) return { text, block: '' }
  if (text.includes(begin)) throw Error(t('plan.previous'))
  // Never round-trip unrelated YAML, credentials, JavaScript tags or comments.
  const first = text.split(/\r?\n/).find(s => s.trim() && !s.trimStart().startsWith('#'))
  const empty = first && /^\s*\[\s*\]\s*(?:#.*)?$/.test(first)
  if (first && !empty && !first.startsWith('-')) throw Error(t('plan.yaml'))
  if (/^(\.\.\.|---)\s*$/m.test(text)) throw Error(t('plan.multi'))
  const block =
    '\n' + begin + '\n' + patches.map(p => '- ' + JSON.stringify(p)).join('\n') + '\n' + end + '\n'
  const base = empty ? text.replace(first, '# ' + first) : text
  return { text: base + block, block, empty: empty ? first : undefined }
}
// Saving a Harness setting can reflow the JSON patches into several lines
// and append a new YAML row immediately before our end comment. Match only
// our original rows. Never parse and reserialize the user's YAML.
function stripManaged(text, block) {
  const edited = () => {
    throw Error(t('plan.edited'))
  }
  if (text.split(begin).length !== 2 || text.split(end).length !== 2) edited()
  if (text.includes(block)) return text.replace(block, '')
  const lines = text.match(/[^\n]*\n|[^\n]+$/g) ?? []
  const start = lines.findIndex(line => line.trimEnd() === begin)
  const stop = lines.findIndex(line => line.trimEnd() === end)
  const prefix = '\n' + begin + '\n'
  const suffix = '\n' + end + '\n'
  if (start < 0 || stop <= start || !block.startsWith(prefix) || !block.endsWith(suffix)) edited()
  const expected = block.slice(prefix.length, -suffix.length).split('\n')
  let cursor = start + 1
  for (const saved of expected) {
    const row = cursor
    if (!saved.startsWith('- {') || !lines[row]?.startsWith('- {')) edited()
    cursor++
    while (cursor < stop && /^[ \t]/.test(lines[cursor])) cursor++
    const content = lines.slice(row, cursor).join('').slice(2).trim()
    // Whitespace between JSON tokens may change. Quoted values, key order
    // and duplicate keys must not. An edited row stops the uninstall.
    try {
      JSON.parse(content)
    } catch {
      edited()
    }
    if (
      content.replace(/"(?:\\.|[^"\\])*"|[ \t\r\n]+/g, part => (part.startsWith('"') ? part : '')) !==
      saved.slice(2)
    )
      edited()
  }
  const extra = lines.slice(cursor, stop)
  const first = extra.find(line => line.trim() && !line.trimStart().startsWith('#'))
  if (first && !first.startsWith('- ')) edited()
  const base = lines.slice(0, start)
  if (base.at(-1) === '\n' || base.at(-1) === '\r\n') base.pop()
  return base.concat(extra, lines.slice(stop + 1)).join('')
}
function undo(text, { block, empty }) {
  if (!block) return text
  const base = stripManaged(text, block)
  if (!empty || base.split(/\r?\n/).some(s => s.trim() && !s.trimStart().startsWith('#'))) return base
  return base.replace('# ' + empty, empty)
}
module.exports = { plan, append, undo, SIDE, PLUS, CONTROL, QUERY, INDEX }
