// Web Crypto (crypto.subtle, crypto.randomUUID) is only defined in *secure
// contexts* — HTTPS or localhost. Served over plain http:// on a LAN IP the
// browser disables it, which would break PIN hashing and ID generation. These
// fallbacks keep the app working on ANY origin. crypto.getRandomValues IS
// available in insecure contexts, so we prefer it for randomness.

export function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    try {
      return crypto.randomUUID()
    } catch {
      /* fall through */
    }
  }
  const b = new Uint8Array(16)
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(b)
  else for (let i = 0; i < 16; i++) b[i] = Math.floor(Math.random() * 256)
  b[6] = (b[6] & 0x0f) | 0x40 // version 4
  b[8] = (b[8] & 0x3f) | 0x80 // variant
  const h = [...b].map((x) => x.toString(16).padStart(2, '0'))
  return `${h.slice(0, 4).join('')}-${h.slice(4, 6).join('')}-${h.slice(6, 8).join('')}-${h.slice(8, 10).join('')}-${h.slice(10, 16).join('')}`
}

// PIN hash. Uses SHA-256 when available; otherwise a small non-crypto hash
// (the PIN only keeps the child out of edit screens — it is not a real auth boundary).
// The stored value is prefixed so the two formats never cross-validate.
export async function hashPin(pin: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    try {
      const data = new TextEncoder().encode(pin)
      const digest = await crypto.subtle.digest('SHA-256', data)
      return 'sha256:' + [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
    } catch {
      /* fall through */
    }
  }
  let h = 0x811c9dc5
  for (let i = 0; i < pin.length; i++) {
    h ^= pin.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return 'fnv1a:' + (h >>> 0).toString(16)
}
