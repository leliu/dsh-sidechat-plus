import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

await build({
  absWorkingDir: fileURLToPath(new URL('..', import.meta.url)),
  entryPoints: ['client/index.jsx'],
  bundle: true,
  loader: { '.css': 'text' },
  format: 'cjs',
  platform: 'browser',
  target: 'es2022',
  external: ['react', 'react-dom', '@deepseek-ai/*'],
  banner: {
    js: 'window.__ModuleLoader__.load({id:"dsh-sidechat-plus",factory(require){const module={exports:{}};const exports=module.exports;',
  },
  footer: { js: 'return module.exports;}});' },
  outfile: 'dist/client.js',
  legalComments: 'none',
})
