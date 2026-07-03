import { useEffect, useRef, useState } from 'react'
import type { Pin } from '../db/types'
import Photo from './Photo'

// A step photo with callout arrows on top, like the annotations on a printed
// instruction card. Each pin's arrow TIP is at (x,y) and its LABEL is at
// (lx,ly) — so the arrow angle is just the line between them. x/y/lx/ly are
// 0..1 fractions of THIS box, so editor and player must use the same box.
//
// Read-only in the player. In the editor: tap empty photo to add a pin, drag the
// label to aim/angle the arrow, drag the small tip handle to point at the spot.

const ARROW = '#E8A598'

function labelPos(p: Pin): { lx: number; ly: number } {
  // Default label: just above the tip → straight-down arrow (back-compat).
  return {
    lx: p.lx ?? p.x,
    ly: p.ly ?? Math.max(0.06, p.y - 0.18),
  }
}

export default function PinnedPhoto({
  blob,
  pins,
  alt,
  className,
  onPlace,
  onMoveTip,
  onMoveLabel,
}: {
  blob: Blob | null
  pins: Pin[]
  alt?: string
  className?: string
  onPlace?: (x: number, y: number) => void
  onMoveTip?: (i: number, x: number, y: number) => void
  onMoveLabel?: (i: number, lx: number, ly: number) => void
}) {
  const boxRef = useRef<HTMLDivElement | null>(null)
  const [size, setSize] = useState({ w: 0, h: 0 })
  // dragging: which pin + which part ('tip' | 'label'); moved guards click-add.
  const drag = useRef<{ i: number; part: 'tip' | 'label' } | null>(null)
  const moved = useRef(false)
  const editable = !!(onMoveTip || onMoveLabel)

  useEffect(() => {
    const el = boxRef.current
    if (!el) return
    const ro = new ResizeObserver(() => {
      setSize({ w: el.clientWidth, h: el.clientHeight })
    })
    ro.observe(el)
    setSize({ w: el.clientWidth, h: el.clientHeight })
    return () => ro.disconnect()
  }, [])

  function frac(clientX: number, clientY: number) {
    const r = boxRef.current!.getBoundingClientRect()
    return {
      x: Math.min(1, Math.max(0, (clientX - r.left) / r.width)),
      y: Math.min(1, Math.max(0, (clientY - r.top) / r.height)),
    }
  }

  function handleClick(e: React.MouseEvent<HTMLDivElement>) {
    if (!onPlace) return
    if (moved.current) {
      moved.current = false
      return
    }
    if ((e.target as HTMLElement).closest('[data-handle]')) return
    const { x, y } = frac(e.clientX, e.clientY)
    onPlace(x, y)
  }

  function startDrag(i: number, part: 'tip' | 'label') {
    return (e: React.PointerEvent) => {
      if (!editable) return
      e.stopPropagation()
      drag.current = { i, part }
      ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
    }
  }
  function onDragMove(e: React.PointerEvent) {
    if (!drag.current) return
    moved.current = true
    const { x, y } = frac(e.clientX, e.clientY)
    if (drag.current.part === 'tip') onMoveTip?.(drag.current.i, x, y)
    else onMoveLabel?.(drag.current.i, x, y)
  }
  function endDrag() {
    drag.current = null
  }

  return (
    <div
      ref={boxRef}
      onClick={handleClick}
      onPointerMove={editable ? onDragMove : undefined}
      onPointerUp={editable ? endDrag : undefined}
      className={`relative overflow-hidden rounded-[2rem] bg-white shadow-card ring-1 ring-black/[0.04] ${onPlace ? 'cursor-crosshair' : ''} ${className ?? ''}`}
    >
      <Photo blob={blob} alt={alt} className="absolute inset-0 h-full w-full object-contain" />

      {/* Arrows drawn in pixel space once the box is measured. */}
      {size.w > 0 && (
        <svg
          className="pointer-events-none absolute inset-0"
          width={size.w}
          height={size.h}
        >
          {pins.map((p, i) => {
            const { lx, ly } = labelPos(p)
            const tx = p.x * size.w
            const ty = p.y * size.h
            const sx = lx * size.w
            const sy = ly * size.h
            const ang = (Math.atan2(ty - sy, tx - sx) * 180) / Math.PI
            return (
              <g key={i}>
                <line
                  x1={sx}
                  y1={sy}
                  x2={tx}
                  y2={ty}
                  stroke={ARROW}
                  strokeWidth={6}
                  strokeLinecap="round"
                  style={{ filter: 'drop-shadow(0 0 1.5px white)' }}
                />
                {/* arrowhead at the tip, pointing along the line (+x then rotated) */}
                <g transform={`translate(${tx},${ty}) rotate(${ang})`}>
                  <polygon
                    points="0,0 -16,-9 -16,9"
                    fill={ARROW}
                    stroke="white"
                    strokeWidth={1.5}
                  />
                </g>
              </g>
            )
          })}
        </svg>
      )}

      {/* Tip handles (editor only) — drag to point at the spot. */}
      {editable &&
        pins.map((p, i) => (
          <div
            key={`tip-${i}`}
            data-handle
            onPointerDown={startDrag(i, 'tip')}
            style={{ left: `${p.x * 100}%`, top: `${p.y * 100}%` }}
            className="absolute z-20 h-6 w-6 -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none rounded-full border-2 border-coral bg-white/80 shadow active:cursor-grabbing"
          />
        ))}

      {/* Labels — draggable in editor to aim/angle the arrow. */}
      {pins.map((p, i) => {
        const { lx, ly } = labelPos(p)
        return (
          <div
            key={`lab-${i}`}
            data-handle={editable ? true : undefined}
            onPointerDown={editable ? startDrag(i, 'label') : undefined}
            style={{ left: `${lx * 100}%`, top: `${ly * 100}%` }}
            className={`absolute z-10 max-w-[44vw] -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-2xl bg-white/95 px-3 py-1 text-center text-lg font-bold text-ink shadow-md ring-2 ring-coral ${
              editable ? 'cursor-grab touch-none active:cursor-grabbing' : ''
            }`}
          >
            {p.text}
          </div>
        )
      })}
    </div>
  )
}
