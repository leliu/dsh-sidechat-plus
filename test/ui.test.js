// Component tests for the published bundle. No browser or Desktop window.
// The test host supplies only the public client slots consumed by this plugin.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { readFile } from 'node:fs/promises'
import { setTimeout as tick } from 'node:timers/promises'
import { JSDOM } from 'jsdom'
import React, { act, createElement as el } from 'react'

const html = new JSDOM('<!doctype html><body><div id="test"></div></body>', {
  url: 'https://desktop.invalid',
})
const { window } = html
const { document } = window
Object.assign(globalThis, {
  window,
  document,
  localStorage: window.localStorage,
  IS_REACT_ACT_ENVIRONMENT: true,
})
window.HTMLDialogElement.prototype.showModal = function () {
  this.open = true
}
window.HTMLDialogElement.prototype.close = function () {
  this.open = false
}
const { createRoot } = await import('react-dom/client')
const require = createRequire(import.meta.url)
const DesktopLocale = process.versions.electron ? require('./desktop/locale.cjs')(window) : undefined
let plugin
window.__ModuleLoader__ = {
  load({ factory, id }) {
    assert.equal(id, 'dsh-sidechat-plus')
    plugin = factory(require)
  },
}
await import('../dist/client.js')
const manifest = JSON.parse(await readFile(new URL('../package.json', import.meta.url)))
const mockStore = value => ({ subscribe: () => () => {}, getSnapshot: () => value })
const tab = { kind: 'sidechat', id: 'tab1', contentId: 'dsh-resource://sidechat/session/s' }
const find = label => {
  const element = [...document.querySelectorAll('button,select,input')].find(
    x => x.getAttribute('aria-label') === label || x.textContent === label,
  )
  assert.ok(element, 'Missing control ' + label)
  return element
}
const click = async label =>
  act(async () => {
    find(label).click()
    await tick(1)
  })
const change = async (label, value) =>
  act(async () => {
    const item = find(label)
    item.value = value
    item.dispatchEvent(new window.Event('change', { bubbles: true }))
  })
