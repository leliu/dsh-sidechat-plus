'use strict'
// Run the same component suite with the actual Desktop locale registry. No
// window, browser, profile, settings writes or model requests are involved.
require('../setup/host.cjs').runInDesktop()
import('../test/ui.test.js').catch(error => {
  console.error(error)
  process.exitCode = 1
})
