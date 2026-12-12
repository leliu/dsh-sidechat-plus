'use strict'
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
    if (active.length > 1) throw Error('检测到重复启用的组件 ' + name + '。请先确认保留哪一个。')
    if (active.length) {
      ready.push(name)
      return active[0]
    }
    if (!matches.length) return
    if (matches.length > 1 || matches[0].group.some(g => g.disabled) || !matches[0].id)
      throw Error('组件 ' + name + ' 属于停用的组或无法唯一定位，请从插件管理器启用。')
    patches.push({ id: matches[0].id, disabled: false })
    return matches[0]
  }
  if (!one(SIDE)) install.push(SIDE)
  if (!one(PLUS)) install.push(PLUS)
  if (!one(CONTROL)) throw Error('该 Desktop 没有内置会话投递组件。')
  const query = one(QUERY)
  const domain = row => row.group.findLast(g => g.isolate?.sessionQuery)
  const indices = rows.filter(row => row.name === INDEX && domain(row) === (query && domain(query)))
  if (indices.length !== 1 || indices[0].blocked || !indices[0].id)
    throw Error('无法唯一定位官方会话查询索引。')
  const index = indices[0]
  // Cordis replaces the whole config object. Keep any existing path and
  // index settings or the required path disappears and the host cannot boot.
  if (!index.config?.path || !index.config?.openAt || index.config.openAt === 'never') {
    const config = { ...index.config, path: index.config?.path || ':memory:' }
    if (!config.openAt || config.openAt === 'never') config.openAt = 'first-search'
    patches.push({ id: index.id, config })
  }
  if (!query) {
    if (rows.some(row => row.id === 'tool-session-query'))
      throw Error('已有插件占用 tool-session-query，请先确认。')
    patches.push({ insert: [{ id: 'tool-session-query', name: QUERY }] })
  }
  return { ready, install, patches }
}

function append(text, patches) {
  if (!patches.length) return { text, block: '' }
  if (text.includes(begin)) throw Error('上次配置仍在，且组件状态已变化。请先检查官方组件。')
  // Never round-trip unrelated YAML, credentials, JavaScript tags or comments.
  const first = text.split(/\r?\n/).find(s => s.trim() && !s.trimStart().startsWith('#'))
  const empty = first && /^\s*\[\s*\]\s*(?:#.*)?$/.test(first)
  if (first && !empty && !first.startsWith('-')) throw Error('补丁使用了特殊 YAML 格式，未改写。')
  if (/^(\.\.\.|---)\s*$/m.test(text)) throw Error('分段的 YAML 配置需单独处理，未改写。')
  const block =
    '\n' + begin + '\n' + patches.map(p => '- ' + JSON.stringify(p)).join('\n') + '\n' + end + '\n'
  const base = empty ? text.replace(first, '# ' + first) : text
  return { text: base + block, block, empty: empty ? first : undefined }
}
function undo(text, { block, empty }) {
  if (!block) return text
  if (text.split(block).length !== 2) throw Error('安装时的配置已改动，未覆盖用户编辑。')
  const base = text.replace(block, '')
  if (!empty || base.split(/\r?\n/).some(s => s.trim() && !s.trimStart().startsWith('#'))) return base
  return base.replace('# ' + empty, empty)
}
module.exports = { plan, append, undo, SIDE, PLUS, CONTROL, QUERY, INDEX }
