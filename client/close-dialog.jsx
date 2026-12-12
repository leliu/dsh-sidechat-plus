import React, { useEffect, useRef, useState } from 'react'
import { askBeforeClose, asksBeforeClose } from './close.js'

export function ClosePreference() {
  const [enabled, set] = useState(asksBeforeClose)
  return (
    <label>
      <input
        type="checkbox"
        checked={enabled}
        onChange={e => {
          set(e.target.checked)
          askBeforeClose(e.target.checked)
        }}
      />{' '}
      关闭临时、有草稿或正在运行的侧聊前询问
    </label>
  )
}

export function CloseDialog({ target, close }) {
  const ref = useRef(null)
  const [skip, setSkip] = useState(false)
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog ref={ref} className="scp-modal scp-small" aria-label="关闭侧边对话" onCancel={close}>
      <header>
        <strong>关闭“{target.title}”？</strong>
      </header>
      <div className="scp-body">
        {target.running ? (
          <p>关闭标签后仍会在后台运行，可从会话面板重新打开。</p>
        ) : target.temporary ? (
          <p>没有发过消息的临时侧聊会自动归档。可在“已归档”中恢复。</p>
        ) : (
          <p>之后可以从来源会话重新打开。</p>
        )}
        {target.draft && <p className="scp-error">还有未发送的草稿。关闭可能丢失草稿或附件。</p>}
        <label>
          <input type="checkbox" checked={skip} onChange={e => setSkip(e.target.checked)} /> 不再询问
        </label>
        <div className="scp-foot">
          <button onClick={close}>取消</button>
          <button
            className="scp-primary"
            onClick={() => {
              if (skip) askBeforeClose(false)
              target.finish()
              close()
            }}
          >
            关闭侧聊
          </button>
        </div>
      </div>
    </dialog>
  )
}
