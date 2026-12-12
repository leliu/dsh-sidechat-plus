import { ready, sideAddress, sideId } from './navigation.js'

export function parseSide(line) {
  const match = /^\/side(?:\s+([\s\S]*))?$/.exec(line.trim())
  return match ? (match[1] ?? '').trim() : undefined
}
function input(ctx, id) {
  const scope = ctx.sessions.scope(id)
  if (scope) return ctx.conversation.input.for(scope)
}

export async function routeSide(ctx, sessionId, line, signal, { attachments = 0 } = {}) {
  const question = parseSide(line)
  if (question === undefined) return
  const side = ctx.get('remote.sidechat')
  if (!side) throw new Error('请先启用官方侧边对话。原文已保留。')
  // The native /side action runs first. Only consume a question it declined.
  if (!question) return
  if (attachments) throw new Error('带附件时请先单独打开侧聊，在侧聊输入框发送。附件和草稿已保留。')
  const main = ctx.sessions.scope(sessionId)
  const source = ctx.sessions.list.getSnapshot().byId[sessionId]
  if (!main || !source || source.origin === 'side' || source.origin === 'subagent')
    throw new Error('请从普通会话发起侧聊。')
  signal.throwIfAborted()
  const result = await side.fork({ sessionId, titlePrefix: '侧边对话' })
  const id = result.ok
    ? result.value.sessionId
    : result.error.code === 'session/workspace-attach-failed'
      ? result.error.details.sessionId
      : undefined
  if (!id)
    throw new Error(
      result.error.code === 'session/fork-unavailable'
        ? '请先开始一次主对话。'
        : '无法新建侧聊，问题仍在原输入框。',
    )
  const cleanup = async () => {
    try {
      await side.archiveUnused({ sessionId: id })
    } catch {
      /* leave a recoverable session */
    }
  }
  try {
    await ready(ctx.sessions.list, s => s.byId[id]?.origin === 'side' && s.byId[id]?.parentId === sessionId)
    signal.throwIfAborted()
    if (ctx.sidebarRight.mounted.getSnapshot() !== sessionId) throw new Error('你已切换会话，已取消提问。')
    ctx.sidebarRight.openResourceIn(sessionId, sideAddress(id), { kind: 'sidechat' })
    // This native guard consumes only the still-identical typed line. Never erase a new edit.
    if (!main.bail(main, 'slash/input-consume-token', { guard: { kind: 'bare-token', token: line.trim() } }))
      throw new Error('原问题已变化，未发送。')
  } catch (e) {
    await cleanup()
    throw e
  }
  try {
    const answer = await ctx.get('remote.session').prompt({
      requestId: crypto.randomUUID(),
      sessionId: id,
      mode: 'queue',
      content: [{ type: 'text', text: question }],
      clientTimeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    })
    if (!answer.ok) throw new Error('投递未确认')
  } catch {
    // Preserve a failed question on the correct side without automatic re-send.
    const binding = ctx.sessions.binding(id)
    if (binding)
      ctx.conversation.input.requestDraftInitialization(binding, {
        prompt: question,
        whenDraftExists: 'keep',
      })
    input(ctx, id)?.notify('error', '投递结果未确认，请检查侧聊后再试。')
    input(ctx, sessionId)?.notify('error', '侧聊已建好，投递结果未确认。请查看侧聊，避免重复发送。')
  }
  return 'handled'
}

export function focusChoice(sidebar, target, force = false) {
  const main = sidebar.mounted.getSnapshot()
  if (!main) return
  const tabs = sidebar.tabsIn(main).filter(t => t.kind === 'sidechat' && sideId(t.contentId))
  const focused = sidebar.focusedTarget(target)
  if (!force && focused?.tabId && tabs.some(t => t.id === focused.tabId)) return { id: main }
  const tab = tabs.find(t => t.id === sidebar.active()?.id) ?? tabs.at(-1)
  if (tab) return { id: sideId(tab.contentId), tab: tab.id }
}

function installShortcut(ctx, force) {
  const binding = { code: 'Slash', modifiers: ['control'] }
  const command = {
    id: force ? 'sidechat-plus.focus-side' : 'sidechat-plus.toggle-input',
    label: () => (force ? '聚焦侧边对话输入框' : '切换主聊与侧聊输入框'),
    aliases: force ? ['focus side chat'] : ['switch conversation', '主侧切换'],
    regions: ['page', 'editable'],
    modals: [],
    defaults: force ? {} : { 'desktop:macos': binding },
    resolve: ({ target, modal }) => {
      if (modal || target?.closest('dialog[open]')) return { status: 'pass' }
      const next = focusChoice(ctx.sidebarRight, target, force)
      if (!next) return { status: 'pass' }
      return {
        status: 'handled',
        run: () => {
          if (next.tab) ctx.sidebarRight.focus(next.tab)
          else if (ctx.sidebarRight.isFullscreen()) ctx.sidebarRight.exitFullscreen()
          requestAnimationFrame(() => input(ctx, next.id)?.focus())
        },
      }
    },
  }
  ctx.effect(() => {
    if (ctx.shortcuts.catalog.getSnapshot().some(entry => entry.id === command.id)) return () => {}
    try {
      return ctx.shortcuts.register(command)
    } catch (error) {
      // The host checks all platforms, including those it isn't running on.
      // Preserve a user/third-party binding and offer a bindable command.
      ctx.logger.warn('sidechat-plus: shortcut default unavailable', error?.message)
      return ctx.shortcuts.register({ ...command, defaults: {} })
    }
  }, 'sidechat-plus: input focus')
}

export function installCommands(ctx, show) {
  // Sources are polled in registration order, after host commands and /side.
  // Do not add another SideChat menu entry or override the existing command.
  ctx.effect(
    () =>
      ctx.inputTriggers.registerSource({
        trigger: '/',
        name: 'sidechat-plus-question',
        showGroupTitle: false,
        candidates: async () => [],
        onPick: () => undefined,
        matchEnter: (session, line, signal, envelope) =>
          routeSide(ctx, session.sessionId, line, signal, envelope),
      }),
    'sidechat-plus: trailing question',
  )
  try {
    ctx.effect(
      () =>
        ctx.commandUi.register({
          name: 'fork',
          label: () => '创建分支',
          description: () => '从会话已完成的轮次继续',
          available: () => true,
          ui: { kind: 'action', run: ({ sessionId }) => show({ sessionId, mode: 'fork' }) },
        }),
      'sidechat-plus: fork',
    )
  } catch (error) {
    ctx.logger.warn('sidechat-plus: /fork already provided', error?.name)
  }
  installShortcut(ctx, false)
  installShortcut(ctx, true)
}
