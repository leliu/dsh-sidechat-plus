import { useFeedback, problem } from './feedback.js'
import React, { useEffect, useRef, useState } from 'react'
import { useText } from './i18n.js'
import { api } from './api.js'
import { appendFiles, combine, MAX_BYTES, selectedText, sizeOf } from './compose.js'
import { ModelChoice } from './model.jsx'
import { Mail } from './mail.jsx'
import { Browser, caption, shortId } from './browser.jsx'
import { openConversation } from './navigation.js'

export function installForwarding(ctx, show) {
  function Forward({ sessionId, messageId, useChat, useSessions }) {
    const t = useText(ctx)
    const allowed = useSessions(list => list.byId[sessionId]?.origin !== 'subagent')
    const text = useChat(snapshot => {
      for (const node of snapshot.nodes.values()) {
        const close = node.kind === 'turn-tail' && node.data.closing
        if (close?.finalNode?.messageId === messageId)
          return close.blocks
            .filter(block => block.kind === 'text')
            .map(block => block.text)
            .join('')
      }
      return ''
    })
    if (!allowed || !text) return null
    return (
      <button
        type="button"
        className="scp-link scp-forward"
        aria-label={t('handoff.forwardTo')}
        title={t('handoff.forwardTo')}
        onClick={() => show({ sessionId, text })}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M20 12 12 5v4C5 9 3 14 3 20c2-4 5-5 9-5v4Z" />
        </svg>
      </button>
    )
  }
  function Selection({ sessionId, readText, clearSelection, dismiss, useSessions }) {
    const t = useText(ctx)
    if (useSessions(list => list.byId[sessionId]?.origin === 'subagent')) return null
    return (
      <button
        type="button"
        className="scp-select"
        onPointerDown={e => e.preventDefault()}
        onClick={() => {
          const text = readText()
          if (text?.trim()) {
            show({ sessionId, text })
            clearSelection()
          }
          dismiss()
        }}
      >
        {t('handoff.forward')}
      </button>
    )
  }
  for (const [name, id, component] of [
    ['conversation.chat.assistant-actions', 'reply', Forward],
    ['conversation.chat.selection-actions', 'text', Selection],
  ]) {
    ctx.effect(
      () =>
        ctx.slots.inject(name, () =>
          ctx.slots.register({ name, id: 'sidechat-plus.' + id, order: 130 }, component),
        ),
      'sidechat-plus: ' + id,
    )
  }
}

