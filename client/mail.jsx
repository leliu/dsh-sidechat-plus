import { useFeedback } from './feedback.js'
import React, { useEffect, useState } from 'react'
import { localeOf, useText } from './i18n.js'
import { api } from './api.js'
import { caption, shortId } from './browser.jsx'
import { openConversation } from './navigation.js'

const waiting = new Set(['queued', 'delivered', 'processing', 'attention'])

export function Mail({ sessionId, ctx, close, reply, quote, back, focusId, draftPending }) {
  const t = useText(ctx)
  const labels = {
    queued: t('mail.queued'),
    delivered: t('mail.delivered'),
    processing: t('mail.processing'),
    attention: t('mail.attention'),
    completed: t('mail.completed'),
    aborted: t('mail.stopped'),
    blocked: t('mail.blocked'),
    interrupted: t('history.interrupted'),
    error: t('status.error'),
    archived: t('list.archived'),
    unavailable: t('mail.unavailable'),
    'not-pending': t('mail.removed'),
    'max-tokens': t('mail.limit'),
  }
  const prompts = { approval: t('status.approval'), question: t('mail.answer'), other: t('mail.action') }

  const [cursor, setCursor] = useState(0)
  const [revision, update] = useState(0)
  const [data, setData] = useState()
  const [error, setError] = useFeedback()
  useEffect(() => {
    const ctrl = new AbortController()
    let timer
    async function load() {
      if (ctrl.signal.aborted) return
      try {
        const result = await api(ctx, 'receipts', { sessionId, cursor, limit: 8 }, ctrl.signal)
        if (ctrl.signal.aborted) return
        setError('')
        setData(result)
        if (result.items.some(i => waiting.has(i.phase))) timer = setTimeout(load, 1800)
      } catch (e) {
        if (!ctrl.signal.aborted) setError(e)
      }
    }
    load()
    return () => {
      clearTimeout(timer)
      ctrl.abort()
    }
  }, [cursor, revision, sessionId])
  const open = async peer => {
    try {
      await openConversation(ctx, peer)
      close()
    } catch (e) {
      setError(e)
    }
  }
  return (
    <section>
      <div className="scp-foot">
        <button onClick={back}>{draftPending ? t('mail.back') : t('mail.list')}</button>
        <span style={{ flex: 1 }} />
        <button onClick={() => update(revision + 1)}>{t('common.refresh')}</button>
        <button disabled={!cursor} onClick={() => setCursor(cursor - 8)}>
          {t('common.previous')}
        </button>
        <button disabled={data?.nextCursor == null} onClick={() => setCursor(data.nextCursor)}>
          {t('common.next')}
        </button>
      </div>
      <p className="scp-muted">{t('mail.help')}</p>
      {error && (
        <p className="scp-error" role="alert">
          {error}
        </p>
      )}
      {!data && !error && <p>{t('mail.check')}</p>}
      {data && !data.items.length && <p>{t('mail.empty')}</p>}
      <div className="scp-mail">
        {data?.items.map(item => (
          <article key={item.id} className={item.id === focusId ? 'scp-selected' : ''}>
            <div className="scp-current">
              <span>{item.incoming ? t('mail.from') : t('mail.to')}</span>
              <strong>{item.peer ? caption(item.peer, t) : t('mail.missing')}</strong>
              <span title={item.id}>#{shortId(item.id)}</span>
              <span style={{ marginLeft: 'auto' }}>
                {item.pending?.map(k => prompts[k]).join(' · ') || labels[item.phase] || item.phase}
              </span>
            </div>
            {item.message && (
              <div className="scp-text">
                {item.message}
                {item.messageClipped ? '…' : ''}
              </div>
            )}
            {item.answer && (
              <details open={item.id === focusId}>
                <summary>{t(item.shared ? 'mail.shared' : 'mail.view')}</summary>
                <div className="scp-text">
                  {item.answer}
                  {item.truncated ? '…' : ''}
                </div>
                {item.truncated ? (
                  <small>{t('mail.full')}</small>
                ) : (
                  !draftPending && <button onClick={() => quote(item.answer)}>{t('common.quote')}</button>
                )}
              </details>
            )}
            <div className="scp-foot">
              <span className="scp-muted">
                {new Date(item.time).toLocaleString(localeOf(ctx) === 'zh' ? 'zh-CN' : 'en')}
                {item.replyId
                  ? ' · ' +
                    t(item.incoming ? 'mail.sentReply' : 'mail.receivedReply', { id: shortId(item.replyId) })
                  : ''}
                {item.replyTo ? ' · ' + t('mail.inReply', { id: shortId(item.replyTo) }) : ''}
              </span>
              {!draftPending && item.peer && !item.peer.archived && (
                <>
                  <button onClick={() => open(item.peer)}>{t('common.open')}</button>
                  {item.incoming && <button onClick={() => reply(item)}>{t('mail.reply')}</button>}
                </>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