async function start(t, handlers = {}) {
  const slots = new Map(),
    commands = new Map(),
    shortcuts = new Map(),
    cleanups = []
  const opened = [],
    closed = [],
    posts = [],
    forks = [],
    quotes = []
  const archivedSessionIds = []
  const summaries = {
    byId: {
      a: { id: 'a', displayTitle: '来源' },
      b: { id: 'b' },
      s: { id: 's', parentId: 'a', origin: 'side', displayTitle: '侧聊' },
    },
    projectionsBySession: { a: { values: { sideConversations: [] } } },
  }
  const register = (map, id, value) => {
    assert.ok(!map.has(id), id)
    map.set(id, value)
    return () => map.delete(id)
  }
  let snapshot = { active: 'zh' }
  const watchers = new Set()
  const dictionaries = new Map()
  const ctx = {
    locale: {
      register: (name, dicts) => register(dictionaries, name, dicts),
      bind: name => (key, values) => {
        const text = dictionaries.get(name)[snapshot.active][key]
        assert.ok(text, 'Missing translation ' + key)
        return text.replace(/\{(\w+)\}/g, (_match, param) => values[param])
      },
      subscribe(listener) {
        watchers.add(listener)
        return () => watchers.delete(listener)
      },
      getSnapshot: () => snapshot,
      setLocale(active) {
        snapshot = { active }
        for (const listener of watchers) listener()
      },
    },
    effect: fn => {
      cleanups.push(fn())
    },
    slots: {
      inject: (_, fn) => fn(),
      register: (options, view) => register(slots, options.id.split('.').at(-1), view),
    },
    shortcuts: { catalog: mockStore([]), register: cmd => register(shortcuts, cmd.id, cmd) },
    inputTriggers: { registerSource: () => () => {} },
    commandUi: { register: cmd => register(commands, cmd.name, cmd) },
    workspaces: { list: mockStore({ archivedSessionIds }) },
    sessions: { list: mockStore(summaries), scope: id => ({ id }), binding: id => ({ ctx: { id } }) },
    sidebarRight: {
      mounted: mockStore('a'),
      tabsIn: () => [tab],
      closeIn: (_, id) => closed.push(id),
      isFullscreen: () => false,
      openResourceIn: (_, address) => opened.push(address),
    },
    conversation: {
      input: {
        for: () => ({
          state: mockStore({ draft: '未提交' }),
          insertQuote: text => {
            quotes.push(text)
            return true
          },
        }),
      },
    },
    uiWorkspace: {
      openSession: id => opened.push(id),
      forkSession: async (_, created, options) => {
        forks.push(options)
        created('b')
        return 'b'
      },
    },
    get: name =>
      name === 'uiSession.sessionStatus' ? mockStore(new Map([['s', { completionUnread: true }]])) : {},
  }
  if (DesktopLocale)
    ctx.locale = new DesktopLocale({ emit() {} }, undefined, { languages: ['zh-CN'], preference: null })
  const defaults = {
    status: () => ({ side: true, send: true, query: true, fork: true }),
    source: () => ({ parent: 'a', cut: 13 }),
  }
  globalThis.fetch = async (url, options) => {
    assert.equal(url, '/api/sidechat-plus')
    assert.equal(options.headers['x-sidechat-plus-language'], ctx.locale.getSnapshot().active)
    const req = JSON.parse(options.body)
    posts.push(req)
    const handler = handlers[req.op] ?? defaults[req.op]
    assert.ok(handler, 'Missing handler ' + req.op)
    const value = await handler(req)
    return value instanceof Error
      ? Response.json({ error: value.message, translations: value.translations }, { status: 409 })
      : Response.json({ ok: true, value })
  }
  window.localStorage.clear()
  plugin.apply(ctx)
  const root = createRoot(document.getElementById('test'))
  t.after(async () => {
    await act(() => root.unmount())
    cleanups.reverse().forEach(fn => fn())
    if (DesktopLocale) assert.equal(ctx.locale.bind('sidechat-plus')('panel.title'), 'panel.title')
    assert.equal(document.querySelectorAll('style').length, 0)
    assert.equal(slots.size + commands.size + shortcuts.size + dictionaries.size + watchers.size, 0)
  })
  const props = {
    sessionId: 'a',
    messageId: 'msg',
    useSessions: fn => fn(summaries),
    useWorkspaces: fn => fn({ archivedSessionIds }),
    useChat: fn =>
      fn({
        nodes: new Map([
          [
            1,
            {
              kind: 'turn-tail',
              data: {
                seq: 13,
                closing: { finalNode: { messageId: 'msg' }, blocks: [{ kind: 'text', text: '答复内容' }] },
              },
            },
          ],
        ]),
      }),
  }
  await act(() =>
    root.render(
      el(
        React.Fragment,
        null,
        el(slots.get('panel')),
        el(slots.get('open'), props),
        el(slots.get('origin'), { ...props, sessionId: 'b' }),
        el(slots.get('reply'), props),
        el(slots.get('choose-fork'), props),
      ),
    ),
  )
  return { ctx, commands, shortcuts, opened, closed, forks, posts, quotes }
}

test('published loader attaches one set of controls, marks one unseen sibling and confirms a temporary draft', async t => {
  const { commands, shortcuts, ctx, closed, opened } = await start(t)
  assert.equal(manifest.name, 'dsh-sidechat-plus')
  assert.deepEqual([...commands.keys()], ['fork', 'sideplus'])
  assert.equal(shortcuts.size, 2)
  find('会话关系与交接 · 1 个侧聊未读')
  ctx.sidebarRight.mounted = mockStore('b')
  await click('返回来源')
  assert.deepEqual(opened, ['a'])
  await act(() => ctx.sidebarRight.closeIn('a', tab.id))
  assert.match(document.body.textContent, /未发送的草稿/)
  await click('取消')
  assert.deepEqual(closed, [])
  await act(() => ctx.sidebarRight.closeIn('a', tab.id))
  await act(() => document.querySelector('dialog input').click())
  await click('关闭侧聊')
  await act(() => ctx.sidebarRight.closeIn('a', tab.id))
  assert.deepEqual(closed, [tab.id, tab.id])
})

