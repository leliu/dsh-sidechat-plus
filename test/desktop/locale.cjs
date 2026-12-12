'use strict'
const { createRequire } = require('node:module')
const { join, resolve } = require('node:path')
const assert = require('node:assert/strict')

module.exports = function loadLanguageService(window) {
  const app = resolve(process.env.DSH_APP || '/Applications/DeepSeek Harness.app')
  const host = createRequire(join(app, 'Contents/Resources/app.asar/dsh/package.json'))
  let LocaleRuntime
  const previous = window.__ModuleLoader__
  try {
    window.__ModuleLoader__ = {
      load({ id, factory }) {
        assert.equal(id, '@deepseek-ai/dsh-client-locale')
        const locale = factory(spec => {
          if (spec === 'react' || spec === 'react/jsx-runtime') return require(spec)
          // Only the host's language settings row uses these dependencies.
          if (
            spec === '@deepseek-ai/dsh-client-ui-primitives/client' ||
            spec === '@deepseek-ai/dsh-client-store'
          )
            return {}
          throw Error('Unexpected locale dependency ' + spec)
        })
        LocaleRuntime = locale.LocaleRuntime
      },
    }
    host('@deepseek-ai/dsh-client-locale/client')
  } finally {
    window.__ModuleLoader__ = previous
  }
  assert.equal(typeof LocaleRuntime, 'function')
  return LocaleRuntime
}
