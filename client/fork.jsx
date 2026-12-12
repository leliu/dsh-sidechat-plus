import { useFeedback, LocalError, explain } from './feedback.js'
import React, { useEffect, useRef, useState } from 'react'
import { localeOf, useText } from './i18n.js'
import { api } from './api.js'

export function Fork({ ctx, target, close, lock }) {
  const t = useText(ctx)
  const [error, setError] = useFeedback()
  const [busy, setBusy] = useState('')
  const [info, setInfo] = useState()
  const [copy, setCopy] = useState(false)
  const [load, retry] = useState(0)
  const created = useRef()
  const sessionId = target.sessionId
  const child = created.current
  useEffect(() => {
    const abort = new AbortController()
    setError('')
    setInfo()
    setCopy(false)
    api(ctx, 'cut', { sessionId, atSeq: target.seq }, abort.signal)
      .then(res => {
        if (!abort.signal.aborted) setInfo(res)
      })
      .catch(e => {
        if (!abort.signal.aborted) setError(e)
      })
    return () => abort.abort()
  }, [sessionId, target.seq, load])
  const open = () => {
    ctx.uiWorkspace.openSession(created.current)
    lock.current = false
    close()
  }
  async function create(isolated) {
    if (lock.current || !info) return
    lock.current = true
    setBusy('fork.busy')
    setError('')
    try {
      if (!created.current) {
        const made = id => {
          created.current = id
        }
        created.current = await ctx.uiWorkspace.forkSession(sessionId, made, {
          atSeq: info.seq,
          allowMigration: false,
        })
      }
      if (info.cwd && !info.remote) {
        setBusy(isolated ? 'fork.worktreeBusy' : 'fork.folderBusy')
        await api(ctx, 'locate', {
          sessionId,
          childId: created.current,
          cwd: info.cwd,
          ...(isolated ? { head: info.git.head, copy } : {}),
        })
      }
      open()
    } catch (e) {
      const createdAlready = !!created.current
      setError(
        new LocalError(() => {
          const reason =
            e.rpcError?.code === 'session/fork-unavailable'
              ? t('fork.empty')
              : e.rpcError?.code === 'session/workspace-attach-failed'
                ? t('fork.notAttached')
                : explain(e)
          return (createdAlready ? t('fork.exists') : '') + (reason || t('fork.failed'))
        }),
      )
    } finally {
      lock.current = false
      setBusy('')
    }
  }
  return (
    <section className="scp-fork">
      <h3 className="scp-title">{t('fork.title')}</h3>
      {!info && !error && <p>{t('fork.loading')}</p>}
      {info && (
        <>
          <p>
            {info.running ? t('fork.running') : t('fork.history')}
            {t('fork.event', { event: info.seq })}
          </p>
          <div className="scp-project">
            <strong>{t('fork.here')}</strong>
            {info.cwd && <span>{info.cwd}</span>}
            <small>{t('fork.shared')}</small>
          </div>
          <div className="scp-project">
            <strong>{t('fork.worktree')}</strong>
            {info.git.available ? (
              <>
                <span>
                  {t('fork.from')}
                  <code>{info.git.head.slice(0, 10)}</code>
                  {t('fork.independent')}
                </span>
                {info.git.dirty && (
                  <label>
                    <input
                      type="checkbox"
                      disabled={!!busy}
                      checked={copy}
                      onChange={e => setCopy(e.target.checked)}
                    />{' '}
                    {t('fork.copy')}
                  </label>
                )}
                {info.git.dirty && <small>{copy ? t('fork.staged') : t('fork.dirty')}</small>}
              </>
            ) : (
              <small>{info.git.reasons?.[localeOf(ctx)] ?? info.git.reason}</small>
            )}
          </div>
        </>
      )}
      {error && (
        <p role="alert" className="scp-error">
          {error}
          {!child && <button onClick={() => retry(load + 1)}>{t('common.refresh')}</button>}
        </p>
      )}
      {child && error && info?.git.available && <p className="scp-muted">{t('fork.reuse')}</p>}
      {busy && <p role="status">{t(busy)}</p>}
      <div className="scp-foot">
        <button disabled={!!busy} onClick={close}>
          {child ? t('common.close') : t('common.cancel')}
        </button>
        {child && !busy && <button onClick={open}>{t('fork.view')}</button>}
        <button disabled={!!busy || !info} className="scp-primary" onClick={() => create(false)}>
          {child ? t('fork.useHere') : t('fork.createHere')}
        </button>
        {info?.git.available && (
          <button disabled={!!busy} className="scp-isolate" onClick={() => create(true)}>
            {child ? t('fork.retry') : t('fork.createTree')}
          </button>
        )}
      </div>
    </section>
  )
}

export function installForkAction(ctx, show) {
  function Choose({ sessionId, messageId, useChat, useSessions }) {
    const t = useText(ctx)
    const allowed = useSessions(s => s.byId[sessionId]?.origin !== 'subagent')
    const seq = useChat(s => {
      for (const node of s.nodes.values()) {
        if (node.kind === 'turn-tail' && node.data.closing?.finalNode?.messageId === messageId)
          return node.data.seq
      }
    })
    if (!allowed || !Number.isSafeInteger(seq)) return null
    return (
      <button
        type="button"
        className="scp-link scp-forward"
        aria-label={t('fork.choose')}
        title={t('fork.choose')}
        onClick={() => show({ sessionId, mode: 'fork', seq })}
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
          <path d="M3 8V5a2 2 0 0 1 2-2h5l3 3h6a2 2 0 0 1 2 2v3M3 8h12M3 8v10a2 2 0 0 0 2 2h5m6-1a5 5 0 0 0 5-5M16 19v-6" />
          <circle cx="16" cy="20" r="1.5" />
          <circle cx="16" cy="12" r="1.5" />
          <circle cx="21" cy="13" r="1.5" />
        </svg>
      </button>
    )
  }
  const name = 'conversation.chat.assistant-actions'
  ctx.effect(
    () =>
      ctx.slots.inject(name, () =>
        ctx.slots.register({ name, id: 'sidechat-plus.choose-fork', order: 125 }, Choose),
      ),
    'sidechat-plus: historical worktree',
  )
}