test('history action points at the selected completed turn, retries reuse the already published native child', async t => {
  let first = true
  const { forks, opened, posts } = await start(t, {
    cut: req => ({ seq: req.atSeq, cwd: '/repo', git: { available: true, head: 'abc123', dirty: true } }),
    locate: () => {
      if (first) {
        first = false
        return new Error('暂不可用')
      }
      return { directory: '/tree' }
    },
  })
  await click('选择分支目录')
  await act(() => document.querySelector('.scp-project input').click())
  await click('在新工作树分支')
  assert.match(document.body.textContent, /重试不会重复创建/)
  assert.equal(opened.length, 0)
  await click('重试独立工作树')
  assert.deepEqual(forks, [{ atSeq: 13, allowMigration: false }])
  assert.deepEqual(
    posts.filter(p => p.op === 'locate').map(p => [p.childId, p.head, p.copy]),
    [
      ['b', 'abc123', true],
      ['b', 'abc123', true],
    ],
  )
  assert.deepEqual(opened, ['b'])
})
const row = { id: 's', kind: 'side', relation: 'side', cwd: '/repo', title: '侧聊', parent: 'a' }
const list = () => ({
  current: { id: 'a', title: '来源' },
  items: [row],
  nextCursor: null,
  total: 1,
  start: 0,
})
const history = () => ({
  items: [
    { text: '表格内容', role: 'user', seq: 1, attachments: [] },
    { text: '回复', role: 'assistant', seq: 2, attachments: [] },
  ],
})
test('forwarding allows multiple selected messages, a per-turn model choice and one explicit send', async t => {
  const { posts } = await start(t, {
    list,
    history,
    models: () => ({
      provider: 'test',
      models: [{ name: 'Flash', id: 'flash', efforts: [{ name: '高', id: 'high' }] }],
    }),
    send: () => ({ messageId: 'message-123' }),
  })
  await click('转发到会话')
  await act(() => tick(5))
  await click('交接')
  await click('选择消息 2')
  await click('选择消息 1')
  await click('转发所选')
  await act(() => tick(5))
  await click('交接')
  await click('沿用收件方模型 ▾')
  await change('本轮模型', 'flash')
  await change('思考强度', 'high')
  assert.equal(
    posts.some(p => p.op === 'send'),
    false,
  )
  await click('确认发送')
  const sent = posts.filter(p => p.op === 'send')
  assert.equal(sent.length, 1)
  assert.equal(sent[0].targetId, 's')
  assert.deepEqual(sent[0].selection, { provider: 'test', model: 'flash', reasoningEffort: 'high' })
  assert.match(sent[0].text, /答复内容.*表格内容.*回复/s)
  assert.match(document.body.textContent, /已投递/)
})
test('quoting a reply uses the existing composer, never dispatches a message', async t => {
  const { posts, quotes } = await start(t, { list, history })
  await click('会话关系与交接 · 1 个侧聊未读')
  await act(() => tick(5))
  await click('交接')
  await click('引用到当前草稿')
  assert.deepEqual(quotes, ['回复'])
  assert.equal(
    posts.some(p => p.op === 'send'),
    false,
  )
  assert.equal(document.querySelector('dialog'), null)
})

