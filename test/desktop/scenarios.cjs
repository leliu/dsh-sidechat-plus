const assert = require('node:assert/strict')

module.exports = async ({ ctx, post, a, say, requests, create, root, llm, holdNext }) => {
  await say(a, 'START-203')
  const cut = (await a.session.readEvents()).at(-1).seq
  await say(a, 'AFTER-533')
  const result = await ctx.sidechat.fork({ sessionId: a.id, titlePrefix: '测试侧聊' })
  const side = ctx.agents.get(result.sessionId)
  assert.equal(side.session.header.origin, 'side')
  assert.equal(side.session.header.parentSession, a.id)
  await say(side, 'SECOND-518')
  const advertised = requests.at(-1).tools.map(tool => tool.name)
  for (const name of [
    'send_message',
    'wait_agent',
    'subagent',
    'subagent_fork',
    'interrupt_agent',
    'list_agents',
    'list_subagent_models',
    'team_task_create',
    'team_task_list',
    'team_task_update',
    'team_task_get',
  ]) {
    assert.equal(advertised.includes(name), false, 'side model should not receive ' + name)
    assert.equal(side.ctx.tools.get(name, side), undefined, name)
  }
  assert.ok(a.ctx.tools.get('subagent', a))
  assert.ok(a.ctx.tools.get('subagent_fork', a))
  assert.ok(advertised.includes('session_send_message'))
  assert.ok(advertised.includes('sidechat_relations'))
  console.log('PASS side model omits delegation, parent retains it')
  assert.equal((await post('status', { sessionId: side.id })).side, true)
  console.log('PASS official sidechat fork and independent reply')
  const fork = async id => (await ctx.sessionController.fork({ sessionId: id, atSeq: cut })).sessionId
  const b = await fork(a.id)
  const current = await post('cut', { sessionId: a.id })
  assert.equal(current.git.available, false)
  await post('locate', { sessionId: side.id, childId: b, cwd: current.cwd }, 409)
  await post('locate', { sessionId: a.id, childId: b, cwd: current.cwd, head: 'a'.repeat(40) }, 409)
  const shared = await post('locate', { sessionId: a.id, childId: b, cwd: current.cwd })
  assert.equal(shared.directory, current.cwd)
  assert.equal(ctx.workingDirectory.get(ctx.agents.get(b).session), current.cwd)
  console.log('PASS shared folder branch, non-Git fallback and wrong-source protection')
  const c = await fork(b)
  const list = await post('list', { sessionId: b })
  assert.equal(list.current.parent, a.id)
  assert.equal(list.current.cut, cut)
  assert.equal(list.items.find(row => row.id === c).relation, 'branch')
  assert.equal(list.items.find(row => row.id === side.id).relation, 'sibling')
  assert.equal(list.items.find(row => row.id === side.id).title, '测试侧聊')
  const agent = ctx.agents.get(c)
  const runTool = require('./tool.cjs')
  const rootList = await runTool(ctx, a, 'sidechat_relations', {})
  assert.equal(Object.hasOwn(rootList.current, 'parent'), false)
  assert.ok(rootList.items.some(row => row.id === side.id))
  const answer = await runTool(ctx, agent, 'sidechat_relations', { relation: 'parent' })
  assert.equal(answer.items[0].id, b)
  console.log('PASS correct parent after twice forking the same inherited cut')
  const info = await post('history', { sessionId: c, targetId: side.id, metadataOnly: true })
  assert.equal(info.items, undefined)
  const page = await post('history', { sessionId: c, targetId: side.id, limit: 2 })
  assert.equal(page.items.at(-1).text, 'Echo SECOND-518')
  const before = await post('history', { sessionId: c, targetId: side.id, limit: 2, before: page.before })
  assert.equal(before.items[0].text, 'AFTER-533')
  const earlier = await runTool(ctx, agent, 'sidechat_history', { targetId: b })
  assert.equal(earlier.items.at(-1).text, 'Echo START-203')
  console.log('PASS read-only metadata, inherited boundaries and history pagination')
  const { envelope, independent } = await require('./delivery.cjs')({
    ctx,
    post,
    a,
    side,
    b,
    c,
    create,
    root,
  })
  await require('./busy.cjs')({ ctx, post, a, side, create, say, envelope })
  const models = await post('models', { targetId: independent.id })
  assert.equal(models.models.length, 2)
  const selection = { provider: models.provider, model: 'extended', reasoningEffort: 'high' }
  const args = await envelope(a, independent, 'override-5177')
  await post('send', { ...args, selection: { ...selection, reasoningEffort: 'invalid' } }, 409)
  const beforeModel = independent.model.current()
  await post('send', { ...args, selection })
  await independent.whenIdle()
  assert.equal(requests.at(-1).model, 'extended')
  assert.equal(requests.at(-1).reasoningEffort, 'high')
  assert.deepEqual(independent.model.current(), beforeModel)
  await post('send', await envelope(a, independent, 'normal-5178'))
  await independent.whenIdle()
  assert.equal(requests.at(-1).model, 'demo')
  assert.equal(requests.at(-1).reasoningEffort, undefined)
  console.log('PASS one delivery uses alternate model and effort, then restores recipient route')
  const busy = await create()
  const slow = say(busy, 'SLOW-QUEUE')
  const input = text => llm.createUserMessage({ content: [{ type: 'text', text }], source: { kind: 'user' } })
  const items = ['first', 'middle', 'third'].map(input)
  for (const item of items) busy.followup(item)
  const moving = { sessionId: busy.id, itemId: items[1].id, expected: 'middle' }
  await post('move', { ...moving, expected: 'changed' }, 409)
  const runningCut = await post('cut', { sessionId: busy.id })
  assert.equal(runningCut.running, true)
  await post('cut', { sessionId: busy.id, atSeq: runningCut.seq }, 409)
  const manual = (await ctx.sessionController.fork({ sessionId: busy.id, atSeq: runningCut.seq })).sessionId
  const forked = ctx.agents.get(manual)
  assert.deepEqual(forked.inbox.nextTurn, [])
  const origin = await post('source', { sessionId: manual })
  assert.equal(origin.cut, runningCut.seq)
  assert.equal(origin.parent, busy.id)
  assert.equal(
    (await forked.session.readEvents()).findLast(e => e.type === 'turn/end').data.reason.kind,
    'forked',
  )
  console.log(
    'PASS implicit running fork is closed by the host, inherited queue detached, explicit unfinished cut rejected',
  )
  const moved = await post('move', moving)
  const child = ctx.agents.get(moved.id)
  await post('move', moving, 409)
  await Promise.all([slow, child.whenIdle()])
  const owned = async agent =>
    (await agent.session.readEvents(agent.session.inheritedEventCount))
      .filter(e => e.type === 'user/message' && e.data.source.kind === 'user')
      .map(e => e.data.content[0].text)
  assert.deepEqual(await owned(busy), ['SLOW-QUEUE', 'first', 'third'])
  assert.deepEqual(await owned(child), ['middle'])
  console.log('PASS move one of three queued inputs while the main task runs, preserving order')
  await require('./options.cjs')({ ctx, create, say, post, requests, holdNext, envelope })
  await require('./compaction.cjs')({ ctx, create, say, post })
  await require('./attention.cjs')({ ctx, create, a, say, post })
  await require('./interrupted.cjs')({ ctx, create, post, requests, holdNext, envelope })
  await require('./independent.cjs')({ ctx, create, say, post, requests, holdNext })
  await require('./tree.cjs')({ ctx, create, post, requests, holdNext })
  await require('./references.cjs')({ ctx, create, say, requests })
  const fixture = await require('./lifecycle.cjs')({ ctx, create, say, post, envelope })
  // Model a lost restoration write on shutdown, preserving real route and request events.
  const stopped = await create()
  const original = stopped.model.select
  stopped.model.select = function (value) {
    if (value.model !== 'demo') return original.call(this, value)
  }
  try {
    await post('send', { ...(await envelope(a, stopped, 'route-needs-recovery')), selection })
    await stopped.whenIdle()
    assert.equal(stopped.model.current().model, 'extended')
  } finally {
    stopped.model.select = original
  }
  const missing = await require('./origin.cjs').createFixture({
    ctx,
    post,
    say,
    create,
    requests,
    holdNext,
    envelope,
  })
  return { ...fixture, stopped: stopped.id, missing }
}
