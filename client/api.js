function connectionError(op) {
  if (op === 'send')
    return new Error('未能确认投递结果。请检查收发记录，保留原文和收件方重试会沿用相同编号。')
  if (op === 'move') return new Error('移交结果未确认。请先核对排队消息和会话面板，再决定是否重试。')
  if (op === 'locate') return new Error('目录切换结果未确认。重试将复用已创建的分支。')
  return new Error('暂时无法连接会话增强服务，请检查连接后重试。')
}

export async function api(op, data = {}, signal) {
  const timeout = AbortSignal.timeout(['send', 'move', 'locate', 'wait', 'cut'].includes(op) ? 300000 : 30000)
  let res, result
  try {
    res = await fetch('/api/sidechat-plus', {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json', 'x-sidechat-plus': '1' },
      body: JSON.stringify({ ...data, op }),
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    })
    result = await res.json()
  } catch (error) {
    if (signal?.aborted) throw error
    throw connectionError(op)
  }
  if (!res.ok || !result?.ok) {
    if (typeof result?.error === 'string') throw new Error(result.error)
    throw connectionError(op)
  }
  return result.value
}
