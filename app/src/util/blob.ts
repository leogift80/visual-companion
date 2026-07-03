// Blob <-> base64 helpers, used by Export/Import to make a single self-describing
// JSON backup file that any device can re-import.

export function blobToBase64(blob: Blob): Promise<{ type: string; base64: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const dataUrl = reader.result as string
      const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1)
      resolve({ type: blob.type, base64 })
    }
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

export function base64ToBlob(type: string, base64: string): Blob {
  const bin = atob(base64)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return new Blob([bytes], { type })
}

// Stable object URL helper for rendering stored Blobs. Caller revokes on unmount.
export function blobUrl(blob: Blob | null): string | null {
  return blob ? URL.createObjectURL(blob) : null
}
