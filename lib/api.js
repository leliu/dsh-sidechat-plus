import { currentText, diagnostic, withLanguage } from './i18n.js'
export const PATH = '/api/sidechat-plus'
export class InputError extends Error {
  constructor(message, status = 400) {
    super(currentText(message))
    if (typeof message === 'object') this.translations = message
    this.status = status
  }
}
export function check(condition, message, status) {
  if (!condition) throw new InputError(message, status)
}
export function requireId(value) {
  check(typeof value === 'string' && /^[\w.:-]{1,200}$/.test(value), diagnostic('api.id'))
  return value
}

function reject(error) {
  return respond({ ok: false, error: error.message, translations: error.translations }, error.status)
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
      return withLanguage(request.headers.get('x-sidechat-plus-language'), async () => {
        try {
          check(
            request.headers.get('x-sidechat-plus') === '1' &&
              request.headers.get('content-type')?.split(';')[0] === 'application/json',
            diagnostic('api.request'),
            415,
          )
          const body = await request.json().catch(() => null)
          check(
            body && typeof body.op === 'string' && Object.hasOwn(actions, body.op),
            diagnostic('api.unknown'),
          )
          const value = await actions[body.op](body, request.signal)
          return respond({ ok: true, value })
        } catch (error) {
          if (error instanceof InputError) return reject(error)
          if (request.signal.aborted) return reject(new InputError(diagnostic('api.abort'), 499))
          logger.warn('sidechat-plus', error?.code ?? error?.name ?? 'operation error')
          return reject(new InputError(diagnostic('api.failed'), 500))
        }
      })
    },
  }
}