test('a disconnected panel reconnects in place without losing the selected text', async t => {
  let disconnected = true
  await start(t, {
    list,
    history,
    status: () => {
      if (disconnected) {
        disconnected = false
        throw new TypeError('Network error')
      }
      return { side: true, send: true, query: true, fork: true }
    },
  })
  await click('转发到会话')
  assert.match(document.body.textContent, /暂时无法连接/)
  await click('重新连接')
  await act(() => tick(8))
  await click('交接')
  assert.equal(document.querySelector('textarea').value, '答复内容')
})
test('an unconfirmed send can inspect mail then replay the exact request ID and draft', async t => {
  let attempts = 0
  const { posts } = await start(t, {
    list,
    history,
    receipts: () => ({ items: [], total: 0, nextCursor: null }),
    send: () => {
      if (++attempts === 1) throw new TypeError('network response lost')
      return { messageId: 'same-delivery-1234', duplicate: true }
    },
  })
  await click('转发到会话')
  await act(() => tick(8))
  await click('交接')
  await click('确认发送')
  assert.match(document.body.textContent, /未能确认投递结果/)
  assert.equal(document.querySelector('textarea').value, '答复内容')
  await click('核对收发记录')
  await click('‹ 返回未确认的投递')
  assert.equal(document.querySelector('textarea').value, '答复内容')
  await click('确认发送')
  const sent = posts.filter(p => p.op === 'send')
  assert.equal(sent.length, 2)
  assert.deepEqual(sent[0], sent[1])
  assert.match(document.body.textContent, /已投递/)
})

test('Harness locale changes update shortcuts, commands and a mounted confirmation without rewriting titles', async t => {
  const { commands, shortcuts, ctx, closed } = await start(t)
  assert.ok(plugin.inject.includes('locale'))
  assert.ok(manifest.dsh.client.inject.includes('@deepseek-ai/dsh-client-locale'))
  assert.equal(commands.get('sideplus').label(), '会话增强')
  await act(() => ctx.sidebarRight.closeIn('a', tab.id))
  const dialog = document.querySelector('dialog')
  assert.match(dialog.textContent, /关闭“侧聊”/)
  await act(() => ctx.locale.setLocale('en'))
  assert.equal(commands.get('sideplus').label(), 'SideChat Plus')
  assert.equal(commands.get('fork').label(), 'Branch conversation')
  assert.match(shortcuts.get('sidechat-plus.toggle-input').label(), /Switch between/)
  assert.equal(document.querySelector('dialog'), dialog)
  assert.match(dialog.textContent, /Close “侧聊”/)
  assert.match(dialog.textContent, /unsent draft/)
  find('Conversations and handoff · 1 unread side conversation')
  await click('Cancel')
  assert.deepEqual(closed, [])
  await act(() => ctx.locale.setLocale('zh'))
  find('会话关系与交接 · 1 个侧聊未读')
})

