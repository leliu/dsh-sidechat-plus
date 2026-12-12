// The client and host agree on two supported languages. A missing header
// keeps older Chinese clients working. Harness falls back to English.
export function language(tag) {
  return !tag || /^zh(?:[-_]|$)/i.test(tag) ? 'zh' : 'en'
}

export function format(template, values) {
  return template.replace(/\{(\w+)\}/g, (token, key) =>
    Object.hasOwn(values ?? {}, key) ? String(values[key]) : token,
  )
}
