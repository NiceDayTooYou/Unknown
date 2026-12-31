import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs'
import { join } from 'node:path'

const root = process.cwd()
const dist = join(root, 'dist')
const builtHtml = existsSync(join(dist, 'index.html'))
  ? join(dist, 'index.html')
  : join(dist, 'index.dev.html')

if (!existsSync(builtHtml)) {
  throw new Error('Built HTML is missing; run vite build first')
}

const assets = join(root, 'assets')
if (existsSync(assets)) rmSync(assets, { recursive: true, force: true })
mkdirSync(assets, { recursive: true })

for (const name of readdirSync(join(dist, 'assets'))) {
  cpSync(join(dist, 'assets', name), join(assets, name))
}

cpSync(builtHtml, join(root, 'index.html'))

// Vite may emit index.dev.html when that file is the entry.
if (existsSync(join(root, 'index.dev.html')) === false) {
  throw new Error('index.dev.html source is missing')
}

console.log('Published static build to repository root for Cloudflare Pages.')
