#!/usr/bin/env node
// Stage: validate and publish frozen GitHub catalogue metadata plus route metadata.
import fs from 'node:fs'
import path from 'node:path'
const root = path.resolve(import.meta.dirname, '..')
const write = (rel, data) => {
  const p = path.join(root, rel)
  fs.mkdirSync(path.dirname(p), { recursive: true })
  const buf = Buffer.isBuffer(data) ? data : Buffer.from(data)
  if (fs.existsSync(p) && fs.readFileSync(p).equals(buf)) return false
  fs.writeFileSync(p, buf)
  return true
}
const reposPath = process.env.REPOSITORIES_JSON || path.join(root, 'data/repositories.json')
const repos = JSON.parse(fs.readFileSync(reposPath, 'utf8'))
if (!Array.isArray(repos)) throw new Error('repositories data must be an array')
for (const r of repos) {
  if (typeof r.name !== 'string' || typeof r.html_url !== 'string') throw new Error('invalid repository entry')
}
write('public/data/repositories.json', JSON.stringify(repos))
const img = process.env.DISNEY_HERO || path.join(root, 'assets-src/disney-hero.jpg')
if (fs.existsSync(img)) write('public/images/disney-hero.jpg', fs.readFileSync(img))
const meta = {
  index: {
    title: 'Disney Open Source Program Office',
    description: 'Learn about open source policies at The Walt Disney Company',
    canonical: 'https://disney.github.io/',
  },
  policies: {
    title: 'Policies · Disney Open Source Program Office',
    description: 'Open source policies and guidelines at The Walt Disney Company',
    canonical: 'https://disney.github.io/policies',
  },
  '404': {
    title: 'Not found · Disney Open Source Program Office',
    description: 'Page not found',
    canonical: 'https://disney.github.io/404',
  },
}
for (const [name, m] of Object.entries(meta)) write(`generated/meta/${name}.json`, JSON.stringify(m, null, 2))
console.log(`prepared ${repos.length} repositories`)
