import { getMeta, setMeta } from '../db/db'
import { hashPin } from '../util/crypto'

// Single-PIN gate. This is not real auth — it only keeps the child out of the edit
// screens. Stored hashed so the plain PIN is never at rest. hashPin works in
// insecure contexts too (LAN http), where crypto.subtle is unavailable.

export async function hasPin(): Promise<boolean> {
  return (await getMeta<string>('pinHash')) !== undefined
}

export async function setPin(pin: string): Promise<void> {
  await setMeta('pinHash', await hashPin(pin))
}

export async function checkPin(pin: string): Promise<boolean> {
  const stored = await getMeta<string>('pinHash')
  if (stored === undefined) return false
  return stored === (await hashPin(pin))
}
