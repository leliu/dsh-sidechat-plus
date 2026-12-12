export const MAX_BYTES = 256 * 1024
export const sizeOf = text => new TextEncoder().encode(text).length
const tooLarge = '内容超过 256 KiB，请分段发送。没有截断或发送文字。'
const binary = '官方会话来信只支持文字。可以填写收件方能访问的文件路径，或在目标会话上传附件。'

export function combine(first, second) {
  return first ? first + '\n\n' + second : second
}
export function selectedText(items, source, labels) {
  return [...items]
    .sort((a, b) => a.seq - b.seq)
    .map(item => {
      if (item.nextOffset != null || !item.text) throw Error('请先读完整条消息。')
      return '〔' + source + ' · ' + labels[item.role] + ' #' + item.seq + '〕\n' + item.text
    })
    .join('\n\n')
}

export async function appendFiles(draft, files) {
  let size = sizeOf(draft)
  let next = draft
  for (const f of files) {
    if (f.size + size > MAX_BYTES) throw Error(tooLarge)
    if (/^(image|audio|video)\//i.test(f.type)) throw Error(binary)
    const bytes = await f.arrayBuffer()
    let text
    try {
      text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
    } catch {
      throw Error(binary)
    }
    if (text.includes('\0')) throw Error(binary)
    const name = f.name.replace(/[\n\r\0]/g, ' ')
    next = combine(next, '〔文本文件 ' + name + '〕\n' + text)
    size = sizeOf(next)
    if (size > MAX_BYTES) throw Error(tooLarge)
  }
  return next
}
