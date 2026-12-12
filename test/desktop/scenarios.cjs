const assert = require('node:assert/strict')

module.exports = async ({ctx,post,a,say,requests}) => {
  await say(a, 'START-203')
  const cut = (await a.session.readEvents()).at(-1).seq
  await say(a, 'AFTER-533')
  const result = await ctx.sidechat.fork({sessionId:a.id,titlePrefix:'测试侧聊'})
  const side = ctx.agents.get(result.sessionId)
  assert.equal(side.session.header.origin,'side')
  assert.equal(side.session.header.parentSession,a.id)
  await say(side,'SECOND-518')
  const advertised = requests.at(-1).tools.map(tool=>tool.name)
  for (const name of ['send_message','wait_agent','subagent','interrupt_agent','list_agents','list_subagent_models']) {
    assert.equal(advertised.includes(name),false,'side model should not receive '+name)
    assert.equal(side.ctx.tools.get(name,side),undefined,name)
  }
  assert.ok(a.ctx.tools.get('subagent',a))
  assert.ok(advertised.includes('session_send_message'))
  assert.ok(advertised.includes('sidechat_relations'))
  console.log('PASS side model omits delegation, parent retains it')
  assert.equal((await post('status',{sessionId:side.id})).side,true)
  console.log('PASS official sidechat fork and independent reply')
  const fork = async id => (await ctx.sessionController.fork({sessionId:id,atSeq:cut})).sessionId
  const b = await fork(a.id)
  const c = await fork(b)
  const list = await post('list',{sessionId:b})
  assert.equal(list.current.parent,a.id)
  assert.equal(list.current.cut,cut)
  assert.equal(list.items.find(row=>row.id===c).relation,'branch')
  assert.equal(list.items.find(row=>row.id===side.id).relation,'sibling')
  assert.equal(list.items.find(row=>row.id===side.id).title,'测试侧聊')
  const agent = ctx.agents.get(c)
  const tool = agent.ctx.tools.get('sidechat_relations', agent)
  const answer = await tool.execute({relation:'parent'}, {agent,signal:AbortSignal.timeout(2000)})
  assert.equal(answer.items[0].id,b)
  console.log('PASS correct parent after twice forking the same inherited cut')
}
