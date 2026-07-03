// Generate PWA PNG icons from scripts/icon-source.svg using sharp.
// Run with: npm run icons
import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const src = join(here, 'icon-source.svg')
const outDir = join(here, '..', 'public', 'icons')
await mkdir(outDir, { recursive: true })

const jobs = [
  { name: 'icon-192.png', size: 192 },
  { name: 'icon-512.png', size: 512 },
  { name: 'apple-touch-icon.png', size: 180 },
  { name: 'favicon.png', size: 64 },
]

for (const { name, size } of jobs) {
  await sharp(src).resize(size, size).png().toFile(join(outDir, name))
  console.log('wrote', name)
}

// Maskable: same art on a full-bleed teal background with safe padding.
const padded = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">
  <rect width="512" height="512" fill="#6FB3B8"/>
  <g transform="translate(96,96) scale(0.625)">
    <circle cx="256" cy="256" r="150" fill="#FAF6F0"/>
    <path d="M196 262 l40 40 l84 -96" fill="none" stroke="#4F9298" stroke-width="34"
          stroke-linecap="round" stroke-linejoin="round"/>
  </g>
</svg>`
await sharp(Buffer.from(padded)).resize(512, 512).png().toFile(join(outDir, 'icon-maskable-512.png'))
console.log('wrote icon-maskable-512.png')
