import { useFeedback } from './feedback.js'
import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { dictionaries, namespace, translator, useText } from './i18n.js'
import { api } from './api.js'
import { installSource } from './source.jsx'
import { CloseDialog, ClosePreference } from './close-dialog.jsx'
import { protectTabs } from './close.js'
import { useReadVisible, useStatuses } from './status.js'
import { installQueueDock } from './queue.jsx'
import { installCommands } from './commands.js'
import { Fork, installForkAction } from './fork.jsx'
import { Handoff, installForwarding } from './handoff.jsx'
import { LinkIcon } from './browser.jsx'
import styles from './styles.css'

export const inject = [
  'slots',
  'locale',
  'commandUi',
  'uiWorkspace',
  'sidebarRight',
  'sessions',
  'workspaces',
  'conversation',
  'shortcuts',
  'inputTriggers',
  'remote.session',
]

function Dependencies({ status, ctx }) {
  const t = useText(ctx)
  const rows = [
    ['side', t('deps.side')],
    ['query', t('deps.query')],
    ['send', t('deps.send')],
    ['fork', t('deps.fork')],
  ]
  return (
    <>
      <ul className="scp-deps">
        {rows.map(([id, name]) => (
          <li key={id}>
            {name}
            {status[id] ? <span>{t('deps.enabled')}</span> : <em>{t('deps.disabled')}</em>}
          </li>
        ))}
      </ul>
      <ClosePreference ctx={ctx} />
      {!status.side && <p className="scp-muted">{t('deps.enableSide')}</p>}
      {!status.query && <p className="scp-muted">{t('deps.enableQuery')}</p>}
      {!status.send && <p className="scp-muted">{t('deps.enableSend')}</p>}
    </>
  )
}

function Panel({ ctx, target, close }) {
  const t = useText(ctx)
  const ref = useRef(null)
  const lock = useRef(false)
  const exit = () => {
    if (!lock.current) close()
  }
  const [status, setStatus] = useState(null)
  const [error, setError] = useFeedback()
  const [attempt, retry] = useState(0)
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [target])
  useEffect(() => {
    const abort = new AbortController()
    setError('')
    api(ctx, 'status', { sessionId: target.sessionId }, abort.signal)
      .then(setStatus)
      .catch(e => {
        if (!abort.signal.aborted) setError(e)
      })
    return () => abort.abort()
  }, [target, attempt])
  return (
    <dialog
      className="scp-modal"
      ref={ref}
      aria-label={t('panel.title')}
      onCancel={e => {
        e.preventDefault()
        exit()
      }}
    >
      <header>
        <strong>{t('panel.title')}</strong>
        <button type="button" aria-label={t('common.close')} onClick={exit}>
          ✕
        </button>
      </header>
      <div className="scp-body">
        {error ? (
          <p role="alert" className="scp-error">
            {error}
            <button type="button" onClick={() => retry(i => i + 1)}>
              {t('common.reconnect')}
            </button>
          </p>
        ) : target.mode === 'fork' ? (
          <Fork target={target} ctx={ctx} lock={lock} close={exit} />
        ) : status ? (
          <>
            <Handoff target={target} ctx={ctx} close={exit} status={status} lock={lock} />
            <details open={!status.query || !status.side || !status.send}>
              <summary>{t('deps.status')}</summary>
              <Dependencies status={status} ctx={ctx} />
            </details>
          </>
        ) : (
          t('deps.checking')
        )}
      </div>
    </dialog>
  )
}

export function apply(ctx) {
  ctx.effect(() => ctx.locale.register(namespace, dictionaries), 'sidechat-plus: dictionaries')
  const translate = translator(ctx)
  const style = document.createElement('style')
  style.textContent = styles
  ctx.effect(() => {
    document.head.append(style)
    return () => style.remove()
  }, 'sidechat-plus: styles')
  const listeners = new Set()
  let current = null
  const show = value => {
    current = value
    for (const cb of listeners) cb()
  }
  const requests = []
  function promptClose(value) {
    if (current || requests.length) {
      if (current?.tabId !== value.tabId && !requests.some(item => item.tabId === value.tabId))
        requests.push(value)
    } else show({ ...value, mode: 'close' })
  }
  function dismiss() {
    const next = requests.shift()
    show(next ? { ...next, mode: 'close' } : null)
  }
  ctx.effect(
    () => protectTabs(ctx, promptClose),
    'sidechat-plus: confirm closing a temporary side conversation',
  )
  const subscribe = cb => {
    listeners.add(cb)
    return () => listeners.delete(cb)
  }
  installForwarding(ctx, show)
  installCommands(ctx, show)
  installQueueDock(ctx)
  installSource(ctx, show)
  installForkAction(ctx, show)
  function OpenButton({ sessionId, useSessions, useWorkspaces }) {
    const ref = useRef(null)
    const t = useText(ctx)
    const status = useStatuses(ctx)
    const origin = useSessions(s => s.byId[sessionId]?.origin)
    const archived = useWorkspaces(s => s.archivedSessionIds)
    const unread = useSessions(
      s =>
        Object.values(s.byId).filter(
          row =>
            row.parentId === sessionId &&
            row.origin === 'side' &&
            status.get(row.id)?.completionUnread &&
            !archived.includes(row.id),
        ).length,
    )
    useReadVisible(ctx, ref, sessionId, origin === 'side' && status.get(sessionId)?.completionUnread)
    const label = unread
      ? t(unread === 1 ? 'panel.unread.one' : 'panel.unread.other', { count: unread })
      : t('panel.open')
    return origin === 'subagent' || !sessionId ? null : (
      <button
        ref={ref}
        type="button"
        className="scp-link scp-open"
        title={label}
        aria-label={label}
        onClick={() => show({ sessionId })}
      >
        <LinkIcon />
        {unread > 0 && <i>{unread}</i>}
      </button>
    )
  }
  ctx.effect(
    () =>
      ctx.slots.inject('conversation.input.right', () =>
        ctx.slots.register(
          {
            name: 'conversation.input.right',
            id: 'sidechat-plus.open',
            order: 20,
          },
          OpenButton,
        ),
      ),
    'sidechat-plus: conversation button',
  )
  function Overlay() {
    const target = useSyncExternalStore(subscribe, () => current)
    if (target?.mode === 'close')
      return <CloseDialog ctx={ctx} key={target.tabId} target={target} close={dismiss} />
    return target ? <Panel ctx={ctx} target={target} close={dismiss} /> : null
  }
  ctx.effect(
    () =>
      ctx.slots.inject('shell.overlay', () =>
        ctx.slots.register(
          {
            name: 'shell.overlay',
            id: 'sidechat-plus.panel',
          },
          Overlay,
        ),
      ),
    'sidechat-plus: panel',
  )
  ctx.effect(
    () =>
      ctx.commandUi.register({
        name: 'sideplus',
        label: () => translate('panel.title'),
        description: () => translate('panel.description'),
        available: () => true,
        ui: { kind: 'action', run: session => show({ sessionId: session.sessionId }) },
      }),
    'sidechat-plus: command',
  )
}
