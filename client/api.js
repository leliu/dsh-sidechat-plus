export async function api(op, data = {}, signal) {
  const res = await fetch('/api/sidechat-plus', {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'content-type': 'application/json', 'x-sidechat-plus': '1' },
    body: JSON.stringify({ ...data, op }),
    signal,
  })
  const result = await res.json().catch(() => null)
  if (!res.ok || !result?.ok) throw new Error(result?.error ?? '会话增强服务暂不可用')
  return result.value
}
