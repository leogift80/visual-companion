import { getAllActivities, getAllCompletions, replaceAllActivities, restoreCompletions } from '../db/db'
import { SCHEMA_VERSION, type Activity, type Fact, type Pin, type Step } from '../db/types'
import { base64ToBlob, blobToBase64 } from '../util/blob'
import { newId } from '../util/crypto'

// Self-describing backup. Plain JSON, openable in any text editor, re-importable
// on any device. This is how the library survives device failure and is handed
// to a future guardian — keep it boringly stable.

interface EncodedBlob {
  type: string
  base64: string
}
interface BackupStep {
  order: number
  text: string
  photo: EncodedBlob | null
  audio: EncodedBlob | null
  facts?: Fact[]
  pins?: Pin[]
}
interface BackupActivity {
  id: string
  name: string
  coverPhoto: EncodedBlob | null
  days: number[]
  order: number
  steps: BackupStep[]
}
const APP_TAG = 'visual-companion'
const LEGACY_TAGS = ['visual-routine', 'jos-app'] // accept backups from earlier builds

interface BackupFile {
  app: string
  schemaVersion: number
  exportedAt: string
  activities: BackupActivity[]
  completions?: Record<string, string[]> // per-day done ids (absent in old backups)
}

async function enc(blob: Blob | null): Promise<EncodedBlob | null> {
  return blob ? await blobToBase64(blob) : null
}
function dec(e: EncodedBlob | null): Blob | null {
  return e ? base64ToBlob(e.type, e.base64) : null
}

export async function exportLibrary(): Promise<Blob> {
  const activities = await getAllActivities()
  const encoded: BackupActivity[] = []
  for (const a of activities) {
    const steps: BackupStep[] = []
    for (const s of a.steps) {
      steps.push({
        order: s.order,
        text: s.text,
        photo: await enc(s.photo),
        audio: await enc(s.audio),
        facts: s.facts ?? [],
        pins: s.pins ?? [],
      })
    }
    encoded.push({
      id: a.id,
      name: a.name,
      coverPhoto: await enc(a.coverPhoto),
      days: a.days,
      order: a.order,
      steps,
    })
  }
  const file: BackupFile = {
    app: APP_TAG,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    activities: encoded,
    completions: await getAllCompletions(),
  }
  return new Blob([JSON.stringify(file)], { type: 'application/json' })
}

export interface ImportResult {
  count: number
}

// Full-replace import: validates the file, decodes blobs, swaps the library
// atomically. Throws a friendly Error on anything malformed.
export async function importLibrary(text: string): Promise<ImportResult> {
  let parsed: BackupFile
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new Error('That file is not valid backup data.')
  }
  const tagOk = parsed?.app === APP_TAG || LEGACY_TAGS.includes(parsed?.app)
  if (!tagOk || !Array.isArray(parsed.activities)) {
    throw new Error('This does not look like a Visual Companion backup.')
  }
  if (parsed.schemaVersion > SCHEMA_VERSION) {
    throw new Error('This backup is from a newer version of the app. Update the app first.')
  }
  const activities: Activity[] = parsed.activities.map((a) => ({
    id: a.id || newId(),
    name: a.name ?? 'Untitled',
    coverPhoto: dec(a.coverPhoto),
    days: Array.isArray(a.days) ? a.days : [],
    order: a.order ?? 0,
    steps: (a.steps ?? [])
      .map<Step>((s) => ({
        order: s.order ?? 0,
        text: s.text ?? '',
        photo: dec(s.photo),
        audio: dec(s.audio),
        facts: Array.isArray(s.facts) ? s.facts : [],
        pins: Array.isArray(s.pins) ? s.pins : [],
      }))
      .sort((x, y) => x.order - y.order),
  }))
  await replaceAllActivities(activities)
  if (parsed.completions && typeof parsed.completions === 'object') {
    await restoreCompletions(parsed.completions)
  }
  return { count: activities.length }
}
