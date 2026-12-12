// Use Harness's durable, serialized key/value store. Do not copy transcripts.
import { requireId } from './api.js'

function branch(value) {
  const parent = requireId(value.parent)
  if (!Number.isSafeInteger(value.cut) || value.cut < 0) throw new Error('invalid fork cut')
  const tree = value.tree
  if (
    tree &&
    (!['reserved', 'prepared', 'ready'].includes(tree.stage) ||
      ![tree.root, tree.path, tree.branch, tree.head].every(s => typeof s === 'string' && s.length))
  )
    throw new Error('invalid worktree')
  return { parent, cut: value.cut, ...(tree ? { tree } : {}) }
}

function envelope(value) {
  requireId(value.from)
  requireId(value.to)
  if (!Number.isSafeInteger(value.time)) throw new Error('invalid envelope time')
  if (value.messageId) requireId(value.messageId)
  if (value.replyTo) requireId(value.replyTo)
  return value
}

export async function openStore(ctx) {
  const domain = await ctx.storageDomain.open({
    name: 'sidechat_plus',
    version: 1,
    layout: 'per-record',
    tables: {
      receipts: { valueSchema: { parse: envelope } },
      outbox: { valueSchema: { parse: envelope } },
      branches: { valueSchema: { parse: branch } },
    },
  })
  ctx.effect(() => () => domain.close(), 'sidechat-plus: persistent metadata')
  return {
    branches: domain.table('branches'),
    receipts: domain.table('receipts'),
    outbox: domain.table('outbox'),
  }
}
