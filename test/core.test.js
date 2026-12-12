import test from 'node:test'
import assert from 'node:assert/strict'
import { capabilityReport, QUERY, SEND } from '../lib/capabilities.js'
import { apiRoute, InputError } from '../lib/api.js'

test('reports missing and hot-loaded providers without registering replacements', () => {
  const tools = new Map()
  const ctx = { tools, get: () => ctx.side, sessionController: { fork() {} } }
  const before = capabilityReport(ctx)
  assert.deepEqual(before, { side: false, query: false, queryMissing: QUERY, send: false, fork: true })
  ctx.side = { fork() {}, archiveUnused() {} }
  for (const name of [...QUERY, SEND]) tools.set(name, {})
  assert.deepEqual(capabilityReport(ctx), {
    side: true,
    query: true,
    queryMissing: [],
    send: true,
    fork: true,
  })
  tools.delete(SEND)
  assert.equal(capabilityReport(ctx).send, false)
  assert.equal(tools.size, QUERY.length)
})

test('owner endpoint accepts only declared JSON requests and redacts runtime failures', async () => {
  const route = apiRoute(
    {
      ok: () => 42,
      deny: () => {
        throw new InputError('denied', 403)
      },
      error: () => {
        throw new Error('internal data')
      },
    },
    { warn() {} },
  )
  const post = (op, headers = { 'content-type': 'application/json', 'x-sidechat-plus': '1' }) =>
    route.fetch(
      new Request('http://localhost' + route.path, { method: 'POST', headers, body: JSON.stringify({ op }) }),
    )
  assert.deepEqual(await (await post('ok')).json(), { ok: true, value: 42 })
  assert.equal((await post('ok', {})).status, 415)
  assert.equal((await post('constructor')).status, 400)
  assert.equal((await post('deny')).status, 403)
  assert.doesNotMatch(await (await post('error')).text(), /internal data/)
})
