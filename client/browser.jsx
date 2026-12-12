import React, { useEffect, useState } from 'react'
import { api } from './api.js'
import { openConversation, ready } from './navigation.js'
import { describeStatus, useStatuses } from './status.js'

export function LinkIcon({ size = 17 }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="6" cy="5" r="2.5" />
      <circle cx="6" cy="19" r="2.5" />
      <circle cx="18" cy="5" r="2.5" />
      <path d="M6 8v8m0-3h6a6 6 0 0 0 6-5" />
    </svg>
  )
}
const relation = {
  parent: '直接来源',
  branch: '分支',
  side: '侧聊',
  sibling: '同级',
  ancestor: '上游',
  descendant: '下游',
  other: '其他',
}
const tabs = [
  ['all', '本目录'],
  ['related', '关联会话'],
  ['allFolders', '所有目录'],
  ['archived', '已归档'],
]
export const caption = row => row.title || (row.blank ? '新对话' : '未命名会话')
export const shortId = id => id?.slice(-8)

export function Browser({ target, ctx, close, choose, mail }) {
  const statuses = useStatuses(ctx)
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [cursor, setCursor] = useState(0)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [revision, refresh] = useState(0)
  useEffect(() => {
    const ctrl = new AbortController()
    setError('')
    setData(null)
    const timer = setTimeout(
      () => {
        api(
          'list',
          {
            sessionId: target.sessionId,
            query,
            cursor,
            limit: 12,
            archived: filter === 'archived',
            allFolders: filter === 'allFolders',
            relatedOnly: filter === 'related',
          },
          ctrl.signal,
        )
          .then(result => {
            if (!ctrl.signal.aborted) setData(result)
          })
          .catch(e => {
            if (!ctrl.signal.aborted) setError(e.message)
          })
      },
      query ? 150 : 0,
    )
    return () => {
      clearTimeout(timer)
      ctrl.abort()
    }
  }, [target, query, cursor, filter, revision])
  const reset = () => {
    setCursor(0)
    refresh(revision + 1)
  }
  const open = async row => {
    try {
      await openConversation(ctx, row)
      close()
    } catch (e) {
      setError(e.message)
    }
  }
  const restore = async row => {
    try {
      if (!row.parent || ctx.workspaces.list.getSnapshot().archivedSessionIds.includes(row.parent))
        throw new Error('请先恢复来源会话。')
      await ctx.uiWorkspace.unarchiveSession(row.id)
      await ready(ctx, ctx.workspaces.list, s => !s.archivedSessionIds.includes(row.id))
      await openConversation(ctx, { ...row, archived: false })
      close()
    } catch (e) {
      setError(e.message)
    }
  }
  return (
    <>
      {data && (
        <div className="scp-current">
          <span>当前</span>
          <strong>{caption(data.current)}</strong>
          {data.current.cut != null && <span>从事件 {data.current.cut} 分支</span>}
        </div>
      )}
      <div className="scp-tabs">
        {tabs.map(([key, label]) => (
          <button
            key={key}
            aria-pressed={filter === key}
            onClick={() => {
              setCursor(0)
              setFilter(key)
            }}
          >
            {label}
          </button>
        ))}
        {mail && (
          <button style={{ marginLeft: 'auto' }} onClick={mail}>
            收发记录
          </button>
        )}
      </div>
      <input
        className="scp-input"
        type="search"
        value={query}
        aria-label="查找会话"
        placeholder="按标题、会话编号或目录查找"
        onChange={event => {
          setQuery(event.target.value)
          setCursor(0)
        }}
      />
      {error && (
        <p className="scp-error" role="alert">
          {error}
          <button onClick={reset}>刷新</button>
        </p>
      )}
      {filter === 'allFolders' && <p className="scp-muted">可打开其他目录的会话。查询历史只限同一目录。</p>}
      <div className="scp-rows">
        {!data && !error && <div className="scp-muted">正在查找会话…</div>}
        {data?.items.map(row => (
          <div key={row.id} className="scp-row">
            <span className={'scp-pill scp-' + row.relation}>{relation[row.relation]}</span>
            <button
              onClick={() => (choose ? choose(row) : open(row))}
              className="scp-item"
              title={row.title + ' · ' + row.id}
              disabled={row.archived && !choose}
            >
              <strong>{caption(row)}</strong>
              <small>
                {describeStatus(statuses.get(row.id), row) && (
                  <b className="scp-status">{describeStatus(statuses.get(row.id), row)} · </b>
                )}
                {row.kind === 'side' && row.relation !== 'side' ? '侧聊 · ' : ''}
                {row.sideIndex ? '第 ' + row.sideIndex + ' 个 · ' : ''}
                {shortId(row.id)}
                {row.host ? ' · ' + row.host : ''}
                {row.otherFolder ? ' · ' + row.cwd : ''}
              </small>
            </button>
            {choose && <button onClick={() => choose(row)}>{row.archived ? '查看' : '交接'}</button>}
            {!row.archived && <button onClick={() => open(row)}>打开</button>}
            {row.archived && row.kind === 'side' && <button onClick={() => restore(row)}>恢复并打开</button>}
          </div>
        ))}
        {data && !data.total && <p className="scp-muted">当前范围没有其他匹配的会话。</p>}
      </div>
      {data && (
        <div className="scp-foot">
          <span className="scp-muted">
            {data.total > 0
              ? data.start + 1 + '–' + (data.start + data.items.length) + ' / ' + data.total
              : '0 项'}
          </span>
          <button onClick={reset}>刷新</button>
          <button disabled={data.previousCursor == null} onClick={() => setCursor(data.previousCursor)}>
            上一页
          </button>
          <button disabled={data.nextCursor == null} onClick={() => setCursor(data.nextCursor)}>
            下一页
          </button>
        </div>
      )}
    </>
  )
}
