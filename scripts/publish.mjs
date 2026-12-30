#!/usr/bin/env node
// Dependency-aware Disney OSPO faithful publication (Round 2).
// Runs only changed Tailwind/React/esbuild stages, then Nift incremental build.
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'
import { build } from 'esbuild'

const root = path.resolve(import.meta.dirname, '..')
const args = process.argv.slice(2)
const nift = args.includes('--nift') ? args[args.indexOf('--nift') + 1] : (fs.existsSync('/root/bin/nift') ? '/root/bin/nift' : '/home/nick/.local/bin/nift')
const manifestPath = path.join(root, 'generated/r2-manifest.json')
fs.mkdirSync(path.join(root, 'generated'), { recursive: true })
let manifest = {}
try { manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) } catch {}
const t0 = performance.now()
const hash = (data) => crypto.createHash('sha256').update(data).digest('hex')
const fileHash = (p) => hash(fs.readFileSync(p))
function writeIfChanged(rel, data) {
  const p = path.join(root, rel)
  const buf = Buffer.isBuffer(data) ? data : Buffer.from(data)
  if (fs.existsSync(p) && fs.readFileSync(p).equals(buf)) return false
  fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, buf); return true
}
function treeFiles(dir, exts) {
  const out = []
  if (!fs.existsSync(dir)) return out
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name)
    if (ent.isDirectory()) out.push(...treeFiles(p, exts))
    else if (!exts || exts.some(e => ent.name.endsWith(e))) out.push(p)
  }
  return out.sort()
}
function filesHash(files) {
  const h = crypto.createHash('sha256')
  for (const p of files) { try { h.update(path.relative(root, p)); h.update(fs.readFileSync(p)) } catch {} }
  return h.digest('hex')
}
const timings = {}
// 1. data/meta/hero
let s = performance.now()
const rawData = fs.readFileSync(path.join(root, 'data/repositories.json'))
const dataHash = hash(rawData)
if (manifest.dataHash !== dataHash || !fs.existsSync(path.join(root, 'public/data/repositories.json'))) {
  writeIfChanged('public/data/repositories.json', rawData)
  manifest.dataHash = dataHash
}
const owners = { disney: 'Disney', wdas: 'Walt Disney Animation Studios', lucasfilm: 'Lucasfilm', pixaranimationstudios: 'Pixar Animation Studios', hulu: 'Hulu', fxnetworks: 'FX Networks', espn: 'ESPN', disneystreaming: 'Disney Streaming' }
const safe = (u) => { if (!u) return '#'; const t = String(u).trim().replace(/[\u0000-\u001F\u007F]/g, ''); if (/^(https?:|mailto:|tel:)/i.test(t)) return t; if (t.startsWith('/') || t.startsWith('#') || !/^[a-z][a-z0-9+.-]*:/i.test(t)) return t; return '#' }
const fmt = (n) => Number(n || 0).toLocaleString('en-US')
const fmtDate = (iso) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-US') }
const raw = JSON.parse(rawData.toString('utf8'))
if (!Array.isArray(raw)) throw new Error('invalid repositories data')
const meta = {
  index: { title: 'Disney Open Source Program Office', description: 'Learn about open source policies at The Walt Disney Company', canonical: 'https://disney.github.io/' },
  policies: { title: 'Policies · Disney Open Source Program Office', description: 'Open source policies and guidelines at The Walt Disney Company', canonical: 'https://disney.github.io/policies' },
  '404': { title: 'Not found · Disney Open Source Program Office', description: 'Page not found', canonical: 'https://disney.github.io/404' },
}
for (const [name, m] of Object.entries(meta)) writeIfChanged(`generated/meta/${name}.json`, JSON.stringify(m, null, 2))
const img = process.env.DISNEY_HERO || path.join(root, 'assets-src/disney-hero.jpg')
if (fs.existsSync(img)) {
  const hb = fs.readFileSync(img); const hh = hash(hb)
  if (manifest.heroHash !== hh || !fs.existsSync(path.join(root, 'public/images/disney-hero.jpg'))) {
    writeIfChanged('public/images/disney-hero.jpg', hb); manifest.heroHash = hh
  }
}
timings.data = (performance.now() - s) / 1000

