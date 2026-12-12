import { localeOf, translator } from './i18n.js'
function connectionError(ctx, op) {
  const t = translator(ctx)
  if (op === 'send') return new Error(t('api.send'))
  if (op === 'move') return new Error(t('api.move'))
  if (op === 'locate') return new Error(t('api.locate'))
  return new Error(t('api.connect'))
}

export async function api(ctx, op, data = {}, signal) {
  const timeout = AbortSignal.timeout(['send', 'move', 'locate', 'wait', 'cut'].includes(op) ? 300000 : 30000)
  let res, result
  try {
    res = await fetch('/api/sidechat-plus', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'content-type': 'application/json',
        'x-sidechat-plus': '1',
        'x-sidechat-plus-language': localeOf(ctx),
      },
      body: JSON.stringify({ ...data, op }),
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    })
    result = await res.json()
  } catch (error) {
    if (signal?.aborted) throw error
    throw connectionError(ctx, op)
  }
  if (!res.ok || !result?.ok) {
    if (typeof result?.error === 'string') throw new Error(result.error)
    throw connectionError(ctx, op)
  }
  return result.value
}
