const assert = require('node:assert/strict')

module.exports = async ({ctx,post,a,say}) => {
  await say(a, 'START-203')
  const result = await ctx.sidechat.fork({sessionId:a.id,titlePrefix:'测试侧聊'})
  const side = ctx.agents.get(result.sessionId)
  assert.equal(side.session.header.origin,'side')
  assert.equal(side.session.header.parentSession,a.id)
  await say(side,'SECOND-518')
  assert.equal((await post('status',{sessionId:side.id})).side,true)
  console.log('PASS official sidechat fork and independent reply')
}
