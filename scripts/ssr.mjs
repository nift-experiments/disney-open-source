#!/usr/bin/env node
// Stage: server-render the retained React application into Nift page content.
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { build } from 'esbuild'
const root = path.resolve(import.meta.dirname, '..')
process.chdir(root)
await build({
  entryPoints: ['src/ssr.tsx'], bundle: true, platform: 'node', format: 'cjs',
  outfile: 'generated/ssr.cjs', jsx: 'automatic', logLevel: 'error',
})
const write = (rel, text) => {
  const p = path.join(root, rel)
  fs.mkdirSync(path.dirname(p), { recursive: true })
  if (fs.existsSync(p) && fs.readFileSync(p, 'utf8') === text) return false
  fs.writeFileSync(p, text)
  return true
}
const routes = { '/': 'index', '/policies': 'policies' }
for (const [route, name] of Object.entries(routes)) {
  process.env.SSR_ROUTE = route
  const html = execFileSync(process.execPath, ['-e', `
    const { renderRoute } = require('./generated/ssr.cjs');
    process.stdout.write(renderRoute(${JSON.stringify(route)}));
  `], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  write(`content/${name}.html`, html)
}
console.log('rendered React routes')