test('English session list and worktree controls retain the selected event and copy setting on switch', async t => {
  const { ctx, posts, forks } = await start(t, {
    list: () => ({ ...list(), current: { title: '工作', cut: 8 }, items: [{ ...row, sideIndex: 1 }] }),
    cut: req => ({
      seq: req.atSeq,
      cwd: '/工作',
      git: { available: true, dirty: true, head: '0123456789abc' },
    }),
    locate: () => ({ directory: '/worktree' }),
  })
  await act(() => ctx.locale.setLocale('en'))
  find('Back to source')
  await click('Conversations and handoff · 1 unread side conversation')
  await act(() => tick(8))
  find('Find sessions')
  find('Handoff')
  assert.match(document.body.textContent, /工作Branched at event 8/)
  assert.match(document.body.textContent, /Unread · No. 1/)
  await click('Close')
  await click('Choose branch folder')
  assert.match(document.body.textContent, /event #13/)
  assert.match(document.body.textContent, /From commit 0123456789/)
  const copy = document.querySelector('.scp-project input')
  await act(() => copy.click())
  await act(() => ctx.locale.setLocale('zh'))
  assert.equal(copy.checked, true)
  await click('在新工作树分支')
  assert.equal(forks.length, 1)
  assert.equal(posts.filter(p => p.op === 'cut').length, 1)
  assert.equal(posts.find(p => p.op === 'locate').copy, true)
})

test('English handoff and receipts keep quoted Chinese text and only send once on confirmation', async t => {
  const { ctx, posts } = await start(t, {
    list,
    history,
    models: () => ({
      provider: 'p',
      models: [{ id: 'm', name: 'Model A', efforts: [{ id: 'high', name: 'High' }] }],
    }),
    send: () => ({ messageId: 'm1' }),
    receipts: () => ({
      items: [
        {
          id: 'm1',
          message: '答复内容',
          answer: '回答',
          phase: 'completed',
          peer: row,
          replyId: 'r1',
          time: 1600000000000,
        },
      ],
      total: 1,
    }),
  })
  await act(() => ctx.locale.setLocale('en'))
  await click('Forward to a session')
  await act(() => tick(10))
  await click('Handoff')
  const input = document.querySelector('textarea')
  assert.equal(input.getAttribute('aria-label'), 'Message')
  assert.equal(input.value, '答复内容')
  await click('Select message 1')
  await act(() => ctx.locale.setLocale('zh'))
  assert.equal(document.querySelector('textarea'), input)
  assert.equal(input.value, '答复内容')
  assert.equal(find('选择消息 1').checked, true)
  await act(() => ctx.locale.setLocale('en'))
  await click('Forward selection')
  await act(() => tick(10))
  await click('Handoff')
  await click('Use recipient’s model ▾')
  await change('Model for this turn', 'm')
  await change('Reasoning effort', 'high')
  assert.ok(!posts.some(r => r.op === 'send'))
  await click('Confirm and send')
  const sent = posts.filter(r => r.op === 'send')
  assert.equal(sent.length, 1)
  assert.equal(sent[0].text, '答复内容\n\n[侧聊 · User #1]\n表格内容')
  assert.equal(sent[0].selection.reasoningEffort, 'high')
  await click('View receipt')
  assert.match(document.body.textContent, /Turn completed/)
  assert.match(document.body.textContent, /Reply received #r1/)
  assert.match(document.body.textContent, /回答/)
  await act(() => ctx.locale.setLocale('zh'))
  assert.match(document.body.textContent, /已收到回信 #r1/)
  assert.equal(posts.filter(r => r.op === 'send').length, 1)
})

test('switch between languages while offline and retain the forward preview on reconnect', async t => {
  let offline = true
  const { ctx, posts } = await start(t, {
    list,
    history,
    status: () => {
      if (offline) throw Error('offline')
      return { side: true, send: true, query: true, fork: true }
    },
  })
  await act(() => ctx.locale.setLocale('en'))
  await click('Forward to a session')
  assert.match(document.body.textContent, /Couldn’t connect to SideChat Plus/)
  offline = false
  await act(() => ctx.locale.setLocale('zh'))
  assert.match(document.body.textContent, /暂时无法连接会话增强服务/)
  assert.equal(posts.filter(p => p.op === 'status').length, 1)
  await click('重新连接')
  await act(() => tick(8))
  await click('交接')
  assert.equal(document.querySelector('textarea').value, '答复内容')
  assert.ok(!posts.some(x => x.op === 'send'))
})

test('a language change only repaints a failed host operation, keeping the draft, error and request count', async t => {
  const { ctx, posts } = await start(t, {
    list,
    history,
    send: () =>
      Object.assign(new Error('收件会话已变化'), {
        translations: { zh: '收件会话已变化', en: 'The recipient changed.' },
      }),
  })
  await click('转发到会话')
  await act(() => tick(8))
  await click('交接')
  await click('确认发送')
  assert.match(document.body.textContent, /收件会话已变化/)
  await act(() => ctx.locale.setLocale('en'))
  assert.match(document.body.textContent, /The recipient changed\./)
  assert.equal(document.querySelector('textarea').value, '答复内容')
  assert.equal(posts.filter(p => p.op === 'send').length, 1)
})
