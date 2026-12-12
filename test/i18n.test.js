import { test } from 'node:test'
import assert from 'node:assert/strict'
import { dictionaries, translator } from '../client/i18n.js'
import { language } from '../lib/language.js'

export function checkCatalog({ zh, en }) {
  assert.deepEqual(Object.keys(en).sort(), Object.keys(zh).sort())
  for (const [id, text] of Object.entries(zh)) {
    assert.ok(text.trim() && en[id].trim(), id)
    assert.doesNotMatch(en[id], /\p{Script=Han}/u, id)
    const vars = s => [...s.matchAll(/\{(\w+)\}/g)].map(m => m[1]).sort()
    assert.deepEqual(vars(text), vars(en[id]), id)
  }
}

test('supported UI locales have identical message keys and parameters', () => {
  checkCatalog(dictionaries)
  assert.equal(language('zh-Hans'), 'zh')
  assert.equal(language('en-GB'), 'en')
  assert.equal(language('de'), 'en')
  const en = translator({ locale: { getSnapshot: () => ({ active: 'en' }) } })
  assert.equal(en('close.confirm', { title: '{hello} $& 例' }), 'Close “{hello} $& 例”?')
  assert.equal(translator()('close.confirm', { title: 'Demo' }), '关闭“Demo”？')
})
