import { getAllActivities, putActivity } from './db'
import type { Activity } from './types'
import { newId } from '../util/crypto'

// One gentle demo activity, created only if the library is empty, so the app is
// never a blank screen on first run. Guardian can delete it. Photos are simple
// generated SVG tiles (no external files needed) — replaced with real photos in
// Guardian mode.

function tile(emoji: string, bg: string): Blob {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800">
    <rect width="800" height="800" fill="${bg}"/>
    <text x="400" y="430" font-size="360" text-anchor="middle" dominant-baseline="middle">${emoji}</text>
  </svg>`
  return new Blob([svg], { type: 'image/svg+xml' })
}

export async function seedIfEmpty() {
  const existing = await getAllActivities()
  if (existing.length > 0) return

  const demo: Activity = {
    id: newId(),
    name: 'Brush Teeth',
    coverPhoto: tile('🪥', '#CDEAF0'),
    days: [0, 1, 2, 3, 4, 5, 6],
    order: 0,
    steps: [
      { order: 0, text: 'Get your toothbrush', photo: tile('🪥', '#CDEAF0'), audio: null },
      { order: 1, text: 'Put on toothpaste', photo: tile('🧴', '#FCE3CE'), audio: null },
      { order: 2, text: 'Brush up and down', photo: tile('😁', '#D9EBD3'), audio: null },
      { order: 3, text: 'Spit in the sink', photo: tile('💧', '#CDEAF0'), audio: null },
      { order: 4, text: 'Rinse your mouth', photo: tile('🥤', '#F3D7D0'), audio: null },
    ],
  }
  await putActivity(demo)
}
