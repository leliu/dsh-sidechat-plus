import React, {useState} from 'react'

export function Fork({ctx,target,close,lock}) {
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  const create=async()=>{
    if(lock.current)return
    lock.current=true
    setBusy(true)
    setError('')
    try{
      const child=await ctx.uiWorkspace.forkSession(target.sessionId,undefined,{atSeq:target.seq,allowMigration:false})
      ctx.uiWorkspace.openSession(child)
      lock.current=false
      close()
    }catch(e){
      setError(e.rpcError?.code==='session/fork-unavailable'?'还没有可分支的已完成轮次。':'创建分支未完成，请检查来源会话后重试。')
    }finally{lock.current=false;setBusy(false)}
  }
  return <section>
    <h3 className="scp-title">创建分支</h3>
    <p>{target.seq==null?'从最近已完成的轮次继续。':'从选定回答继续，截止事件 #'+target.seq+'。'}新会话有独立的消息记录。</p>
    <p className="scp-muted">在当前目录继续时，两边修改的是同一批文件。</p>
    {error && <p role="alert" className="scp-error">{error}</p>}
    <div className="scp-foot">
      <button disabled={busy} onClick={close}>取消</button>
      <button disabled={busy} className="scp-primary" onClick={create}>{busy?'创建中…':'在当前目录分支'}</button>
    </div>
  </section>
}