function History({ ctx, sessionId, row, quote, forward }) {
  const t = useText(ctx)
  const labels = {
    user: t('role.user'),
    assistant: t('role.assistant'),
    relay: t('role.relay'),
    tool: t('role.tool'),
  }

  const [page, setPage] = useState({})
  const [data, setData] = useState()
  const [error, setError] = useFeedback()
  const [tools, setTools] = useState(false)
  const [busy, setBusy] = useState(false)
  const [selected, update] = useState(new Map())
  const toggle = item => {
    const next = new Map(selected)
    if (next.has(item.seq)) next.delete(item.seq)
    else next.set(item.seq, item)
    update(next)
  }
  const block = () => selectedText(selected.values(), caption(row, t), labels, t)
  const ctrl = useRef()
  useEffect(() => {
    const c = (ctrl.current = new AbortController())
    setError('')
    setData(null)
    api(ctx, 'history', { sessionId, targetId: row.id, limit: 6, includeTools: tools, ...page }, c.signal)
      .then(res => {
        if (!c.signal.aborted) setData(res)
      })
      .catch(e => {
        if (!c.signal.aborted) setError(e)
      })
    return () => c.abort()
  }, [page, tools, row, sessionId])
  const expand = async item => {
    setBusy(true)
    try {
      const next = await api(
        ctx,
        'history',
        {
          sessionId,
          targetId: row.id,
          seq: item.seq,
          includeTools: tools,
          offset: item.nextOffset,
          maxChars: 32000,
        },
        ctrl.current.signal,
      )
      const more = next.items[0]
      if (!more || more.id !== item.id) throw problem(t, 'history.changed')
      setData({
        ...data,
        items: data.items.map(x =>
          x === item ? { ...item, text: item.text + more.text, nextOffset: more.nextOffset } : x,
        ),
      })
    } catch (e) {
      if (e.name !== 'AbortError') setError(e)
    } finally {
      setBusy(false)
    }
  }
  return (
    <section>
      <div className="scp-foot">
        <span>{t('history.title')}</span>
        <label>
          <input
            type="checkbox"
            checked={tools}
            disabled={busy}
            onChange={e => {
              setTools(e.target.checked)
              update(new Map())
              setPage({})
            }}
          />{' '}
          {t('history.tools')}
        </label>
        <button disabled={busy || data?.before == null} onClick={() => setPage({ before: data.before })}>
          {t('history.older')}
        </button>
        <button disabled={busy || data?.after == null} onClick={() => setPage({ after: data.after })}>
          {t('history.newer')}
        </button>
        <button disabled={busy} onClick={() => setPage({})}>
          {t('common.refresh')}
        </button>
      </div>
      {error && (
        <p role="alert" className="scp-error">
          {error}
        </p>
      )}
      {selected.size > 0 && (
        <div className="scp-foot scp-picked">
          <span>{t('history.selected', { count: selected.size })}</span>
          <button onClick={() => update(new Map())}>{t('history.clear')}</button>
          <button onClick={() => quote(block())}>{t('history.quote')}</button>
          <button onClick={() => forward(block())}>{t('history.forward')}</button>
        </div>
      )}
      <div className="scp-history">
        {!data && !error && <p className="scp-muted">{t('common.reading')}</p>}
        {data && !data.items.length && <p className="scp-muted">{t('history.empty')}</p>}
        {data?.items
          .slice()
          .reverse()
          .map(item => (
            <article key={item.seq}>
              <div className="scp-foot">
                <span className="scp-muted">
                  {item.nextOffset == null && item.text && (
                    <input
                      aria-label={t('history.select', { number: item.seq })}
                      type="checkbox"
                      checked={selected.has(item.seq)}
                      onChange={() => toggle(item)}
                    />
                  )}{' '}
                  {labels[item.role]} · #{item.seq}
                  {item.seq < data.inherited ? ' · ' + t('history.inherited') : ''}
                  {item.interrupted ? ' · ' + t('history.interrupted') : ''}
                </span>
                {item.nextOffset != null ? (
                  <button disabled={busy} onClick={() => expand(item)}>
                    {t('history.readMore')}
                  </button>
                ) : (
                  item.text && (
                    <>
                      <button onClick={() => quote(item.text)}>{t('common.quote')}</button>
                      <button onClick={() => forward(item.text)}>{t('handoff.forward')}</button>
                    </>
                  )
                )}
              </div>
              <div className="scp-text">
                {item.text}
                {item.nextOffset != null && '…'}
              </div>
              {!!item.attachments.length && (
                <small className="scp-muted">
                  {t(
                    item.attachments.length === 1 ? 'history.attachments.one' : 'history.attachments.other',
                    { count: item.attachments.length },
                  )}
                </small>
              )}
            </article>
          ))}
      </div>
    </section>
  )
}

