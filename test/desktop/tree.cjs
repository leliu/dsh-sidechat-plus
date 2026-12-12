const assert = require('node:assert/strict')
const { setTimeout: delay } = require('node:timers/promises')
const { randomUUID } = require('node:crypto')

// A deterministic local Echo fixture exercises the host's two distinct relay
// channels. No network model, chat messages, project content or tools run in Echo.
module.exports = async ({ ctx, create, post, requests, holdNext }) => {
  const lead = await create()
  const other = await create()
  assert.equal(lead.model.current()?.provider, 'local-audit')
  const signal = AbortSignal.timeout(9500)
  const send = async (from, agent, message) => {
    const { results } = await ctx.agents.withInitiator(from, () =>
      from.ctx.tools.execute({
        agent: from,
        signal,
        calls: [
          {
            type: 'tool-call',
            id: 'test-' + randomUUID(),
            name: 'send_message',
            arguments: JSON.stringify({ agent, message }),
          },
        ],
      }),
    )
    return results[0]?.result
  }
  const before = requests.length
  const release = holdNext()
  const test = await ctx.subagents.startActivation({
    provider: 'spawn',
    parent: lead,
    name: 'fixture',
    label: 'local echo fixture',
    prompt: [{ type: 'text', text: 'TREE-ECHO-071' }],
    signal,
    delivery: 'caller',
  })
  try {
    for (let n = 0; n < 90 && requests.length === before; n++) await delay(5)
    const child = ctx.agents.get(test.childId)
    assert.equal(child.session.header.origin, 'subagent')
    assert.equal(child.model.current().provider, 'local-audit')
    assert.ok(child.ctx.tools.get('send_message', child))
    for (const key of [
      'session_send_message',
      'sidechat_relations',
      'sidechat_history',
      'sidechat_wait',
      'sidechat_delivery_options',
    ])
      assert.equal(child.ctx.tools.get(key, child), undefined, key)
    const found = await post('list', { sessionId: lead.id, allFolders: true, query: test.childId })
    assert.equal(found.total, 0)
    await post('history', { sessionId: lead.id, targetId: child.id }, 403)
    await post(
      'send',
      { sessionId: lead.id, targetId: child.id, requestId: randomUUID(), text: 'tree excluded' },
      404,
    )
    const denied = await send(other, test.name, 'wrong-tree')
    assert.equal(denied.isError, true)
    const toChild = await send(lead, test.name, 'TREE-DOWN-533')
    assert.equal(toChild.isError, false, JSON.stringify(toChild.error))
    const toParent = await send(child, 'lead', 'TREE-UP-428')
    assert.equal(toParent.isError, false, JSON.stringify(toParent.error))
    await lead.whenIdle()
    const incoming = (await lead.session.readEvents()).filter(
      e => e.type === 'user/message' && e.data.id === toParent.value.messageId,
    )
    assert.equal(incoming.length, 1)
    assert.equal(incoming[0].data.source.senderSessionId, test.childId)
    assert.ok(
      (await child.session.readEvents()).some(
        e => e.type === 'agent/inbox/spliced' && e.data.inserted.some(m => m.id === toChild.value.messageId),
      ),
    )
    assert.ok(!(await child.session.readEvents()).some(e => JSON.stringify(e).includes('wrong-tree')))
    assert.equal(
      (await post('receipts', { sessionId: lead.id })).total,
      0,
      'native tree relays are not ordinary mail',
    )
  } finally {
    release()
    await test.result
    await test.dispose()
  }
  console.log('PASS native tree roundtrip stays out of ordinary mail, masked tools and cross-tree rejection')
}
