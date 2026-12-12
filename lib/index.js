import { apiRoute } from './api.js'
import { capabilityReport } from './capabilities.js'
import { catalog, listRelated, observeForks } from './relations.js'
import { installWorktrees } from './worktree.js'
import { forkInfo, sourceOf } from './fork.js'
import { history, registerHistory } from './history.js'
import { deliveryService } from './delivery.js'
import { receipts, registerWait, waitTargets } from './receipts.js'
import { choices, installRouting } from './override.js'
import { installQueue } from './queue.js'
import { registerOptions } from './options.js'
import { applyPolicy } from './policy.js'
import { openStore } from './store.js'
import { registerRelations } from './tools.js'

export const name = 'sidechat-plus'
export const inject = [
  'connection',
  'tools',
  'sessionController',
  'sessionQuery',
  'workspaceRegistry',
  'agents',
  'storageDomain',
  'systemPrompt',
  'agentDefaultModel',
  'llm',
]

export async function apply(ctx, config = {}) {
  const log = ctx.logger(name)
  const store = await openStore(ctx)
  store.pages = new Map()
  ctx.effect(
    () => observeForks(ctx.sessionController, id => ctx.agents.get(id), store.branches, log),
    'sidechat-plus: ordinary forks',
  )
  registerRelations(ctx, store)
  registerHistory(ctx, store)
  registerWait(ctx, store)
  const manual = new Map()
  const localTurn = applyPolicy(ctx, manual)
  const applyOptions = registerOptions(ctx, store, localTurn)
  await installRouting(ctx, manual, store, applyOptions)
  const { send } = deliveryService(ctx, store, manual, log)
  const actions = {
    send,
    locate: installWorktrees(ctx, store, config),
    cut: async (data, signal) => ({
      ...(await forkInfo(ctx, data, signal)),
      worktreeRoot: config.worktreeRoot,
    }),
    source: data => sourceOf(store, data),
    move: installQueue(ctx),
    models: ({ targetId }, signal) => choices(ctx, targetId, signal),
    receipts: (data, signal) => receipts(ctx, store, data, signal),
    wait: (data, signal) => waitTargets(ctx, store, data, signal),
    status: ({ sessionId }) => capabilityReport(ctx, sessionId ? ctx.agents.get(sessionId) : undefined),
    history: (data, signal) => history(ctx, store, data, signal),
    list: async (data, signal) =>
      listRelated(await catalog(ctx, store, signal), data.sessionId, data, true, store.pages),
  }
  ctx.effect(() => ctx.connection.fetch.register(apiRoute(actions, log)), 'sidechat-plus: owner API')
}
