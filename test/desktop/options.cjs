const assert = require('node:assert/strict')
const { setTimeout: delay } = require('node:timers/promises')
const run = require('./tool.cjs')

module.exports = async ({ ctx, create, say, post, requests, holdNext, envelope }) => {
  const english =
    ctx
      .get('settings')
      .describe({ redactSecrets: true })
      .find(e => e.ns === 'locale')?.value?.preference === 'en'
  const a = await create(),
    b = await create(),
    other = await create()
  const incoming = await post('send', await envelope(b, a, 'reply target'))
  await a.whenIdle()
  const options = (args, fail) => run(ctx, a, 'sidechat_delivery_options', { targetId: b.id, ...args }, fail)
  const send = (message, to = b, fail) =>
    run(ctx, a, 'session_send_message', { session_id: to.id, message }, fail)
  const query = await options({})
  assert.equal(query.models.length, 2)
  await options({ model: 'extended' }, english ? /explicit request from the user/ : /本会话用户/)
  const before = requests.length
  const release = holdNext()
  const pending = say(a, 'use single message choice then send normally')
  try {
    for (let tries = 0; tries < 80 && requests.length === before; tries++) await delay(5)
    assert.ok(requests.length > before)
    await options({ model: 'unknown' }, english ? /reasoning effort is unavailable/ : /不可用/)
    await options({ replyTo: 'not-a-valid-receipt' }, english ? /came from another session/ : /来信不是/)
    const ready = await options({ model: 'extended', reasoningEffort: 'high', replyTo: incoming.messageId })
    assert.equal(ready.prepared, true)
    assert.equal(ready.sent, false)
    assert.equal(requests.length, before + 1)
    await send('wrong destination', other, english ? /different recipient/ : /另一个收件方/)
    const reply = await send('explicit return')
    await b.whenIdle()
    assert.equal(requests.at(-1).model, 'extended')
    assert.equal(requests.at(-1).reasoningEffort, 'high')
    const mail = await post('receipts', { sessionId: b.id })
    assert.equal(mail.items.find(r => r.id === incoming.messageId).replyId, reply.message_id)
    await send('normal second')
    await b.whenIdle()
    assert.equal(requests.at(-1).model, 'demo')
    assert.equal(requests.at(-1).reasoningEffort, undefined)
    await options({ reasoningEffort: 'low' })
    await ctx.sessionController.rename({ sessionId: b.id, title: 'Changed target' })
    await send('stale choice', b, english ? /recipient changed/ : /已变化/)
    await options({ cancel: true })
    assert.equal((await post('receipts', { sessionId: other.id })).total, 0)
    assert.equal((await post('receipts', { sessionId: b.id })).total, 3)
  } finally {
    release()
  }
  await pending
  console.log(
    'PASS model picks a one-message route and reply via the sole native sender, stale choices denied',
  )
}
