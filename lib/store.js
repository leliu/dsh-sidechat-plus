// Use Harness's durable, serialized key/value store. Do not copy transcripts.
import { requireId } from './api.js'

function branch(value) {
  const parent = requireId(value.parent)
  if (!Number.isSafeInteger(value.cut) || value.cut < 0) throw new Error('invalid fork cut')
  return { parent, cut: value.cut }
}

export async function openStore(ctx) {
  const domain = await ctx.storageDomain.open({
    name: 'sidechat_plus', version: 1, layout: 'per-record',
    tables: {
      branches: { valueSchema: { parse: branch } },
    },
  })
  ctx.effect(() => () => domain.close(), 'sidechat-plus: persistent metadata')
  return { branches: domain.table('branches') }
}
