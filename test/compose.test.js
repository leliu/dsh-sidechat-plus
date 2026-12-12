import { test } from 'node:test'
import assert from 'node:assert/strict'
import { appendFiles, combine, selectedText, MAX_BYTES, sizeOf } from '../client/compose.js'
import { validateEnvelope } from '../lib/delivery.js'

test('UTF-8 files, code blocks, spreadsheets and an existing draft retain content and order', async () => {
  const table = '甲,乙\n一,二\n'
  const code = '\x60\x60\x60js\nconsole.log("✓")\n\x60\x60\x60'
  const next = await appendFiles('原草稿', [new File([table], '表.csv'), new File([code], 'code.md')])
  assert.equal(next, '原草稿\n\n〔文本文件 表.csv〕\n' + table + '\n\n〔文本文件 code.md〕\n' + code)
  assert.equal(sizeOf(next), Buffer.byteLength(next))
  const block = selectedText(
    [
      { seq: 11, text: code, role: 'answer' },
      { seq: 1, text: table, role: 'user' },
    ],
    '侧聊',
    { user: '用户', answer: '助手' },
  )
  assert.equal(
    combine('原稿', block),
    '原稿\n\n〔侧聊 · 用户 #1〕\n' + table + '\n\n〔侧聊 · 助手 #11〕\n' + code,
  )
  assert.throws(() => selectedText([{ text: 'partial', nextOffset: 3 }], 'source', {}), /完整/)
})
test('binary data and oversized input are rejected without silently sending partial content', async () => {
  for (const f of [
    new File(['image'], 'a.png', { type: 'image/png' }),
    new File([new Uint8Array([0, 1])], 'nul'),
    new File([new Uint8Array([255])], 'bad'),
  ])
    await assert.rejects(appendFiles('text', [f]), /只支持文字/)
  await assert.rejects(appendFiles('😊'.repeat(MAX_BYTES / 4), [new File(['a'], 'a')]), /256 KiB/)
  const rows = new Map([
    ['a', { id: 'a', cwd: 'x' }],
    ['b', { id: 'b', cwd: 'x', title: 'b' }],
  ])
  const args = {
    sessionId: 'a',
    targetId: 'b',
    text: '😊'.repeat(MAX_BYTES / 4),
    expected: { title: 'b', cwd: 'x' },
  }
  assert.equal(validateEnvelope(rows, args).to.id, 'b')
  assert.throws(() => validateEnvelope(rows, { ...args, text: args.text + 'a' }), /256 KiB/)
  rows.get('b').host = 'elsewhere'
  assert.throws(() => validateEnvelope(rows, { ...args, confirmFolder: true }), /重新选择/)
})

test('English headings preserve file names and content literally', async () => {
  const { translator } = await import('../client/i18n.js')
  const en = translator({ locale: { getSnapshot: () => ({ active: 'en' }) } })
  assert.equal(
    await appendFiles('hello', [new File(['正文 $&'], '测试.txt')], en),
    'hello\n\n[Text file 测试.txt]\n正文 $&',
  )
  await assert.rejects(appendFiles('', [new File(['x'], 'x.jpg', { type: 'image/jpeg' })], en), /text only/)
})
