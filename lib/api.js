export const PATH = '/api/sidechat-plus'
export class InputError extends Error {
  constructor(message, status = 400) {
    super(message)
    this.status = status
  }
}
export function check(condition, message, status) {
  if (!condition) throw new InputError(message, status)
}
export function requireId(value) {
  check(typeof value === 'string' && /^[\w.:-]{1,200}$/.test(value), '会话编号无效')
  return value
}

function respond(data, status = 200) {
  return Response.json(data, { status, headers: { 'cache-control': 'no-store' } })
}

// Exact Connection routes are owner-only. Do not fall back to unguarded webServer routes.
export function apiRoute(actions, logger) {
  return {
    path: PATH,
    methods: ['POST'],
    requestBody: 'buffered',
    async fetch(request) {
      try {
        check(
          request.headers.get('x-sidechat-plus') === '1' &&
            request.headers.get('content-type')?.split(';')[0] === 'application/json',
          '请求格式无效',
          415,
        )
        const body = await request.json().catch(() => null)
        check(body && typeof body.op === 'string' && Object.hasOwn(actions, body.op), '未知操作')
        const value = await actions[body.op](body, request.signal)
        return respond({ ok: true, value })
      } catch (error) {
        if (error instanceof InputError) return respond({ ok: false, error: error.message }, error.status)
        if (request.signal.aborted) return respond({ ok: false, error: '操作已取消' }, 499)
        logger.warn('sidechat-plus', error?.code ?? error?.name ?? 'operation error')
        return respond({ ok: false, error: '操作未完成，请刷新会话后重试。' }, 500)
      }
    },
  }
}
