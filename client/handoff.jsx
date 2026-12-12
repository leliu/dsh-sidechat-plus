import React, { useEffect, useRef, useState } from 'react'
import { api } from './api.js'
import { appendFiles, combine, MAX_BYTES, selectedText, sizeOf } from './compose.js'
import { ModelChoice } from './model.jsx'
import { Mail } from './mail.jsx'
import { Browser, caption, shortId } from './browser.jsx'
import { openConversation } from './navigation.js'

const labels = { user: '用户', assistant: '助手', relay: '会话来信', tool: '工具结果' }

export function installForwarding(ctx, show) {
  function Forward({ sessionId, messageId, useChat, useSessions }) {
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
        aria-label="转发到会话"
        title="转发到会话"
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
        转发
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

function History({ sessionId, row, quote, forward }) {
  const [page, setPage] = useState({})
  const [data, setData] = useState()
  const [error, setError] = useState('')
  const [tools, setTools] = useState(false)
  const [busy, setBusy] = useState(false)
  const [selected, update] = useState(new Map())
  const toggle = item => {
    const next = new Map(selected)
    if (next.has(item.seq)) next.delete(item.seq)
    else next.set(item.seq, item)
    update(next)
  }
  const block = () => selectedText(selected.values(), caption(row), labels)
  const ctrl = useRef()
  useEffect(() => {
    const c = (ctrl.current = new AbortController())
    setError('')
    setData(null)
    api('history', { sessionId, targetId: row.id, limit: 6, includeTools: tools, ...page }, c.signal)
      .then(res => {
        if (!c.signal.aborted) setData(res)
      })
      .catch(e => {
        if (!c.signal.aborted) setError(e.message)
      })
    return () => c.abort()
  }, [page, tools, row, sessionId])
  const expand = async item => {
    setBusy(true)
    try {
      const next = await api(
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
      if (!more || more.id !== item.id) throw new Error('消息已变化，请刷新。')
      setData({
        ...data,
        items: data.items.map(x =>
          x === item ? { ...item, text: item.text + more.text, nextOffset: more.nextOffset } : x,
        ),
      })
    } catch (e) {
      if (e.name !== 'AbortError') setError(e.message)
    } finally {
      setBusy(false)
    }
  }
  return (
    <section>
      <div className="scp-foot">
        <span>对方的历史消息</span>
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
          包含工具结果
        </label>
        <button disabled={busy || data?.before == null} onClick={() => setPage({ before: data.before })}>
          更早
        </button>
        <button disabled={busy || data?.after == null} onClick={() => setPage({ after: data.after })}>
          更新
        </button>
        <button disabled={busy} onClick={() => setPage({})}>
          刷新
        </button>
      </div>
      {error && (
        <p role="alert" className="scp-error">
          {error}
        </p>
      )}
      {selected.size > 0 && (
        <div className="scp-foot scp-picked">
          <span>已选 {selected.size} 条文字</span>
          <button onClick={() => update(new Map())}>清空</button>
          <button onClick={() => quote(block())}>引用所选</button>
          <button onClick={() => forward(block())}>转发所选</button>
        </div>
      )}
      <div className="scp-history">
        {!data && !error && <p className="scp-muted">正在读取…</p>}
        {data && !data.items.length && <p className="scp-muted">还没有可引用的消息。</p>}
        {data?.items
          .slice()
          .reverse()
          .map(item => (
            <article key={item.seq}>
              <div className="scp-foot">
                <span className="scp-muted">
                  {item.nextOffset == null && item.text && (
                    <input
                      aria-label={'选择消息 ' + item.seq}
                      type="checkbox"
                      checked={selected.has(item.seq)}
                      onChange={() => toggle(item)}
                    />
                  )}{' '}
                  {labels[item.role]} · #{item.seq}
                  {item.seq < data.inherited ? ' · 继承' : ''}
                  {item.interrupted ? ' · 已中断' : ''}
                </span>
                {item.nextOffset != null ? (
                  <button disabled={busy} onClick={() => expand(item)}>
                    继续读取
                  </button>
                ) : (
                  item.text && (
                    <>
                      <button onClick={() => quote(item.text)}>引用到当前草稿</button>
                      <button onClick={() => forward(item.text)}>转发</button>
                    </>
                  )
                )}
              </div>
              <div className="scp-text">
                {item.text}
                {item.nextOffset != null && '…'}
              </div>
              {!!item.attachments.length && (
                <small className="scp-muted">含 {item.attachments.length} 个附件，只能引用或转发文字。</small>
              )}
            </article>
          ))}
      </div>
    </section>
  )
}

export function Handoff({ ctx, target, close, status, lock }) {
  const [mail, setMail] = useState(false)
  const [selection, changeModel] = useState()
  const [replyTo, setReplyTo] = useState()
  const [row, choose] = useState(null)
  const [text, setText] = useState(target.text ?? '')
  const [confirmed, confirm] = useState(false)
  const [receipt, setReceipt] = useState()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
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
      setText(await appendFiles(text, files))
    } catch (e) {
      setError(e.message)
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
    else setError('输入框暂不可用，请回到来源会话后重试。')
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
      const result = await api('send', { ...args, requestId: request.current.requestId })
      changeModel(undefined)
      setReceipt(result)
      request.current = null
      setText('')
    } catch (e) {
      setError(e.message)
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
            选择收件会话，确认后再发送<div className="scp-text">{text}</div>
          </div>
        )}
        <Browser target={target} ctx={ctx} close={close} choose={select} mail={() => setMail(true)} />
      </>
    )
  return (
    <>
      <div className="scp-foot">
        <button disabled={blocked} onClick={() => select(null)}>
          ‹ 返回列表
        </button>
        <span style={{ flex: 1 }} />
        {!row.archived && (
          <button
            disabled={blocked}
            onClick={() =>
              openConversation(ctx, row)
                .then(close)
                .catch(e => setError(e.message))
            }
          >
            打开会话 ↗
          </button>
        )}
      </div>
      <h3 className="scp-title">{caption(row)}</h3>
      <div className="scp-muted scp-dir" title={row.id}>
        {row.host ? row.host + ' · ' + row.hostCwd : row.cwd || '无工作目录'} · {shortId(row.id)}
        {row.archived ? ' · 已归档' : row.running ? ' · 运行中' : ''}
      </div>
      {error && (
        <p role="alert" className="scp-error">
          {error}
          {request.current && (
            <button type="button" disabled={blocked} onClick={() => setMail(true)}>
              核对收发记录
            </button>
          )}
        </p>
      )}
      {receipt ? (
        <div className="scp-sample" role="status">
          已投递 · {shortId(receipt.messageId)}
          <span className="scp-muted">　收件方的处理状态请查看回执。</span>
          <button onClick={() => setMail(true)}>查看回执</button>
          <button
            onClick={() => {
              setReceipt(null)
              setReplyTo(undefined)
            }}
          >
            再发一条
          </button>
        </div>
      ) : (
        !row.archived &&
        status.send && (
          <>
            {replyTo && <p className="scp-muted">回复来信 #{shortId(replyTo)}</p>}
            <textarea
              className="scp-input scp-write"
              aria-label="发送内容"
              placeholder="发送给这个会话，或从历史记录引用到当前草稿…"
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
                {reading ? '正在读取…' : '加入文本文件'}
              </button>
              <span className={bytes > MAX_BYTES ? 'scp-error' : 'scp-muted'}>
                {bytes > MAX_BYTES ? '过长，请分段 · ' : ''}
                {(bytes / 1024).toFixed(1)} / 256 KiB
              </span>
            </div>
            <ModelChoice row={row} disabled={blocked} value={selection} change={changeModel} />
            {row.otherFolder && (
              <label className="scp-confirm">
                <input
                  type="checkbox"
                  disabled={blocked}
                  checked={confirmed}
                  onChange={e => confirm(e.target.checked)}
                />{' '}
                确认发往上面显示的其他目录
              </label>
            )}
            <div className="scp-foot">
              <span className="scp-muted">以会话来信送达 · 可能唤醒对方</span>
              <button
                className="scp-primary"
                onClick={send}
                disabled={blocked || bytes > MAX_BYTES || !text.trim() || (row.otherFolder && !confirmed)}
              >
                {pending ? '投递中…' : '确认发送'}
              </button>
            </div>
          </>
        )
      )}
      {!status.send && <p className="scp-muted">官方投递尚未启用。</p>}
      {!row.otherFolder && status.query && (
        <fieldset className="scp-read" disabled={blocked}>
          <History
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
      {row.otherFolder && <p className="scp-muted">历史读取限同目录，打开对方会话可查看详情。</p>}
    </>
  )
}
