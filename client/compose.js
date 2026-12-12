import { problem } from './feedback.js'
import { translator } from './i18n.js'
export const MAX_BYTES = 256 * 1024
export const sizeOf = text => new TextEncoder().encode(text).length
export function combine(first, second) {
  return first ? first + '\n\n' + second : second
}
export function selectedText(items, source, labels, t = translator()) {
  return [...items]
    .sort((a, b) => a.seq - b.seq)
    .map(item => {
      if (item.nextOffset != null || !item.text) throw problem(t, 'compose.incomplete')
      return t('compose.quote', { source, role: labels[item.role], number: item.seq }) + '\n' + item.text
    })
    .join('\n\n')
}

export async function appendFiles(draft, files, t = translator()) {
  let size = sizeOf(draft)
  let next = draft
  for (const f of files) {
    if (f.size + size > MAX_BYTES) throw problem(t, 'compose.large')
    if (/^(image|audio|video)\//i.test(f.type)) throw problem(t, 'compose.binary')
    const bytes = await f.arrayBuffer()
    let text
    try {
      text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    } catch {
      throw problem(t, 'compose.binary')
    }
    if (text.includes('\0')) throw problem(t, 'compose.binary')
    const name = f.name.replace(/[\n\r\0]/g, ' ')
    next = combine(next, t('compose.file', { name }) + '\n' + text)
    size = sizeOf(next)
    if (size > MAX_BYTES) throw problem(t, 'compose.large')
  }
  return next
}
