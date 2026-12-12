// Boot the installed host under a throwaway HOME. No BrowserWindow, daily tokens or external model.
const { join, resolve } = require('node:path')
const fs = require('node:fs')
const { createRequire } = require('node:module')
const assert = require('node:assert/strict')
const [mode, sidePath, resources] = process.argv.slice(2)
const root = process.cwd()
assert.equal(process.env.DSH_HOME, root)
const packaged = mode === 'packaged'
assert.match(root, packaged ? /dsh-setup-test-[\w-]+\/(default|existing)$/ : /sidechat-plus-test-[\w-]+$/)
const source = resolve(__dirname, '../..')
const base = join(resources, 'app.asar/dsh')
const host = createRequire(join(base, 'package.json'))
const dir = join(root, 'profiles/desktop')
const pkgName = 'dsh-sidechat-plus'
const sideName = '@deepseek-ai/dsh-client-ui-sidechat'
const restart = mode === 'restart' || mode === 'restored'
const full = mode === 'official' || packaged || restart
let login
for (const stream of [process.stdout, process.stderr]) {
  const write = stream.write.bind(stream)
  stream.write = (chunk, ...args) =>
    write(
      String(chunk).replace(/\?token=([^\s]+)/g, (_, value) => {
        login = value
        return '?[local]'
      }),
      ...args,
    )
}

