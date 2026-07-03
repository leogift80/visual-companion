import { useEffect, useState } from 'react'

// Renders a stored Blob as an <img>, managing the object URL lifecycle so we
// never leak. Shows a soft placeholder when there is no photo yet.
export default function Photo({
  blob,
  alt,
  className,
}: {
  blob: Blob | null
  alt?: string
  className?: string
}) {
  const [url, setUrl] = useState<string | null>(null)

  useEffect(() => {
    if (!blob) {
      setUrl(null)
      return
    }
    const u = URL.createObjectURL(blob)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [blob])

  if (!url) {
    return (
      <div className={`flex items-center justify-center bg-sand text-6xl ${className ?? ''}`}>
        🖼️
      </div>
    )
  }
  return <img src={url} alt={alt ?? ''} className={className} draggable={false} />
}
