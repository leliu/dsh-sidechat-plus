export const QUERY = [
  'session_search',
  'session_event_search',
  'session_trace',
  'session_event_read',
  'session_event_trace',
]
export const SEND = 'session_send_message'

// Resolve on every request. Cordis can mount, unload or replace a provider at runtime.
export function capabilityReport(ctx, agent) {
  const tools = agent?.ctx?.tools ?? ctx.tools
  const has = name => Boolean(tools?.get(name, agent))
  const queryMissing = QUERY.filter(name => !has(name))
  const side = ctx.get('sidechat')
  return {
    side: typeof side?.fork === 'function' && typeof side?.archiveUnused === 'function',
    query: queryMissing.length === 0,
    queryMissing,
    send: has(SEND),
    fork: typeof ctx.sessionController?.fork === 'function',
  }
}
