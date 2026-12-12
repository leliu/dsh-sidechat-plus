import { test } from 'node:test'
import assert from 'node:assert/strict'
import { dictionaries, translator } from '../client/i18n.js'
import { messages, withLanguage, forTool, t } from '../lib/i18n.js'
import { apiRoute, requireId } from '../lib/api.js'
import setupLocale from '../setup/i18n.cjs'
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
  checkCatalog(messages)
  checkCatalog(setupLocale.dictionaries)
  assert.equal(language('zh-Hans'), 'zh')
  assert.equal(language('en-GB'), 'en')
  assert.equal(language('de'), 'en')
  const en = translator({ locale: { getSnapshot: () => ({ active: 'en' }) } })
  assert.equal(en('close.confirm', { title: '{hello} $& 例' }), 'Close “{hello} $& 例”?')
  assert.equal(translator()('close.confirm', { title: 'Demo' }), '关闭“Demo”？')
})

test('simultaneous owner requests and host tools never leak language into one another', async () => {
  let release
  const first = new Promise(resolve => {
    release = resolve
  })
  const route = apiRoute(
    {
      fail: async ({ wait }) => {
        if (wait) await first
        else release()
        requireId('')
      },
    },
    { warn() {} },
  )
  const request = async (tag, wait = false) => {
    const res = await route.fetch(
      new Request('http://localhost' + route.path, {
        method: 'POST',
        headers: {
          'x-sidechat-plus': '1',
          'content-type': 'application/json',
          ...(tag ? { 'x-sidechat-plus-language': tag } : {}),
        },
        body: JSON.stringify({ op: 'fail', wait }),
      }),
    )
    assert.equal(res.status, 400)
    const data = await res.json()
    assert.deepEqual(data.translations, { zh: '会话编号无效', en: 'Invalid session ID.' })
    return data.error
  }
  assert.deepEqual(await Promise.all([request('en-US', true), request('zh-Hans')]), [
    'Invalid session ID.',
    '会话编号无效',
  ])
  assert.equal(await request(), '会话编号无效')
  const ctx = {
    get: () => ({
      describe: opts => {
        assert.equal(opts.redactSecrets, true)
        return [{ ns: 'locale', value: { preference: 'en' } }]
      },
    }),
  }
  assert.equal(
    forTool(ctx, () => t('queue.title')),
    'Side conversation',
  )
  assert.equal(
    withLanguage('zh', () => forTool(ctx, () => t('queue.title'))),
    '侧边对话',
  )
  assert.equal(t('queue.title'), '侧边对话')
})

test('translated worktree and delivery checks preserve paths, scope and failure status', async () => {
  const { project } = await import('../lib/git.js')
  const { validateEnvelope } = await import('../lib/delivery.js')
  await withLanguage('en', async () => {
    assert.match((await project({ remote: true })).reason, /remote host/)
    assert.equal(
      t('tree.changed', { path: '/目录/{name}' }),
      'The worktree changed. Check /目录/{name}. It won’t be overwritten or recreated.',
    )
    const rows = new Map([
      ['a', { id: 'a', cwd: '/one' }],
      ['b', { id: 'b', cwd: '/two' }],
    ])
    assert.throws(
      () => validateEnvelope(rows, { sessionId: 'a', targetId: 'b', expected: { cwd: '/two' }, text: 'hi' }),
      e => e.status === 403 && e.message === 'Confirm sending to another folder.',
    )
  })
})
