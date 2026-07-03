// The stored data is the long-lived asset — it must survive device failure and
// be handed to a future guardian. Keep this shape stable; bump SCHEMA_VERSION
// and migrate in db.ts if it ever changes.

export const SCHEMA_VERSION = 2

// A prominent setting shown as a big chip, e.g. { label: 'Temperature', value: '305 F' }.
export interface Fact {
  label: string
  value: string
}

// A callout on the step photo. The arrow TIP sits at (x,y); the label sits at
// (lx,ly) — both 0..1 fractions of the displayed photo box. The arrow runs from
// the label to the tip, so its angle is whatever line connects them. lx/ly are
// optional: when absent the label sits just above the tip (straight-down arrow).
export interface Pin {
  x: number
  y: number
  text: string
  lx?: number
  ly?: number
}

export interface Step {
  order: number
  text: string // short instruction
  photo: Blob | null // the primary content
  audio: Blob | null // optional read-aloud recording
  facts?: Fact[] // big setting chips (optional; older records have none)
  pins?: Pin[] // callout labels on the photo (optional)
}

export interface Activity {
  id: string // crypto.randomUUID()
  name: string
  coverPhoto: Blob | null
  days: number[] // 0=Sun … 6=Sat
  steps: Step[] // embedded, ordered by Step.order
  order: number // home-screen ordering
}
