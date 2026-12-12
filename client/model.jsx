import { useFeedback } from './feedback.js'
import React, { useEffect, useState } from 'react'
import { useText } from './i18n.js'
import { api } from './api.js'

export function ModelChoice({ ctx, row, value, change, disabled }) {
  const t = useText(ctx)
  const [load, setLoad] = useState(0)
  const [models, setModels] = useState()
  const [error, setError] = useFeedback()
  useEffect(() => {
    if (!load) return
    const abort = new AbortController()
    setError('')
    api(ctx, 'models', { targetId: row.id }, abort.signal)
      .then(result => {
        if (!abort.signal.aborted) setModels(result)
      })
      .catch(e => {
        if (!abort.signal.aborted) setError(e)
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
        title={row.running ? t('model.busy') : t('model.tooltip')}
        onClick={() => setLoad(1)}
      >
        {t('model.trigger')}
      </button>
    )
  if (error)
    return (
      <div className="scp-error">
        {error}
        <button onClick={() => setLoad(load + 1)}>{t('common.retry')}</button>
      </div>
    )
  if (!models) return <div className="scp-muted">{t('model.loading')}</div>
  return (
    <div className="scp-model">
      <label>
        {t('model.label')}
        <select
          aria-label={t('model.label')}
          disabled={disabled}
          value={value?.model ?? ''}
          onChange={e =>
            change(e.target.value ? { model: e.target.value, provider: models.provider } : undefined)
          }
        >
          <option value="">{t('model.keep')}</option>
          {models.models.map(m => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </select>
      </label>
      {selected?.efforts?.length > 0 && (
        <label>
          {t('model.effort')}
          <select
            aria-label={t('model.effort')}
            disabled={disabled}
            value={value.reasoningEffort ?? ''}
            onChange={e => change({ ...value, reasoningEffort: e.target.value || undefined })}
          >
            <option value="">{t('model.default')}</option>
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
