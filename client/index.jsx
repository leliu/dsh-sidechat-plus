import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react'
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

function Dependencies({ status }) {
  const rows = [
    ['side', '官方侧边对话'],
    ['query', '官方会话查询'],
    ['send', '官方消息投递'],
    ['fork', '原生会话分叉'],
  ]
  return (
    <>
      <ul className="scp-deps">
        {rows.map(([id, name]) => (
          <li key={id}>
            {name}
            {status[id] ? <span>已启用</span> : <em>未启用</em>}
          </li>
        ))}
      </ul>
      <ClosePreference />
      {!status.side && (
        <p className="scp-muted">
          在插件管理器安装并启用与桌面版本对应的 @deepseek-ai/dsh-client-ui-sidechat。
        </p>
      )}
      {!status.query && (
        <p className="scp-muted">启用 tool-session-query 和会话搜索索引后，可按目录查询历史。</p>
      )}
      {!status.send && (
        <p className="scp-muted">
          投递需要启用 tool-session-control。启用后，拥有该工具的智能体也可以向其他目录的会话发消息。
        </p>
      )}
    </>
  )
}

function Panel({ ctx, target, close }) {
  const ref = useRef(null)
  const lock = useRef(false)
  const exit = () => {
    if (!lock.current) close()
  }
  const [status, setStatus] = useState(null)
  const [error, setError] = useState('')
  const [attempt, retry] = useState(0)
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [target])
  useEffect(() => {
    const abort = new AbortController()
    setError('')
    api('status', { sessionId: target.sessionId }, abort.signal)
      .then(setStatus)
      .catch(e => {
        if (!abort.signal.aborted) setError(e.message)
      })
    return () => abort.abort()
  }, [target, attempt])
  return (
    <dialog
      className="scp-modal"
      ref={ref}
      aria-label="会话增强"
      onCancel={e => {
        e.preventDefault()
        exit()
      }}
    >
      <header>
        <strong>会话增强</strong>
        <button type="button" aria-label="关闭" onClick={exit}>
          ✕
        </button>
      </header>
      <div className="scp-body">
        {error ? (
          <p role="alert" className="scp-error">
            {error}
            <button type="button" onClick={() => retry(i => i + 1)}>
              重新连接
            </button>
          </p>
        ) : target.mode === 'fork' ? (
          <Fork target={target} ctx={ctx} lock={lock} close={exit} />
        ) : status ? (
          <>
            <Handoff target={target} ctx={ctx} close={exit} status={status} lock={lock} />
            <details open={!status.query || !status.side || !status.send}>
              <summary>官方组件状态</summary>
              <Dependencies status={status} />
            </details>
          </>
        ) : (
          '正在检查官方组件…'
        )}
      </div>
    </dialog>
  )
}

export function apply(ctx) {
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
    const label = unread ? '会话关系与交接 · ' + unread + ' 个侧聊未读' : '会话关系与交接'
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
    if (target?.mode === 'close') return <CloseDialog key={target.tabId} target={target} close={dismiss} />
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
        label: () => '会话增强',
        description: () => '查看官方侧聊、分支和收发能力',
        available: () => true,
        ui: { kind: 'action', run: session => show({ sessionId: session.sessionId }) },
      }),
    'sidechat-plus: command',
  )
}
