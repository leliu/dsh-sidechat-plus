import React, {useEffect,useState} from 'react'
import { api } from './api.js'

export function Fork({ctx,target,close,lock}) {
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const [info,setInfo]=useState()
  const [load,retry]=useState(0)
  useEffect(()=>{
    const abort=new AbortController()
    setError('')
    api('cut',{sessionId:target.sessionId,atSeq:target.seq},abort.signal).then(setInfo)
      .catch(e=>{if(!abort.signal.aborted)setError(e.message)})
    return ()=>abort.abort()
  },[target,load])
  const create=async()=>{
    if(lock.current)return
    lock.current=true
    setBusy(true)
    setError('')
    try{
      const child=await ctx.uiWorkspace.forkSession(target.sessionId,undefined,{atSeq:info.seq,allowMigration:false})
      ctx.uiWorkspace.openSession(child)
      lock.current=false
      close()
    }catch(e){
      setError(e.rpcError?.code==='session/fork-unavailable'?'还没有可分支的已完成轮次。':'创建分支未完成，请检查来源会话后重试。')
    }finally{lock.current=false;setBusy(false)}
  }
  return <section>
    <h3 className="scp-title">创建分支</h3>
    {!info && !error && <p>正在检查分支位置…</p>}
    {info && <p>{info.running?'保留主聊已记录的进展，进行中的任务仍留在原会话。':'从已结束的轮次继续。'}新会话从事件 #{info.seq} 开始独立记录。</p>}
    <p className="scp-muted">在当前目录继续时，两边修改的是同一批文件。</p>
    {error && <p role="alert" className="scp-error">{error}{!info && <button onClick={()=>retry(load+1)}>重试</button>}</p>}
    <div className="scp-foot">
      <button disabled={busy} onClick={close}>取消</button>
      <button disabled={busy||!info} className="scp-primary" onClick={create}>{busy?'创建中…':'在当前目录分支'}</button>
    </div>
  </section>
}
