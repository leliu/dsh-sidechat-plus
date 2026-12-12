import React, { useEffect, useRef, useState } from 'react'
import { api } from './api.js'

export function Fork({ ctx, target, close, lock }) {
  const [error, setError] = useState('')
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
    api('cut', { sessionId, atSeq: target.seq }, abort.signal)
      .then(res => {
        if (!abort.signal.aborted) setInfo(res)
      })
      .catch(e => {
        if (!abort.signal.aborted) setError(e.message)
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
    setBusy('正在创建分支…')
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
        setBusy(isolated ? '正在准备独立工作树…' : '正在确认工作目录…')
        await api('locate', {
          sessionId,
          childId: created.current,
          cwd: info.cwd,
          ...(isolated ? { head: info.git.head, copy } : {}),
        })
      }
      open()
    } catch (e) {
      const reason =
        e.rpcError?.code === 'session/fork-unavailable'
          ? '来源没有可分支的对话。'
          : e.rpcError?.code === 'session/workspace-attach-failed'
            ? '工作区未能收录该会话。'
            : e.message
      setError(
        (created.current ? '分支会话已创建，重试不会重复创建。' : '') +
          (reason || '创建分支未完成，请刷新后重试。'),
      )
    } finally {
      lock.current = false
      setBusy('')
    }
  }
  return (
    <section className="scp-fork">
      <h3 className="scp-title">创建分支</h3>
      {!info && !error && <p>正在检查分支位置…</p>}
      {info && (
        <>
          <p>
            {info.running ? '保留主聊已记录的进展，进行中的任务仍留在原会话。' : '保留这轮及之前的对话。'}
            新会话从事件 #{info.seq} 之后独立记录。
          </p>
          <div className="scp-project">
            <strong>当前目录</strong>
            {info.cwd && <span>{info.cwd}</span>}
            <small>两个会话共享文件，对同一文件的修改会相互影响。</small>
          </div>
          <div className="scp-project">
            <strong>新 Git 工作树</strong>
            {info.git.available ? (
              <>
                <span>
                  从当前提交 <code>{info.git.head.slice(0, 10)}</code> 创建，后续修改互相独立。
                </span>
                {info.git.dirty && (
                  <label>
                    <input
                      type="checkbox"
                      disabled={!!busy}
                      checked={copy}
                      onChange={e => setCopy(e.target.checked)}
                    />{' '}
                    带上未提交的修改和未跟踪文件
                  </label>
                )}
                {info.git.dirty && (
                  <small>
                    {copy
                      ? '保留暂存状态，跳过 Git 忽略的文件。'
                      : '当前项目还有未提交的修改，默认只带上已提交的版本。'}
                  </small>
                )}
              </>
            ) : (
              <small>{info.git.reason}</small>
            )}
          </div>
        </>
      )}
      {error && (
        <p role="alert" className="scp-error">
          {error}
          {!child && <button onClick={() => retry(load + 1)}>刷新</button>}
        </p>
      )}
      {child && error && info?.git.available && (
        <p className="scp-muted">改用当前目录会复用这个分支。若 Git 已创建工作树，会保留已有文件。</p>
      )}
      {busy && <p role="status">{busy}</p>}
      <div className="scp-foot">
        <button disabled={!!busy} onClick={close}>
          {child ? '关闭' : '取消'}
        </button>
        {child && !busy && <button onClick={open}>查看已建分支</button>}
        <button disabled={!!busy || !info} className="scp-primary" onClick={() => create(false)}>
          {child ? '改用当前目录' : '在当前目录分支'}
        </button>
        {info?.git.available && (
          <button disabled={!!busy} className="scp-isolate" onClick={() => create(true)}>
            {child ? '重试独立工作树' : '在新工作树分支'}
          </button>
        )}
      </div>
    </section>
  )
}

export function installForkAction(ctx, show) {
  function Choose({ sessionId, messageId, useChat, useSessions }) {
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
        aria-label="选择分支目录"
        title="选择分支目录"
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
