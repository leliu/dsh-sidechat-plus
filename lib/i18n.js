import { AsyncLocalStorage } from 'node:async_hooks'
import { format, language } from './language.js'
import zh from './locales/zh.json' with { type: 'json' }
import en from './locales/en.json' with { type: 'json' }

export const messages = { zh, en }
const requestLocale = new AsyncLocalStorage()

export function withLanguage(tag, fn) {
  return requestLocale.run(language(tag), fn)
}

// Tool invocations outside the owner's HTTP request use the host's locale.
// Never write a browser preference or share the last visitor's language.
export function forTool(ctx, fn) {
  if (requestLocale.getStore()) return fn()
  let preference
  try {
    preference = ctx
      .get('settings')
      ?.describe({ redactSecrets: true })
      .find(entry => entry.ns === 'locale')?.value?.preference
  } catch {
    // Settings may be unavailable during profile startup.
  }
  return withLanguage(preference ?? Intl.DateTimeFormat().resolvedOptions().locale, fn)
}

export function t(key, values) {
  const locale = requestLocale.getStore() ?? 'zh'
  return format(messages[locale][key] ?? key, values)
}

// Only plugin diagnostics cross the API in two languages. User content, model
// output and paths remain opaque. Existing clients keep the plain string.
export function diagnostic(key, values) {
  return { zh: format(messages.zh[key], values), en: format(messages.en[key], values) }
}

export function currentText(text) {
  return typeof text === 'string' ? text : text[requestLocale.getStore() ?? 'zh']
}