// 2. Tailwind CSS (only when CSS inputs or class tokens change)
s = performance.now()
const cssFiles = [path.join(root, 'src/globals.css'), path.join(root, 'tailwind.config.js')]
const classTokens = []
for (const p of treeFiles(path.join(root, 'src'), ['.tsx', '.ts'])) {
  const txt = fs.readFileSync(p, 'utf8')
  for (const m of txt.matchAll(/(?:className|class)\s*=\s*["'`]([^"'`]*)["'`]/g)) classTokens.push(m[1])
}
const cssHash = hash(filesHash(cssFiles) + '\n' + classTokens.join('|'))
if (manifest.cssHash !== cssHash || !fs.existsSync(path.join(root, 'public/assets/app.css'))) {
  const tw = path.join(root, 'node_modules/.bin/tailwindcss')
  execFileSync(tw, ['-i', 'src/globals.css', '-o', 'public/assets/app.css', '--minify'], { cwd: root, stdio: 'ignore' })
  manifest.cssHash = cssHash
}
timings.css = (performance.now() - s) / 1000

// 3. SSR bundle + render (only build/render when imported TS/TSX inputs changed)
s = performance.now()
const ssrOut = path.join(root, 'generated/ssr.cjs')
let ssrInputs = manifest.ssrInputs || []
let ssrInputHash = filesHash(ssrInputs)
if (!fs.existsSync(ssrOut) || manifest.ssrHash !== ssrInputHash || !ssrInputs.length) {
  const res = await build({ entryPoints: ['src/ssr.tsx'], bundle: true, platform: 'node', format: 'cjs', outfile: 'generated/ssr.cjs', jsx: 'automatic', logLevel: 'error', metafile: true })
  ssrInputs = Object.keys(res.metafile.inputs).map(x => path.join(root, x)).filter(p => fs.existsSync(p))
  manifest.ssrInputs = ssrInputs
  manifest.ssrHash = filesHash(ssrInputs)
  delete globalThis.__disneySsr
  const req = createRequire(import.meta.url)
  try { delete req.cache[ssrOut] } catch {}
  const mod = req(ssrOut)
  const routes = { '/': 'index', '/policies': 'policies' }
  const contents = {}
  for (const [route, name] of Object.entries(routes)) contents[name] = mod.renderRoute(route)
  for (const [name, html] of Object.entries(contents)) writeIfChanged(`content/${name}.html`, html)
  manifest.ssrRendered = manifest.ssrHash
} else if (!fs.existsSync(path.join(root, 'content/index.html')) || !fs.existsSync(path.join(root, 'content/policies.html'))) {
  const req = createRequire(import.meta.url); try { delete req.cache[ssrOut] } catch {}
  const mod = req(ssrOut)
  const routes = { '/': 'index', '/policies': 'policies' }
  for (const [route, name] of Object.entries(routes)) writeIfChanged(`content/${name}.html`, mod.renderRoute(route))
}
timings.ssr = (performance.now() - s) / 1000

// 4. Client island bundle (only when client graph inputs change)
s = performance.now()
let clientInputs = manifest.clientInputs || []
let clientInputHash = filesHash(clientInputs)
if (!fs.existsSync(path.join(root, 'public/assets/app.js')) || manifest.clientHash !== clientInputHash || !clientInputs.length) {
  const res = await build({ entryPoints: ['src/client.tsx'], bundle: true, platform: 'browser', format: 'iife', minify: true, sourcemap: false, target: ['es2020'], outfile: 'public/assets/app.js', jsx: 'automatic', logLevel: 'silent', metafile: true })
  clientInputs = Object.keys(res.metafile.inputs).map(x => path.join(root, x)).filter(p => fs.existsSync(p))
  manifest.clientInputs = clientInputs
  manifest.clientHash = filesHash(clientInputs)
}
timings.client = (performance.now() - s) / 1000

// 5. Nift incremental build
s = performance.now()
let out = ''
try { out = execFileSync(nift, ['build'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }) }
catch (e) { process.stderr.write((e.stdout || '') + (e.stderr || '')); process.exit(e.status || 1) }
timings.nift = (performance.now() - s) / 1000
const rebuilt = Number((out.match(/📦 (\d+) files? (?:re)?built/) || [])[1] || 0)
writeIfChanged('generated/r2-manifest.json', JSON.stringify(manifest, null, 2))
console.log(JSON.stringify({ ok: true, rebuilt, timings, seconds: (performance.now() - t0) / 1000 }))
