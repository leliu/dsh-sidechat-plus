import { useSyncExternalStore } from 'react'
import { format, language } from '../lib/language.js'
import zh from './locales/zh.json' with { type: 'json' }
import en from './locales/en.json' with { type: 'json' }

export const namespace = 'sidechat-plus'
export const dictionaries = { zh, en }

export function localeOf(ctx) {
  return language(ctx?.locale?.getSnapshot().active)
}

// No module-global language. A different window can be using another locale.
export function translator(ctx) {
  return (
    ctx?.locale?.bind?.(namespace) ??
    ((key, values) => format(dictionaries[localeOf(ctx)][key] ?? key, values))
  )
}

export function useText(ctx) {
  const service = ctx.locale
  useSyncExternalStore(
    cb => service.subscribe(cb),
    () => service.getSnapshot(),
  )
  return translator(ctx)
}
