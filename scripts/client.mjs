#!/usr/bin/env node
// Stage: bundle the retained React client island.
import path from 'node:path'
import { build } from 'esbuild'
const root = path.resolve(import.meta.dirname, '..')
process.chdir(root)
const res = await build({
  entryPoints: ['src/client.tsx'], bundle: true, platform: 'browser', format: 'iife',
  minify: true, sourcemap: false, target: ['es2020'], outfile: 'public/assets/app.js',
  jsx: 'automatic', logLevel: 'silent', metafile: true,
})
const out = Object.values(res.metafile.outputs)[0]
console.log(`client bundle ${out.bytes} bytes`)
