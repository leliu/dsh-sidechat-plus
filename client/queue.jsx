import React, { useState } from 'react'
import { useText } from './i18n.js'
import { api } from './api.js'
import { ready, openConversation } from './navigation.js'

export function installQueueDock(ctx) {
  function QueueSide({ sessionId, useProjection, useSessions }) {
    const t = useText(ctx)
    const inbox = useProjection('inbox')
    const origin = useSessions(s => s.byId[sessionId]?.origin)
    const [busy, setBusy] = useState(false)
    const rows = inbox?.['next-turn']?.filter(m => m.source?.kind === 'user') ?? []
    if (!rows.length || ['side', 'subagent'].includes(origin) || !ctx.get('remote.sidechat')) return null
    const move = async item => {
      setBusy(true)
      const input = ctx.conversation.input.for(ctx.sessions.scope(sessionId))
      let moved = false
      try {
        const { id } = await api(ctx, 'move', { sessionId, itemId: item.id, expected: text(item) })
        moved = true
        await ready(ctx, ctx.sessions.list, s => !!s.byId[id])
        if (ctx.sidebarRight.mounted.getSnapshot() === sessionId)
          await openConversation(ctx, { id, kind: 'side', parent: sessionId })
      } catch (e) {
        input.notify('error', moved ? t('queue.moved') : e.message)
      } finally {
        setBusy(false)
      }
    }
    const text = m =>
      m.content
        .filter(b => b.type === 'text')
        .map(b => b.text)
        .join('')
    return (
      <details className="scp-move">
        <summary>{busy ? t('queue.busy') : t('queue.title')}</summary>
        {rows.map((m, index) => (
          <div key={m.id} className="scp-current">
            <strong title={text(m)}>
              {index + 1}. {text(m) || t('queue.attachment')}
            </strong>
            <button disabled={busy} type="button" onClick={() => move(m)}>
              {t('queue.action')}
            </button>
          </div>
        ))}
      </details>
    )
  }
  ctx.effect(
    () =>
      ctx.slots.inject('conversation.input.dock', () =>
        ctx.slots.register(
          {
            name: 'conversation.input.dock',
            id: 'sidechat-plus.move',
            order: 21,
          },
          QueueSide,
        ),
      ),
    'sidechat-plus: move queue item',
  )
}
