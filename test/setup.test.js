import { test } from 'node:test'
import assert from 'node:assert/strict'
import setup from '../setup/plan.cjs'
import { locale } from '../setup/i18n.cjs'
process.env.DSH_PLUS_LANG = 'zh'
const { plan, append, undo, SIDE, PLUS, CONTROL, QUERY, INDEX } = setup
const bare = [
  { id: 'control', name: CONTROL, disabled: true },
  { id: 'search', name: INDEX, config: { path: 'keep.sqlite', openAt: 'never' } },
]
const full = [
  { id: 'c', name: CONTROL },
  { id: 'i', name: INDEX, config: { path: 'keep.sqlite', openAt: 'startup' } },
  { id: 'official-side', name: SIDE },
  { id: 'plus', name: PLUS },
  { id: 'existing-query', name: QUERY },
]

test('default host enables its own control and preserves the selected index path', () => {
  const { install, patches } = plan(bare)
  assert.deepEqual(install, [SIDE, PLUS])
  assert.deepEqual(patches, [
    { id: 'control', disabled: false },
    { id: 'search', config: { openAt: 'first-search', path: 'keep.sqlite' } },
    { insert: [{ id: 'tool-session-query', name: QUERY }] },
  ])
})
test('preinstalled and isolated official components are reused, conflicting instances are reported', () => {
  assert.deepEqual(plan(full).patches, [])
  assert.deepEqual(plan(full).install, [])
  const grouped = [
    ...bare,
    { id: 'side', name: SIDE },
    {
      group: true,
      id: 'plugin',
      isolate: { sessionQuery: true },
      config: [
        { id: 'custom-query', name: QUERY },
        { id: 'custom-index', name: INDEX, config: { openAt: 'first-search', path: ':memory:' } },
      ],
    },
  ]
  assert.deepEqual(plan(grouped).patches, [{ id: 'control', disabled: false }])
  assert.deepEqual(plan(grouped).install, [PLUS])
  assert.throws(() => plan([...full, { id: 'other', name: SIDE }]), /重复/)
  assert.throws(() => plan([...bare, { ...grouped[3], disabled: true }]), /停用/)
})
test('all eight subsets of official capabilities converge on one provider', () => {
  for (let mask = 0; mask < 8; mask++) {
    const rows = structuredClone(bare)
    if (mask & 1) rows.push({ id: 'preexisting', name: SIDE })
    if (mask & 2) rows[0].disabled = false
    if (mask & 4) rows.push({ id: 'q', name: QUERY })
    const p = plan(rows)
    assert.equal(p.install.includes(SIDE), !(mask & 1))
    assert.equal(
      p.patches.some(row => row.id === 'control'),
      !(mask & 2),
    )
    assert.equal(
      p.patches.some(row => row.insert),
      !(mask & 4),
    )
  }
})
test('uninstall restores bytes for empty and existing configs, retaining later unrelated edits', () => {
  for (const text of ['', '[]\n', '# Keep\n[] # header\n', '# Keep\n- id: other\n  value: !!js hello\n']) {
    const edited = append(text, plan(bare).patches)
    assert.equal(undo(edited.text, edited), text)
    assert.ok(undo(edited.text + '- id: appended\n', edited).includes('- id: appended'))
    assert.throws(() => undo(edited.text.replace('first-search', 'startup'), edited), /已改动/)
  }
  assert.throws(() => append('[{"id":"foreign"}]', plan(bare).patches), /未改写/)
})

test('installer language selection follows overrides and preserves component names', () => {
  assert.equal(locale({ LANG: 'zh_CN.UTF-8' }), 'zh')
  assert.equal(locale({ LC_ALL: 'en_GB.UTF-8', LANG: 'zh_CN.UTF-8' }), 'en')
  assert.equal(locale({ DSH_PLUS_LANG: 'zh-Hans', LC_ALL: 'en_US.UTF-8' }), 'zh')
  assert.equal(locale({ DSH_PLUS_LANG: 'fr' }), 'en')
  process.env.DSH_PLUS_LANG = 'en'
  try {
    assert.throws(
      () => plan([...full, { id: 'dup', name: SIDE }]),
      /Multiple instances of @deepseek-ai\/dsh-client-ui-sidechat/,
    )
  } finally {
    process.env.DSH_PLUS_LANG = 'zh'
  }
})

test('changing language may reformat managed rows and add a preference before the end marker', () => {
  const before = '# existing\n- id: other\n  value: !!js example\n'
  const managed = append(before, plan(bare).patches)
  const extra = '- id: locale\n  name: "@deepseek-ai/dsh-client-locale"\n  config:\n    preference: en\n\n'
  const later = '- id: personal\n  disabled: false\n'
  const written =
    managed.text
      .replace(
        /^- (\{.*\})$/gm,
        (_, row) => '- ' + JSON.stringify(JSON.parse(row), null, 2).replaceAll('\n', '\n  '),
      )
      .replace('# END ', extra + '# END ') + later
  assert.equal(undo(written, managed), before + extra + later)
  assert.equal(
    undo(written.replaceAll('\n', '\r\n'), managed),
    (before + extra + later).replaceAll('\n', '\r\n'),
  )
  for (const changed of [
    written.replace('first-search', 'startup'),
    written.replace('keep.sqlite', 'keep. sqlite'),
    written.replace('"disabled": false', '"disabled": true, "disabled": false'),
    written.replace('# BEGIN', '# removed'),
    written.replace('# END', '# changed'),
    written.replace(extra, '  invalid: edit\n' + extra),
    written + managed.block,
  ])
    assert.throws(() => undo(changed, managed), /已改动/)
  const empty = append('[]\n', plan(bare).patches)
  assert.equal(undo(empty.text.replace('# END ', extra + '# END '), empty), '# []\n' + extra)
})
