import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseSide, routeSide, focusChoice, installCommands } from '../client/commands.js'
import { sideAddress } from '../client/navigation.js'

function local() {
  const sent = [],
    opened = [],
    draft = [],
    archived = []
  const scope = {
    bail(_, name, { guard }) {
      draft.push([name, guard.token])
      return true
    },
  }
  const byId = { a: { origin: 'main' }, b: { origin: 'side', parentId: 'a' } }
  const ctx = {
    get: name => ctx.remote[name.split('.')[1]],
    sessions: {
      scope: () => scope,
      list: { getSnapshot: () => ({ byId }) },
      binding: () => ({ ctx: scope }),
    },
    sidebarRight: { mounted: { getSnapshot: () => 'a' }, openResourceIn: (...args) => opened.push(args) },
    remote: {
      sidechat: {
        fork: async () => ({ ok: true, value: { sessionId: 'b' } }),
        archiveUnused: args => archived.push(args.sessionId),
      },
      session: {
        prompt: async args => {
          sent.push(args)
          return { ok: true }
        },
      },
    },
    conversation: {
      input: { for: () => ({ notify() {} }), requestDraftInitialization: (_, args) => draft.push(args) },
    },
  }
  return { ctx, sent, opened, draft, archived, scope }
}
const input = '/side 一行 "a b"\n下一行'
const signal = () => new AbortController().signal
test('side prompt is routed only to the official child and consumed once', async () => {
  assert.equal(parseSide('/side'), '')
  assert.equal(parseSide('/sideplus 1'), undefined)
  const { ctx, sent, opened, draft } = local()
  assert.equal(await routeSide(ctx, 'a', input, signal()), 'handled')
  assert.equal(opened[0][1], sideAddress('b'))
  assert.deepEqual(draft, [['slash/input-consume-token', input]])
  assert.deepEqual(
    sent.map(x => [x.sessionId, x.content[0].text]),
    [['b', input.slice(6)]],
  )
})
test('missing provider, attachments, nested side and changed draft cannot leak the question into main', async () => {
  const { ctx, sent, scope, archived } = local()
  await assert.rejects(routeSide(ctx, 'a', input, signal(), { attachments: 1 }), /附件/)
  await assert.rejects(routeSide(ctx, 'b', input, signal()), /普通会话/)
  scope.bail = () => false
  await assert.rejects(routeSide(ctx, 'a', input, signal()), /变化/)
  assert.deepEqual(archived, ['b'])
  ctx.get = () => false
  await assert.rejects(routeSide(ctx, 'a', input, signal()), /官方/)
  assert.equal(sent.length, 0)
})
test('rejected prompt keeps a child draft and does not silently retry', async () => {
  const { ctx, draft } = local()
  ctx.remote.session.prompt = async () => ({ ok: false })
  assert.equal(await routeSide(ctx, 'a', input, signal()), 'handled')
  assert.equal(draft[1].prompt, input.slice(6))
})
test('switch main and active dock without changing unrelated panes', () => {
  const tabs = ['b', 'c'].map(id => ({ kind: 'sidechat', id: 'tab-' + id, contentId: sideAddress(id) }))
  const dock = {
    mounted: { getSnapshot: () => 'a' },
    tabsIn: () => tabs,
    active: () => tabs[0],
    focusedTarget: e => e,
  }
  assert.deepEqual(focusChoice(dock, null), { id: 'b', tab: 'tab-b' })
  assert.deepEqual(focusChoice(dock, { tabId: 'tab-b' }), { id: 'a' })
  assert.equal(focusChoice(dock, { tabId: 'tab-b' }, true).id, 'b')
})
test('shortcut conflict degrades to an unbound action without unloading the UI', () => {
  const shortcuts = [],
    sources = []
  const ctx = {
    effect: fn => fn(),
    logger: { warn() {} },
    shortcuts: {
      catalog: { getSnapshot: () => [] },
      register(command) {
        assert.equal(command.defaults['web:macos'], undefined)
        if (command.defaults['desktop:macos']) throw Error('conflict')
        shortcuts.push(command)
        return () => {}
      },
    },
    inputTriggers: { registerSource: source => sources.push(source) },
    commandUi: { register() {} },
  }
  installCommands(ctx, () => {})
  assert.equal(sources.length, 1)
  assert.equal(shortcuts.length, 2)
  assert.deepEqual(shortcuts[0].defaults, {})
})
