import { AsyncLocalStorage } from 'node:async_hooks'
import { check,requireId } from './api.js'
import { SEND } from './capabilities.js'

const same=(a,b)=>a?.provider===b?.provider && a?.model===b?.model && a?.reasoningEffort===b?.reasoningEffort

export async function choices(ctx,id,signal) {
  const model=ctx.agents.get(requireId(id))?.model.current()??ctx.agentDefaultModel.currentSelection()
  const provider=model?.provider
  check(provider,'收件会话未配置模型。',409)
  const list=await ctx.llm.listModels(provider)
  signal.throwIfAborted()
  const models=await Promise.all(list.map(async row=>{
    try {
      const info=await ctx.llm.resolveModelInfo(provider,row.id,signal)
      return {id:row.id,name:row.name,efforts:info.reasoning?.efforts?.map(({name,id})=>({name,id}))??[]}
    }catch {signal.throwIfAborted();return null}
  }))
  return {provider,models:models.filter(Boolean),current:model}
}

export async function validateModel(ctx,to,choice,signal) {
  if(!choice)return
  const {provider,models}=await choices(ctx,to,signal)
  const entry=models.find(model=>model.id===choice.model)
  check(choice.provider===provider && entry,'模型已变化，请重新选择。',409)
  const effort=choice.reasoningEffort
  check(!effort || entry.efforts.some(e=>e.id===effort),'模型不支持此思考强度。',409)
  const result=await ctx.sessionController.resolveAgent(to)
  check(result.agent?.model?.current()?.provider===provider,'收件方的模型提供方已发生变化。',409)
  const state=await ctx.sessionController.state({sessionId:to},signal)
  check(!state.running && !state.pendingInput.length && !state.queue?.length,'对方正在处理其他任务，暂时无法单独指定模型。',409)
  return {provider,model:entry.id,...(effort?{reasoningEffort:effort}:{})}
}

// Only the explicit owner call carries a route. Capture the ID during the
// official inbox insertion, before the driver can claim it or the RPC returns.
export function installRouting(ctx,manual) {
  const delivery=new AsyncLocalStorage()
  const pending=new Map()
  const turns=new Map()
  ctx.on('tools/execute',(exec,next)=>{
    const route=exec.name===SEND && manual.get(exec.callId)
    if(!route?.selection)return next()
    return delivery.run(route,next)
  })
  ctx.on('agent/inbox/inserted',({agent,message})=>{
    const route=delivery.getStore()
    if(route?.to===agent.id && message.source?.kind==='agent-message' && message.source.senderSessionId===route.from)
      pending.set(message.id,route.selection)
  },{global:true})
  ctx.on('agent/inbox/discarded',({message})=>{pending.delete(message.id)},{global:true})
  function restore(agent) {
    const saved=turns.get(agent)
    if(!saved)return
    turns.delete(agent)
    if(same(agent.model.current(),saved.selection))agent.model.select(saved.previous)
  }
  ctx.on('agent/inbox/claimed',({agent,message,turn})=>{
    const selection=pending.get(message.id)
    pending.delete(message.id)
    if(turns.has(agent) && turns.get(agent).turn!==turn)restore(agent)
    if(!selection || turns.has(agent))return
    const previous=agent.model.current()
    if(!previous || same(previous,selection))return
    agent.model.select(selection)
    turns.set(agent,{turn,previous,selection})
  },{global:true})
  ctx.on('session/event',(session,event)=>{
    if(event.type!=='turn/end' || turns.size===0)return
    const agent=ctx.agents.get(session.id)
    const saved=turns.get(agent)
    // Session publication disallows a reentrant append.
    if(saved && saved.turn===event.data.turn)queueMicrotask(()=>{
      if(turns.get(agent)===saved)restore(agent)
    })
  })
  ctx.effect(()=>()=>{
    for(const [agent] of turns)restore(agent)
    pending.clear()
    delivery.disable()
  },'sidechat-plus: restore temporary model selection')
}
