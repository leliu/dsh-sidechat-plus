import { useFeedback, problem } from './feedback.js'
import React, { useEffect, useState } from 'react'
import { useText } from './i18n.js'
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
export const caption = (row, t) => row.title || (row.blank ? t('list.new') : t('list.untitled'))
export const shortId = id => id?.slice(-8)

export function Browser({ target, ctx, close, choose, mail }) {
  const t = useText(ctx)
  const relation = {
    parent: t('relation.parent'),
    branch: t('relation.branch'),
    side: t('relation.side'),
    sibling: t('relation.sibling'),
    ancestor: t('relation.ancestor'),
    descendant: t('relation.descendant'),
    other: t('relation.other'),
  }
  const tabs = [
    ['all', t('list.folder')],
    ['related', t('list.related')],
    ['allFolders', t('list.all')],
    ['archived', t('list.archived')],
  ]
  const statuses = useStatuses(ctx)
  const [filter, setFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [cursor, setCursor] = useState(0)
  const [data, setData] = useState(null)
  const [error, setError] = useFeedback()
  const [revision, refresh] = useState(0)
  useEffect(() => {
    const ctrl = new AbortController()
    setError('')
    setData(null)
    const timer = setTimeout(
      () => {
        api(
          ctx,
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
            if (!ctrl.signal.aborted) setError(e)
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
      setError(e)
    }
  }
  const restore = async row => {
    try {
      if (!row.parent || ctx.workspaces.list.getSnapshot().archivedSessionIds.includes(row.parent))
        throw problem(t, 'list.restoreSource')
      await ctx.uiWorkspace.unarchiveSession(row.id)
      await ready(ctx, ctx.workspaces.list, s => !s.archivedSessionIds.includes(row.id))
      await openConversation(ctx, { ...row, archived: false })
      close()
    } catch (e) {
      setError(e)
    }
  }
  return (
    <>
      {data && (
        <div className="scp-current">
          <span>{t('list.current')}</span>
          <strong>{caption(data.current, t)}</strong>
          {data.current.cut != null && <span>{t('list.event', { event: data.current.cut })}</span>}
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
            {t('list.mail')}
          </button>
        )}
      </div>
      <input
        className="scp-input"
        type="search"
        value={query}
        aria-label={t('list.search')}
        placeholder={t('list.placeholder')}
        onChange={event => {
          setQuery(event.target.value)
          setCursor(0)
        }}
      />
      {error && (
        <p className="scp-error" role="alert">
          {error}
          <button onClick={reset}>{t('common.refresh')}</button>
        </p>
      )}
      {filter === 'allFolders' && <p className="scp-muted">{t('list.scope')}</p>}
      <div className="scp-rows">
        {!data && !error && <div className="scp-muted">{t('list.loading')}</div>}
        {data?.items.map(row => (
          <div key={row.id} className="scp-row">
            <span className={'scp-pill scp-' + row.relation}>{relation[row.relation]}</span>
            <button
              onClick={() => (choose ? choose(row) : open(row))}
              className="scp-item"
              title={row.title + ' · ' + row.id}
              disabled={row.archived && !choose}
            >
              <strong>{caption(row, t)}</strong>
              <small>
                {describeStatus(statuses.get(row.id), row, t) && (
                  <b className="scp-status">{describeStatus(statuses.get(row.id), row, t)} · </b>
                )}
                {row.kind === 'side' && row.relation !== 'side' ? t('relation.side') + ' · ' : ''}
                {row.sideIndex ? t('list.index', { number: row.sideIndex }) + ' · ' : ''}
                {shortId(row.id)}
                {row.host ? ' · ' + row.host : ''}
                {row.otherFolder ? ' · ' + row.cwd : ''}
              </small>
            </button>
            {choose && (
              <button onClick={() => choose(row)}>{row.archived ? t('list.view') : t('list.handoff')}</button>
            )}
            {!row.archived && <button onClick={() => open(row)}>{t('common.open')}</button>}
            {row.archived && row.kind === 'side' && (
              <button onClick={() => restore(row)}>{t('list.restore')}</button>
            )}
          </div>
        ))}
        {data && !data.total && <p className="scp-muted">{t('list.empty')}</p>}
      </div>
      {data && (
        <div className="scp-foot">
          <span className="scp-muted">
            {data.total > 0
              ? data.start + 1 + '–' + (data.start + data.items.length) + ' / ' + data.total
              : t('list.zero')}
          </span>
          <button onClick={reset}>{t('common.refresh')}</button>
          <button disabled={data.previousCursor == null} onClick={() => setCursor(data.previousCursor)}>
            {t('common.previous')}
          </button>
          <button disabled={data.nextCursor == null} onClick={() => setCursor(data.nextCursor)}>
            {t('common.next')}
          </button>
        </div>
      )}
    </>
  )
}
