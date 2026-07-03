// Downscale + re-encode an uploaded image to keep IndexedDB small and the app
// fast for years. Photos taken on an iPad are huge; we cap the long edge and
// store JPEG. Falls back to the original Blob if anything goes wrong.
export async function shrinkImage(file: File, maxEdge = 1280, quality = 0.82): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file)
    const scale = Math.min(1, maxEdge / Math.max(bitmap.width, bitmap.height))
    const w = Math.round(bitmap.width * scale)
    const h = Math.round(bitmap.height * scale)
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(bitmap, 0, 0, w, h)
    bitmap.close()
    const blob = await new Promise<Blob | null>((res) =>
      canvas.toBlob(res, 'image/jpeg', quality),
    )
    return blob ?? file
  } catch {
    return file
  }
}
