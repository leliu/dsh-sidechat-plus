import { apiRoute } from './api.js'
import { capabilityReport } from './capabilities.js'

export const name = 'sidechat-plus'
export const inject = ['connection', 'tools', 'sessionController', 'sessionQuery', 'workspaceRegistry', 'agents']

export function apply(ctx) {
  const log = ctx.logger(name)
  const actions = {
    status: ({ sessionId }) => capabilityReport(ctx, sessionId ? ctx.agents.get(sessionId) : undefined),
  }
  ctx.effect(() => ctx.connection.fetch.register(apiRoute(actions, log)), 'sidechat-plus: owner API')
}
