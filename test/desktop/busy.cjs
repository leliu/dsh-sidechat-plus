const assert = require('node:assert/strict')
const { randomUUID } = require('node:crypto')
module.exports = async ({ ctx, post, a, side, create, say, envelope }) => {
  const recipient = await create()
  const attempt = async (agent, to, message) => {
    const { results } = await ctx.agents.withInitiator(agent, () =>
      agent.ctx.tools.execute({
        calls: [
          {
            type: 'tool-call',
            id: 'test-' + randomUUID(),
            name: 'session_send_message',
            arguments: JSON.stringify({ session_id: to.id, message }),
          },
        ],
        agent,
        signal: AbortSignal.timeout(5000),
      }),
    )
    return results[0].result
  }
  const observed = (kind, match) =>
    new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('Missing ' + match)), 4500)
      const remove = ctx.on('session/event', (session, event) => {
        if (
          session.id !== recipient.id ||
          event.type !== 'user/message' ||
          event.data.source.kind !== kind ||
          !event.data.content.some(c => c.text?.includes(match))
        )
          return
        remove()
        clearTimeout(timer)
        resolve()
      })
    })
  const began = observed('user', 'SLOW-BUSY')
  const slow = say(recipient, 'SLOW-BUSY')
  await began
  const requested = await attempt(recipient, a, 'authorized-manual-call')
  assert.ok(requested.value.message_id)
  await a.whenIdle()
  const args = await envelope(a, recipient, 'SLOW-CONSUME-1')
  const models = await post('models', { targetId: recipient.id })
  await post('send', { ...args, selection: { provider: models.provider, model: 'extended' } }, 409)
  const consumed = observed('agent-message', 'SLOW-CONSUME-1')
  const [one, two] = await Promise.all([
    post('send', args),
    post('send', await envelope(side, recipient, 'SLOW-CONSUME-2')),
  ])
  const before = await post('receipts', { sessionId: a.id })
  assert.ok(
    ['queued', 'delivered', 'processing'].includes(before.items.find(i => i.id === one.messageId).phase),
  )
  await consumed
  const denied = await attempt(recipient, a, 'do-not-forward')
  assert.equal(denied.isError, true)
  await slow
  await recipient.whenIdle()
  await a.whenIdle()
  const inbox = await post('receipts', { sessionId: recipient.id })
  for (const id of [one.messageId, two.messageId]) {
    const receipt = inbox.items.find(i => i.id === id)
    assert.equal(receipt.phase, 'completed')
    assert.ok(receipt.consumed < receipt.end)
    assert.equal(receipt.shared, true)
  }
  assert.equal(
    (await a.session.readEvents()).some(
      e => e.type === 'user/message' && e.data.content.some(c => c.text === 'do-not-forward'),
    ),
    false,
  )
  console.log(
    'PASS active-user send, busy recipient, two distinct senders, shared turn, relay recursion blocked',
  )
}
