const { randomUUID } = require('node:crypto')
const assert = require('node:assert/strict')

// Use the same policy, schema, lossless-value and render checks that run
// for a real model. Calling tool.execute directly would bypass all four.
module.exports = async (ctx, agent, name, args, rejected) => {
  const { results } = await ctx.agents.withInitiator(agent, () =>
    agent.ctx.tools.execute({
      calls: [{ type: 'tool-call', id: 'test-' + randomUUID(), name, arguments: JSON.stringify(args) }],
      agent,
      signal: AbortSignal.timeout(10000),
    }),
  )
  const result = results[0]?.result
  if (rejected) {
    assert.equal(result?.isError, true)
    assert.match(result.error.message, rejected)
    return
  }
  assert.equal(result?.isError, false, name + ' ' + JSON.stringify(result?.error))
  const modelPayload = JSON.parse(result.content[0].text)
  assert.deepEqual(modelPayload, result.value)
  return modelPayload
}
