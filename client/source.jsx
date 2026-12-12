import React, { useEffect, useState } from 'react'
import { api } from './api.js'
import { openConversation } from './navigation.js'

export function installSource(ctx, show) {
  function Source({ sessionId, useSessions, useWorkspaces }) {
    const [source, setSource] = useState(null)
    const parent = useSessions(s => (source?.sessionId === sessionId ? s.byId[source.parent] : undefined))
    const archived = useWorkspaces(s => s.archivedSessionIds)
    useEffect(() => {
      if (!sessionId) return
      const ctrl = new AbortController()
      api('source', { sessionId }, ctrl.signal)
        .then(info => {
          if (!ctrl.signal.aborted) setSource(info ? { ...info, sessionId } : null)
        })
        .catch(() => {})
      return () => ctrl.abort()
    }, [sessionId])
    if (!source || sessionId !== source.sessionId) return null
    const unavailable = !parent || archived.includes(parent.id)
    const label = !parent ? '来源不可用' : unavailable ? '来源已归档' : '返回来源'
    const open = () => {
      if (unavailable) {
        show({ sessionId })
        return
      }
      openConversation(ctx, {
        id: parent.id,
        parent: parent.parentId,
        kind: parent.origin === 'side' ? 'side' : 'chat',
      }).catch(() => show({ sessionId }))
    }
    return (
      <button
        className="scp-origin"
        title={(parent?.displayTitle ?? '会话已不可用') + ' · 事件 ' + source.cut}
        onClick={open}
      >
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m9 5-6 6 6 6M3 11h11c4 0 6 2 6 6v2" />
        </svg>
        {label}
      </button>
    )
  }
  ctx.effect(
    () =>
      ctx.slots.inject('conversation.session.header.actions', () =>
        ctx.slots.register(
          {
            name: 'conversation.session.header.actions',
            id: 'sidechat-plus.origin',
            order: 35,
          },
          Source,
        ),
      ),
    'sidechat-plus: branch source',
  )
}
