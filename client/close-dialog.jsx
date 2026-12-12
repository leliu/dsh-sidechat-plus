import React, { useEffect, useRef, useState } from 'react'
import { useText } from './i18n.js'
import { askBeforeClose, asksBeforeClose } from './close.js'

export function ClosePreference({ ctx }) {
  const t = useText(ctx)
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
      {t('close.preference')}
    </label>
  )
}

export function CloseDialog({ ctx, target, close }) {
  const t = useText(ctx)
  const ref = useRef(null)
  const [skip, setSkip] = useState(false)
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    return () => dialog.close()
  }, [])
  return (
    <dialog ref={ref} className="scp-modal scp-small" aria-label={t('close.label')} onCancel={close}>
      <header>
        <strong>{t('close.confirm', { title: target.title })}</strong>
      </header>
      <div className="scp-body">
        {target.running ? (
          <p>{t('close.running')}</p>
        ) : target.temporary ? (
          <p>{t('close.temporary')}</p>
        ) : (
          <p>{t('close.later')}</p>
        )}
        {target.draft && <p className="scp-error">{t('close.draft')}</p>}
        <label>
          <input type="checkbox" checked={skip} onChange={e => setSkip(e.target.checked)} /> {t('close.skip')}
        </label>
        <div className="scp-foot">
          <button onClick={close}>{t('common.cancel')}</button>
          <button
            className="scp-primary"
            onClick={() => {
              if (skip) askBeforeClose(false)
              target.finish()
              close()
            }}
          >
            {t('close.action')}
          </button>
        </div>
      </div>
    </dialog>
  )
}
