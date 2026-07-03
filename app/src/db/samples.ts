import { getActivity, putActivity, nextOrder } from './db'
import type { Activity } from './types'

// A ready-made "3D Printing" activity: pick a model, open Bambu, print.
// Photos are clean flat illustrations (landscape, undistorted in the player).
// Guardian can swap any of them for a real photo of the child's own printer/tablet.
//
// Idempotent: keyed by a fixed id so it appears on existing installs too, and
// re-running never duplicates it. If the guardian deletes it, it stays deleted
// unless this id is missing AND they ask to re-add (we only add when missing).

const PRINT_ID = 'sample-3d-printing-v1'

// ---- illustration toolkit -------------------------------------------------

const C = {
  cream: '#FAF6F0',
  ink: '#2D2A26',
  teal: '#6FB3B8',
  tealDeep: '#4F9298',
  peach: '#F4C9A8',
  sage: '#A8C6A1',
  coral: '#E8A598',
  white: '#FFFFFF',
}

function svg(bg: string, inner: string): Blob {
  const s = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="800" viewBox="0 0 1280 800">
    <rect width="1280" height="800" fill="${bg}"/>${inner}</svg>`
  return new Blob([s], { type: 'image/svg+xml' })
}

// A friendly enclosed 3D printer. `bedItem` = optional SVG drawn on the bed.
function printer(bedItem = '', headGlow = false): string {
  return `
    <g stroke="${C.ink}" stroke-width="10" stroke-linejoin="round" fill="none">
      <rect x="440" y="150" width="400" height="470" rx="40" fill="${C.white}"/>
    </g>
    <rect x="470" y="180" width="340" height="300" rx="20" fill="#EAF3F3"/>
    <!-- gantry -->
    <rect x="455" y="300" width="370" height="34" rx="12" fill="${C.teal}" stroke="${C.ink}" stroke-width="8"/>
    <!-- print head -->
    <g transform="translate(610,300)">
      <rect x="0" y="0" width="60" height="70" rx="10" fill="${headGlow ? C.coral : C.tealDeep}" stroke="${C.ink}" stroke-width="8"/>
      <polygon points="20,70 40,70 30,92" fill="${C.ink}"/>
    </g>
    <!-- build plate -->
    <rect x="490" y="500" width="300" height="26" rx="8" fill="${C.peach}" stroke="${C.ink}" stroke-width="8"/>
    ${bedItem}
    <!-- base + feet -->
    <rect x="440" y="560" width="400" height="60" rx="18" fill="#E7DFD2" stroke="${C.ink}" stroke-width="10"/>
    <rect x="470" y="620" width="40" height="30" rx="8" fill="${C.ink}"/>
    <rect x="770" y="620" width="40" height="30" rx="8" fill="${C.ink}"/>`
}

// A small printed object (cute boat-ish block) sitting on the plate.
function printedThing(x: number, y: number, scale = 1, color = C.sage): string {
  return `<g transform="translate(${x},${y}) scale(${scale})" stroke="${C.ink}" stroke-width="8" stroke-linejoin="round">
    <rect x="-55" y="-30" width="110" height="50" rx="8" fill="${color}"/>
    <rect x="-30" y="-70" width="60" height="40" rx="6" fill="${C.white}"/>
    <circle cx="0" cy="-50" r="8" fill="${C.teal}"/>
  </g>`
}

function powerButton(x: number, y: number, on = true): string {
  return `<g transform="translate(${x},${y})">
    <circle r="55" fill="${on ? C.sage : C.white}" stroke="${C.ink}" stroke-width="10"/>
    <line x1="0" y1="-30" x2="0" y2="2" stroke="${C.ink}" stroke-width="12" stroke-linecap="round"/>
    <path d="M -24 -8 A 30 30 0 1 0 24 -8" fill="none" stroke="${C.ink}" stroke-width="12" stroke-linecap="round"/>
  </g>`
}

function tablet(appInner: string): string {
  return `
    <rect x="390" y="140" width="500" height="520" rx="46" fill="${C.ink}"/>
    <rect x="410" y="160" width="460" height="480" rx="30" fill="${C.white}"/>
    ${appInner}`
}

function bigArrowDown(x: number, y: number, color: string): string {
  return `<g transform="translate(${x},${y})" stroke="${C.ink}" stroke-width="10" stroke-linejoin="round">
    <rect x="-34" y="-90" width="68" height="110" rx="10" fill="${color}"/>
    <polygon points="-70,18 70,18 0,110" fill="${color}"/>
  </g>`
}

function soundWaves(x: number, y: number): string {
  const arc = (r: number) =>
    `<path d="M ${x} ${y - r} A ${r} ${r} 0 0 1 ${x} ${y + r}" fill="none" stroke="${C.tealDeep}" stroke-width="10" stroke-linecap="round"/>`
  return arc(40) + arc(75) + arc(110)
}

function hand(x: number, y: number): string {
  return `<g transform="translate(${x},${y})" stroke="${C.ink}" stroke-width="8" stroke-linejoin="round" fill="${C.peach}">
    <rect x="-30" y="0" width="60" height="120" rx="26"/>
    <rect x="-60" y="-10" width="34" height="80" rx="16"/>
    <rect x="-22" y="-46" width="28" height="80" rx="14"/>
    <rect x="14" y="-40" width="28" height="74" rx="14"/>
    <rect x="44" y="-20" width="26" height="64" rx="13"/>
  </g>`
}

function modelCard(x: number, picked: boolean, item: string): string {
  return `<g transform="translate(${x},250)">
    <rect x="0" y="0" width="220" height="240" rx="24" fill="${C.white}"
      stroke="${picked ? C.tealDeep : '#E0D8CB'}" stroke-width="${picked ? 16 : 8}"/>
    <g transform="translate(110,130)">${item}</g>
    ${picked ? `<g transform="translate(180,30)"><circle r="34" fill="${C.sage}" stroke="${C.ink}" stroke-width="8"/><path d="M -14 0 l 10 12 l 20 -24" fill="none" stroke="${C.ink}" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></g>` : ''}
  </g>`
}

// ---- the activity ---------------------------------------------------------

export async function ensure3DPrintingSample() {
  if (await getActivity(PRINT_ID)) return // already there (or guardian kept it)

  const cube = `<rect x="-44" y="-44" width="88" height="88" rx="12" fill="${C.teal}" stroke="${C.ink}" stroke-width="8"/>`
  const star = `<path d="M0,-50 L14,-15 52,-15 22,8 33,44 0,22 -33,44 -22,8 -52,-15 -14,-15 Z" fill="${C.peach}" stroke="${C.ink}" stroke-width="8" stroke-linejoin="round"/>`
  const boat = printedThing(0, 30, 0.9, C.sage)

  const activity: Activity = {
    id: PRINT_ID,
    name: 'Print a 3D Model',
    coverPhoto: svg('#E7F1F0', printer(printedThing(640, 490, 1, C.sage))),
    days: [0, 1, 2, 3, 4, 5, 6],
    order: await nextOrder(),
    steps: [
      {
        order: 0,
        text: 'Turn on the printer',
        photo: svg('#E7F1F0', printer() + powerButton(900, 470, true)),
        audio: null,
      },
      {
        order: 1,
        text: 'Open Bambu on the tablet',
        photo: svg(
          '#FCEFE1',
          tablet(
            `<rect x="500" y="250" width="280" height="280" rx="56" fill="${C.sage}" stroke="${C.ink}" stroke-width="10"/>
             <g transform="translate(640,390)"><rect x="-60" y="-60" width="120" height="120" rx="16" fill="${C.white}" stroke="${C.ink}" stroke-width="10"/><line x1="-60" y1="-20" x2="60" y2="-20" stroke="${C.ink}" stroke-width="8"/><line x1="0" y1="-60" x2="0" y2="60" stroke="${C.ink}" stroke-width="8"/></g>
             <text x="640" y="600" font-size="42" font-family="system-ui" font-weight="700" text-anchor="middle" fill="${C.ink}">Bambu</text>`,
          ),
        ),
        audio: null,
      },
      {
        order: 2,
        text: 'Pick a model you like',
        photo: svg(
          '#EAF1E6',
          modelCard(300, false, star) + modelCard(530, true, cube) + modelCard(760, false, boat),
        ),
        audio: null,
      },
      {
        order: 3,
        text: 'Press the print button',
        photo: svg(
          '#E7F1F0',
          `<g transform="translate(640,360)">
             <rect x="-220" y="-90" width="440" height="180" rx="50" fill="${C.tealDeep}" stroke="${C.ink}" stroke-width="12"/>
             <text x="0" y="22" font-size="80" font-family="system-ui" font-weight="800" text-anchor="middle" fill="${C.white}">Print</text>
           </g>
           ${bigArrowDown(640, 540, C.peach)}`,
        ),
        audio: null,
      },
      {
        order: 4,
        text: 'Watch it print',
        photo: svg('#F2E8F1', printer(printedThing(640, 490, 0.8, C.sage), true)),
        audio: null,
        facts: [
          { label: 'Nozzle', value: '210°C' },
          { label: 'Time', value: '~1 hour' },
        ],
        pins: [{ x: 0.5, y: 0.62, text: 'watch it build' }],
      },
      {
        order: 5,
        text: 'Wait for the beep',
        photo: svg('#EAF1E6', printer(printedThing(640, 490, 1, C.sage)) + soundWaves(940, 360)),
        audio: null,
      },
      {
        order: 6,
        text: 'Take your print off the plate',
        photo: svg(
          '#FCEFE1',
          `<rect x="360" y="470" width="560" height="40" rx="12" fill="${C.peach}" stroke="${C.ink}" stroke-width="10"/>
           ${printedThing(640, 360, 1.3, C.sage)}
           ${hand(770, 300)}`,
        ),
        audio: null,
      },
      {
        order: 7,
        text: 'Great job! Show someone',
        photo: svg(
          '#EAF1E6',
          `${printedThing(640, 430, 1.8, C.sage)}
           <g transform="translate(360,210) scale(1.4)">${star}</g>
           <g transform="translate(640,150) scale(1.1)">${star}</g>
           <g transform="translate(920,210) scale(1.4)">${star}</g>`,
        ),
        audio: null,
      },
    ],
  }

  await putActivity(activity)
}