export function Handoff({ ctx, target, close, status, lock }) {
  const t = useText(ctx)
  const [mail, setMail] = useState(false)
  const [selection, changeModel] = useState()
  const [replyTo, setReplyTo] = useState()
  const [row, choose] = useState(null)
  const [text, setText] = useState(target.text ?? '')
  const [confirmed, confirm] = useState(false)
  const [receipt, setReceipt] = useState()
  const [pending, setPending] = useState(false)
  const [error, setError] = useFeedback()
  const request = useRef(null)
  const upload = useRef(null)
  const bytes = sizeOf(text)
  const [reading, setReading] = useState(false)
  const addFiles = async files => {
    if (!files.length || lock.current) return
    setError('')
    setReading(true)
    lock.current = true
    try {
      setText(await appendFiles(text, files, t))
    } catch (e) {
      setError(e)
    } finally {
      setReading(false)
      lock.current = false
    }
  }
  const sessionId = target.sessionId
  const select = (value, ref) => {
    choose(value)
    changeModel(undefined)
    setReplyTo(ref)
    confirm(false)
    setError('')
    setReceipt(null)
  }
  const quote = value => {
    const binding = ctx.sessions.binding(sessionId)
    if (binding && ctx.conversation.input.for(binding.ctx).insertQuote(value)) close()
    else setError(problem(t, 'handoff.unavailable'))
  }
  const send = async () => {
    if (lock.current) return
    lock.current = true
    setPending(true)
    setError('')
    const args = {
      sessionId,
      targetId: row.id,
      text,
      expected: { title: row.title, cwd: row.cwd, host: row.host, hostCwd: row.hostCwd },
      confirmFolder: confirmed,
      replyTo,
      selection,
    }
    const previous = request.current
    const draft = JSON.stringify(args)
    try {
      if (previous?.draft !== draft) request.current = { draft, requestId: crypto.randomUUID() }
      const result = await api(ctx, 'send', { ...args, requestId: request.current.requestId })
      changeModel(undefined)
      setReceipt(result)
      request.current = null
      setText('')
    } catch (e) {
      setError(e)
    } finally {
      setPending(false)
      lock.current = false
    }
  }
  const blocked = pending || reading
  if (mail)
    return (
      <>
        {error && (
          <p className="scp-error" role="alert">
            {error}
          </p>
        )}
        <Mail
          ctx={ctx}
          sessionId={sessionId}
          close={close}
          quote={quote}
          focusId={receipt?.messageId}
          back={() => {
            setMail(false)
            if (!request.current) select(null)
          }}
          draftPending={!!request.current && !!row}
          reply={item => {
            setMail(false)
            select(item.peer, item.id)
          }}
        />
      </>
    )
  if (!row)
    return (
      <>
        {text && (
          <div className="scp-sample">
            {t('handoff.choose')}
            <div className="scp-text">{text}</div>
          </div>
        )}
        <Browser target={target} ctx={ctx} close={close} choose={select} mail={() => setMail(true)} />
      </>
    )
  return (
    <>
      <div className="scp-foot">
        <button disabled={blocked} onClick={() => select(null)}>
          {t('handoff.back')}
        </button>
        <span style={{ flex: 1 }} />
        {!row.archived && (
          <button
            disabled={blocked}
            onClick={() =>
              openConversation(ctx, row)
                .then(close)
                .catch(e => setError(e))
            }
          >
            {t('handoff.open')}
          </button>
        )}
      </div>
      <h3 className="scp-title">{caption(row, t)}</h3>
      <div className="scp-muted scp-dir" title={row.id}>
        {row.host ? row.host + ' · ' + row.hostCwd : row.cwd || t('handoff.noFolder')} · {shortId(row.id)}
        {row.archived ? ' · ' + t('list.archived') : row.running ? ' · ' + t('status.running') : ''}
      </div>
      {error && (
        <p role="alert" className="scp-error">
          {error}
          {request.current && (
            <button type="button" disabled={blocked} onClick={() => setMail(true)}>
              {t('handoff.check')}
            </button>
          )}
        </p>
      )}
      {receipt ? (
        <div className="scp-sample" role="status">
          {t('mail.delivered')} · {shortId(receipt.messageId)}
          <span className="scp-muted"> {t('handoff.progress')}</span>
          <button onClick={() => setMail(true)}>{t('handoff.receipt')}</button>
          <button
            onClick={() => {
              setReceipt(null)
              setReplyTo(undefined)
            }}
          >
            {t('handoff.another')}
          </button>
        </div>
      ) : (
        !row.archived &&
        status.send && (
          <>
            {replyTo && <p className="scp-muted">{t('handoff.reply', { id: shortId(replyTo) })}</p>}
            <textarea
              className="scp-input scp-write"
              aria-label={t('handoff.message')}
              placeholder={t('handoff.placeholder')}
              value={text}
              onChange={e => setText(e.target.value)}
              disabled={blocked}
              rows={4}
              onPaste={e => {
                if (e.clipboardData.files.length) {
                  e.preventDefault()
                  addFiles([...e.clipboardData.files])
                }
              }}
              onDrop={e => {
                if (e.dataTransfer.files.length) {
                  e.preventDefault()
                  addFiles([...e.dataTransfer.files])
                }
              }}
            />
            <input
              hidden
              type="file"
              multiple
              ref={upload}
              onChange={e => {
                addFiles([...e.target.files])
                e.target.value = ''
              }}
            />
            <div className="scp-foot scp-files">
              <button type="button" disabled={blocked} onClick={() => upload.current.click()}>
                {reading ? t('common.reading') : t('handoff.add')}
              </button>
              <span className={bytes > MAX_BYTES ? 'scp-error' : 'scp-muted'}>
                {bytes > MAX_BYTES ? t('handoff.long') + ' · ' : ''}
                {(bytes / 1024).toFixed(1)} / 256 KiB
              </span>
            </div>
            <ModelChoice ctx={ctx} row={row} disabled={blocked} value={selection} change={changeModel} />
            {row.otherFolder && (
              <label className="scp-confirm">
                <input
                  type="checkbox"
                  disabled={blocked}
                  checked={confirmed}
                  onChange={e => confirm(e.target.checked)}
                />{' '}
                {t('handoff.confirmFolder')}
              </label>
            )}
            <div className="scp-foot">
              <span className="scp-muted">{t('handoff.wake')}</span>
              <button
                className="scp-primary"
                onClick={send}
                disabled={blocked || bytes > MAX_BYTES || !text.trim() || (row.otherFolder && !confirmed)}
              >
                {pending ? t('handoff.sending') : t('handoff.send')}
              </button>
            </div>
          </>
        )
      )}
      {!status.send && <p className="scp-muted">{t('handoff.disabled')}</p>}
      {!row.otherFolder && status.query && (
        <fieldset className="scp-read" disabled={blocked}>
          <History
            ctx={ctx}
            sessionId={sessionId}
            row={row}
            quote={quote}
            forward={value => {
              setText(combine(text, value))
              select(null)
            }}
          />
        </fieldset>
      )}
      {row.otherFolder && <p className="scp-muted">{t('handoff.scope')}</p>}
    </>
  )
}