async function main() {
  const boot = host('@deepseek-ai/dsh-app-boot')
  const { runProfile } = host('@deepseek-ai/dsh/profile-boot')
  const anchor = join(base, 'node_modules/@deepseek-ai/dsh/package.json')
  if (!packaged && !restart) {
    const install = join(dir, 'node_modules', pkgName)
    fs.mkdirSync(install, { recursive: true })
    for (const part of ['lib', 'dist', 'package.json', 'cordis.patch.yml', 'locale', 'icon.svg']) {
      fs.cpSync(join(source, part), join(install, part), { recursive: true })
    }
    const deps = { [pkgName]: require(join(install, 'package.json')).version }
    if (full) {
      const sideInfo = require(join(sidePath, 'package.json'))
      assert.equal(sideInfo.name, sideName)
      assert.equal(
        sideInfo.version,
        boot.getDshRuntimeVersion(),
        'SideChat must match the tested Desktop version',
      )
      deps[sideName] = sideInfo.version
      fs.cpSync(sidePath, join(dir, 'node_modules', sideName), {
        recursive: true,
        dereference: true,
        filter: p => !p.startsWith(join(sidePath, 'node_modules')),
      })
    }
    const bundles = [
      '@deepseek-ai/dsh-base',
      '@deepseek-ai/dsh-web-app',
      '@deepseek-ai/dsh-desktop-host',
      ...(full ? [sideName] : []),
      pkgName,
    ]
    fs.writeFileSync(
      join(dir, 'package.json'),
      JSON.stringify({
        name: 'dsh-profile-desktop',
        private: true,
        dependencies: deps,
        dsh: { profile: { bundles } },
      }),
    )
    fs.writeFileSync(join(dir, 'cordis.yml'), '[]\n')
  }
  const patch = [
    { id: 'locale', config: { preference: packaged ? 'en' : 'zh' } },
    { id: 'product-analytics', disabled: true },
    { id: 'desktop-product-telemetry', disabled: true },
    { id: 'agent-default-model', config: { provider: 'local-audit', model: 'demo' } },
    { id: 'session-title-llm', disabled: true },
  ]
  if (full && !packaged)
    patch.push(
      { id: 'tool-session-control', disabled: false },
      { id: 'session-query-sqlite', config: { path: ':memory:', openAt: 'first-search' } },
      { insert: [{ id: 'tool-session-query', name: '@deepseek-ai/dsh-tool-session-query' }] },
    )
  const worktreeRoot = process.env.DSH_TEST_WORKTREE_POOL
  if (full && worktreeRoot) patch.push({ id: 'sidechat-plus', config: { worktreeRoot } })
  if (!packaged && !restart) fs.writeFileSync(join(dir, 'cordis.patch.yml'), JSON.stringify(patch))
  process.chdir(dir)
  const profile = boot.loadProfileDirectory('dsh', dir, anchor)
  const overlay = join(root, 'local-model.yml')
  if (packaged) fs.writeFileSync(overlay, JSON.stringify(patch))
  const { ctx } = await runProfile({
    environment: boot.loadLayeredEnv('dsh'),
    profile: 'desktop',
    resolvedProfile: { profile, installAnchor: anchor },
    patchFiles: packaged ? [overlay] : [],
    args: ['--no-open', '--host', '127.0.0.1', '--port', '0'],
  })
  try {
    assert.equal(
      ctx.agentDefaultModel.currentSelection()?.provider,
      'local-audit',
      'fixture must use only the local Echo adapter',
    )
    assert.equal(
      ctx
        .get('settings')
        .describe({ redactSecrets: true })
        .find(e => e.ns === 'locale')?.value?.preference,
      packaged ? 'en' : 'zh',
    )
    const llm = host('@deepseek-ai/dsh-llm')
    const requests = []
    let gate
    function holdNext() {
      assert.equal(gate, undefined)
      gate = Promise.withResolvers()
      return gate.resolve
    }
    class Echo extends llm.LlmAdapter {
      async listModels(provider) {
        return [await this.resolveModel(provider, 'demo'), await this.resolveModel(provider, 'extended')]
      }
      async resolveModel(provider, id) {
        return {
          provider,
          id,
          name: '本地测试 ' + id,
          context: { contextWindow: 128000 },
          reasoning: {
            efforts: [
              { id: 'low', name: 'Low' },
              { id: 'high', name: 'High' },
            ],
          },
        }
      }
      async *stream(options) {
        requests.push(options)
        if (gate) {
          const pending = gate
          gate = undefined
          await pending.promise
        }
        const user = [...options.messages]
          .reverse()
          .find(
            m =>
              m.role === 'user' &&
              m.source?.kind !== 'model-selection' &&
              m.content?.some(c => c.type === 'text' && !c.text.startsWith('<system-reminder>')),
          )
        const message = user?.content?.filter(c => c.type === 'text').at(-1)?.text ?? 'no-input'
        if (message.includes('SLOW-'))
          await new Promise(done =>
            setTimeout(
              done,
              message.includes('SLOW-ATTENTION') ? 1700 : message.includes('SLOW-BUSY') ? 1250 : 650,
            ),
          )
        const text = 'Echo ' + message.slice(-320)
        yield { type: 'block-start', index: 0, blockType: 'text' }
        yield { type: 'text-delta', index: 0, text }
        yield { type: 'block-end', index: 0, block: { type: 'text', text } }
        yield { type: 'usage', usage: { inputTokens: 125, outputTokens: 14 } }
        yield { type: 'finish', reason: { kind: 'stop' } }
      }
    }
    ctx.llm.registerAdapter(['local-audit'], new Echo())
    const origin = new URL(ctx.webServer.getOrigin())
    assert.equal(origin.hostname, '127.0.0.1')
    assert.ok(login, 'expected a local login from our own test host')
    const denied = await fetch(new URL('/api/sidechat-plus', origin), {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-sidechat-plus': '1' },
      body: '{"op":"status"}',
      redirect: 'manual',
      signal: AbortSignal.timeout(3000),
    })
    assert.ok([401, 403, 404].includes(denied.status), 'unauthenticated request returned ' + denied.status)
    const start = new URL('/', origin)
    start.searchParams.set('token', decodeURIComponent(login))
    const res = await fetch(start, { redirect: 'manual' })
    const cookie = res.headers
      .getSetCookie()
      .map(c => c.split(';')[0])
      .join('; ')
    assert.ok(cookie)
    async function post(op, args = {}, expected = 200, language) {
      const response = await fetch(new URL('/api/sidechat-plus', origin), {
        method: 'POST',
        headers: {
          cookie,
          origin: origin.origin,
          'content-type': 'application/json',
          'x-sidechat-plus': '1',
          ...(language ? { 'x-sidechat-plus-language': language } : {}),
        },
        body: JSON.stringify({ op, ...args }),
        signal: AbortSignal.timeout(12000),
      })
      const text = await response.text()
      assert.equal(response.status, expected, op + ' ' + text.slice(0, 200))
      if (language && expected >= 400) return JSON.parse(text).error
      return JSON.parse(text).value
    }
    assert.deepEqual(await Promise.all([post('unknown', {}, 400, 'zh'), post('unknown', {}, 400, 'en')]), [
      '未知操作',
      'Unknown operation.',
    ])
    const saved = join(root, 'fixture.json')
    if (restart) {
      const fixture = JSON.parse(fs.readFileSync(saved, 'utf8'))
      await require('./origin.cjs').verify({
        ctx,
        post,
        missing: fixture.missing,
        restored: mode === 'restored',
      })
      if (mode === 'restart') await require('./restart.cjs')({ ctx, post, requests, fixture })
      return
    }
    const repo = join(root, 'sample')
    fs.mkdirSync(repo)
    const workspace = await ctx.workspaceRegistry.create(repo, 'sample')
    async function create(id = workspace.id) {
      const { sessionId } = await ctx.sessionController.create({ workspaceId: id, agentPreset: 'standard' })
      return ctx.agents.get(sessionId)
    }
    const say = async (agent, text) => {
      agent.followup(llm.createUserMessage({ content: [{ type: 'text', text }], source: { kind: 'user' } }))
      await agent.whenIdle()
    }
    const a = await create()
    const names = a.ctx.tools.getAll(a).map(t => t.name)
    for (const name of ['session_send_message', 'session_trace', 'session_event_read']) {
      assert.equal(names.filter(n => n === name).length, full ? 1 : 0, name)
    }
    const status = await post('status', { sessionId: a.id })
    for (const feature of ['side', 'query', 'send'])
      assert.equal(status[feature], full, JSON.stringify(status))
    assert.equal(status.fork, true)
    console.log(
      'PASS',
      mode,
      'host',
      boot.getDshRuntimeVersion(),
      'official provider count and authenticated API',
    )
    if (!full) {
      const b = await create()
      await post('history', { sessionId: a.id, targetId: b.id }, 403)
      const row = (await post('list', { sessionId: a.id })).items.find(item => item.id === b.id)
      await post(
        'send',
        {
          sessionId: a.id,
          targetId: b.id,
          expected: { title: row.title, cwd: row.cwd },
          text: 'not sent',
          requestId: require('node:crypto').randomUUID(),
        },
        403,
      )
      assert.equal(requests.length, 0)
      console.log('PASS missing official read and send are denied without activating a substitute')
    }
    if (full) {
      const fixture = await require('./scenarios.cjs')({
        ctx,
        post,
        a,
        create,
        say,
        root,
        repo,
        workspace,
        requests,
        llm,
        holdNext,
      })
      fs.writeFileSync(saved, JSON.stringify(fixture))
    }
    if (full && worktreeRoot)
      await require('./worktree.cjs')({ ctx, post, source, worktreeRoot, create, say })
  } finally {
    await ctx.fiber.dispose()
  }
}
main().then(
  () => {
    fs.writeFileSync(join(root, 'pass-' + mode), 'ok')
    process.exit(0)
  },
  error => {
    console.error(error.stack)
    process.exit(1)
  },
)
