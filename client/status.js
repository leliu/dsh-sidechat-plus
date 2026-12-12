import { useEffect, useSyncExternalStore } from 'react'
const empty = new Map()
const noop = () => () => {}
export function useStatuses(ctx) {
  const service = ctx.get('uiSession.sessionStatus')
  return useSyncExternalStore(
    service ? cb => service.subscribe(cb) : noop,
    service ? () => service.getSnapshot() : () => empty,
  )
}
export function describeStatus(status, row) {
  const pending = status?.pendingInteraction?.kind
  if (pending)
    return (
      { approval: '等待审批', question: '等待回答', questions: '等待回答', plan: '等待审核' }[pending] ??
      '等待处理'
    )
  if (status?.running ?? row.running) return '运行中'
  if (status?.completionFailed) return '处理失败'
  if (status?.completionUnread) return '未读'
  return ''
}

// Embedded side conversations are outside the host's main-view read tracker.
// A mounted but hidden tab must never acknowledge another conversation.
export function useReadVisible(ctx, ref, id, unread) {
  useEffect(() => {
    const node = ref.current,
      service = ctx.get('uiSession.sessionStatus')
    if (!node || !service || !unread) return
    let visible = false,
      done = false
    const read = () => {
      if (
        done ||
        !visible ||
        !document.hasFocus() ||
        document.visibilityState !== 'visible' ||
        !node.checkVisibility?.({ visibilityProperty: true, opacityProperty: true }) ||
        document.querySelector('dialog[open]')
      )
        return
      done = true
      service.mark(id, false).catch(() => {
        done = false
      })
    }
    const observer = new IntersectionObserver(entries => {
      visible = entries.at(-1).isIntersecting
      read()
    })
    observer.observe(node)
    window.addEventListener('focus', read)
    document.addEventListener('focusin', read)
    document.addEventListener('visibilitychange', read)
    return () => {
      observer.disconnect()
      window.removeEventListener('focus', read)
      document.removeEventListener('focusin', read)
      document.removeEventListener('visibilitychange', read)
    }
  }, [ctx, ref, id, unread])
}
