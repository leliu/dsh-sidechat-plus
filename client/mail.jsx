import React, { useEffect, useState } from 'react'
import { api } from './api.js'
import { caption, shortId } from './browser.jsx'
import { openConversation } from './navigation.js'

const labels = {
  queued: '排队中',
  delivered: '已投递',
  processing: '正在处理',
  attention: '需要处理',
  completed: '该轮已完成',
  aborted: '已停止',
  blocked: '受阻',
  interrupted: '已中断',
  error: '处理失败',
  archived: '已归档',
  unavailable: '会话不可用',
  'not-pending': '未消费，已离队',
  'max-tokens': '达到长度限制',
}
const waiting = new Set(['queued', 'delivered', 'processing', 'attention'])
const prompts = { approval: '等待审批', question: '等你回答', other: '等待操作' }

export function Mail({ sessionId, ctx, close, reply, quote, back, focusId, draftPending }) {
  const [cursor, setCursor] = useState(0)
  const [revision, update] = useState(0)
  const [data, setData] = useState()
  const [error, setError] = useState('')
  useEffect(() => {
    const ctrl = new AbortController()
    let timer
    async function load() {
      if (ctrl.signal.aborted) return
      try {
        const result = await api('receipts', { sessionId, cursor, limit: 8 }, ctrl.signal)
        if (ctrl.signal.aborted) return
        setError('')
        setData(result)
        if (result.items.some(i => waiting.has(i.phase))) timer = setTimeout(load, 1800)
      } catch (e) {
        if (!ctrl.signal.aborted) setError(e.message)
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
      setError(e.message)
    }
  }
  return (
    <section>
      <div className="scp-foot">
        <button onClick={back}>{draftPending ? '‹ 返回未确认的投递' : '‹ 会话列表'}</button>
        <span style={{ flex: 1 }} />
        <button onClick={() => update(revision + 1)}>刷新</button>
        <button disabled={!cursor} onClick={() => setCursor(cursor - 8)}>
          上一页
        </button>
        <button disabled={data?.nextCursor == null} onClick={() => setCursor(data.nextCursor)}>
          下一页
        </button>
      </div>
      <p className="scp-muted">仅记录启用增强后收发的消息。处理完成和主动回信分别标明。</p>
      {error && (
        <p className="scp-error" role="alert">
          {error}
        </p>
      )}
      {!data && !error && <p>正在查收…</p>}
      {data && !data.items.length && <p>还没有收发记录。</p>}
      <div className="scp-mail">
        {data?.items.map(item => (
          <article key={item.id} className={item.id === focusId ? 'scp-selected' : ''}>
            <div className="scp-current">
              <span>{item.incoming ? '来自' : '发给'}</span>
              <strong>{item.peer ? caption(item.peer) : '已不可用'}</strong>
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
                <summary>查看该轮回答{item.shared ? '（这一轮含多条来信）' : ''}</summary>
                <div className="scp-text">
                  {item.answer}
                  {item.truncated ? '…' : ''}
                </div>
                {item.truncated ? (
                  <small>请在收件会话查看完整回答。</small>
                ) : (
                  !draftPending && <button onClick={() => quote(item.answer)}>引用到当前草稿</button>
                )}
              </details>
            )}
            <div className="scp-foot">
              <span className="scp-muted">
                {new Date(item.time).toLocaleString()}
                {item.replyId
                  ? (item.incoming ? ' · 已回信 #' : ' · 已收到回信 #') + shortId(item.replyId)
                  : ''}
                {item.replyTo ? ' · 回复 #' + shortId(item.replyTo) : ''}
              </span>
              {!draftPending && item.peer && !item.peer.archived && (
                <>
                  <button onClick={() => open(item.peer)}>打开</button>
                  {item.incoming && <button onClick={() => reply(item)}>回复来信</button>}
                </>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
