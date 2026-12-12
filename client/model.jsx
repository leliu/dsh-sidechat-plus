import React, { useEffect, useState } from 'react'
import { api } from './api.js'

export function ModelChoice({ row, value, change, disabled }) {
  const [load, setLoad] = useState(0)
  const [models, setModels] = useState()
  const [error, setError] = useState('')
  useEffect(() => {
    if (!load) return
    const abort = new AbortController()
    setError('')
    api('models', { targetId: row.id }, abort.signal)
      .then(result => {
        if (!abort.signal.aborted) setModels(result)
      })
      .catch(e => {
        if (!abort.signal.aborted) setError(e.message)
      })
    return () => abort.abort()
  }, [load, row.id])
  const selected = models?.models.find(item => item.id === value?.model)
  if (!load)
    return (
      <button
        type="button"
        className="scp-custom"
        disabled={disabled || row.running}
        title={row.running ? '对方正在运行，请先使用其当前设置。' : '为这次消息单独指定模型和思考强度'}
        onClick={() => setLoad(1)}
      >
        沿用收件方模型 ▾
      </button>
    )
  if (error)
    return (
      <div className="scp-error">
        {error}
        <button onClick={() => setLoad(load + 1)}>重试</button>
      </div>
    )
  if (!models) return <div className="scp-muted">正在读取可用模型…</div>
  return (
    <div className="scp-model">
      <label>
        本轮模型
        <select
          aria-label="本轮模型"
          disabled={disabled}
          value={value?.model ?? ''}
          onChange={e =>
            change(e.target.value ? { model: e.target.value, provider: models.provider } : undefined)
          }
        >
          <option value="">沿用收件方设置</option>
          {models.models.map(m => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </label>
      {selected?.efforts?.length > 0 && (
        <label>
          思考强度
          <select
            aria-label="思考强度"
            disabled={disabled}
            value={value.reasoningEffort ?? ''}
            onChange={e => change({ ...value, reasoningEffort: e.target.value || undefined })}
          >
            <option value="">模型默认</option>
            {selected.efforts.map(e => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  )
}
