import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import { SCHEMA_VERSION, type Activity } from './types'

// Single local database. Photos/audio are stored inline as Blobs — IndexedDB
// structured-clones Blobs natively, so no base64 bloat at rest.

interface AppDB extends DBSchema {
  activities: {
    key: string
    value: Activity
    indexes: { order: number }
  }
  meta: {
    key: string
    value: { key: string; value: unknown }
  }
}

let dbp: Promise<IDBPDatabase<AppDB>> | null = null

function getDB() {
  if (!dbp) {
    // DB name is a historical internal identifier — renaming it would orphan
    // existing on-device data, so it stays even though the app is now
    // called Visual Companion.
    dbp = openDB<AppDB>('visual-routine', SCHEMA_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('activities')) {
          const store = db.createObjectStore('activities', { keyPath: 'id' })
          store.createIndex('order', 'order')
        }
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta', { keyPath: 'key' })
        }
      },
    })
  }
  return dbp
}

// ---- Activities ----

export async function getAllActivities(): Promise<Activity[]> {
  const db = await getDB()
  const all = await db.getAll('activities')
  return all.sort((a, b) => a.order - b.order)
}

export async function getActivity(id: string): Promise<Activity | undefined> {
  const db = await getDB()
  return db.get('activities', id)
}

export async function putActivity(activity: Activity): Promise<void> {
  const db = await getDB()
  await db.put('activities', activity)
}

export async function deleteActivity(id: string): Promise<void> {
  const db = await getDB()
  await db.delete('activities', id)
}

export async function nextOrder(): Promise<number> {
  const all = await getAllActivities()
  return all.length ? Math.max(...all.map((a) => a.order)) + 1 : 0
}

// Full-replace the whole library (used by Import). Atomic in one transaction.
export async function replaceAllActivities(activities: Activity[]): Promise<void> {
  const db = await getDB()
  const tx = db.transaction('activities', 'readwrite')
  await tx.store.clear()
  for (const a of activities) await tx.store.put(a)
  await tx.done
}

// ---- Meta (PIN hash, etc.) ----

export async function getMeta<T = unknown>(key: string): Promise<T | undefined> {
  const db = await getDB()
  const row = await db.get('meta', key)
  return row?.value as T | undefined
}

export async function setMeta(key: string, value: unknown): Promise<void> {
  const db = await getDB()
  await db.put('meta', { key, value })
}

// ---- Daily completion ----
// Completed activities are tracked per DATE (YYYY-MM-DD) so each day starts
// fresh. Stored in the meta store, no schema change needed.

const doneKey = (date: string) => `done:${date}`

export async function getDoneIds(date: string): Promise<string[]> {
  return (await getMeta<string[]>(doneKey(date))) ?? []
}

export async function setActivityDone(date: string, id: string, done: boolean): Promise<void> {
  const set = new Set(await getDoneIds(date))
  if (done) set.add(id)
  else set.delete(id)
  await setMeta(doneKey(date), [...set])
}

// All completion records, keyed by date — included in Backup so history
// survives a device move.
export async function getAllCompletions(): Promise<Record<string, string[]>> {
  const db = await getDB()
  const rows = await db.getAll('meta')
  const out: Record<string, string[]> = {}
  for (const row of rows) {
    if (row.key.startsWith('done:') && Array.isArray(row.value)) {
      out[row.key.slice(5)] = row.value as string[]
    }
  }
  return out
}

export async function restoreCompletions(map: Record<string, string[]>): Promise<void> {
  const db = await getDB()
  const tx = db.transaction('meta', 'readwrite')
  for (const [date, ids] of Object.entries(map)) {
    if (Array.isArray(ids)) await tx.store.put({ key: doneKey(date), value: ids })
  }
  await tx.done
}
