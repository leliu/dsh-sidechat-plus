'use strict'
// Both the source checkout and the standalone macOS kit ship these two files.
const dictionaries = { zh: require('./locales/zh.json'), en: require('./locales/en.json') }
function locale(env) {
  const tag =
    env.DSH_PLUS_LANG ||
    env.LC_ALL ||
    env.LC_MESSAGES ||
    env.LANG ||
    Intl.DateTimeFormat().resolvedOptions().locale
  return /^zh(?:[-_.]|$)/i.test(tag) ? 'zh' : 'en'
}
function translate(language, key, values) {
  const text = dictionaries[language][key]
  if (!text) throw new Error('Missing installer message ' + key)
  return text.replace(/\{(\w+)\}/g, (token, name) =>
    Object.hasOwn(values ?? {}, name) ? String(values[name]) : token,
  )
}
const t = (key, values) => translate(locale(process.env), key, values)
module.exports = { locale, dictionaries, translate, t }
