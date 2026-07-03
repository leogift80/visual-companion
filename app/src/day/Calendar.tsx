import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getAllActivities, getDoneIds } from '../db/db'
import type { Activity } from '../db/types'
import Photo from '../components/Photo'

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

function iso(y: number, m: number, d: number): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${y}-${p(m + 1)}-${p(d)}`
}

// Home is a month calendar. Picture-forward: each day shows little cover photos
// of what's on, so the child recognizes days by image, not by reading. Tap to open.
export default function Calendar() {
  const nav = useNavigate()
  const [activities, setActivities] = useState<Activity[]>([])
  const now = new Date()
  const [year, setYear] = useState(now.getFullYear())
  const [month, setMonth] = useState(now.getMonth())

  useEffect(() => {
    getAllActivities().then(setActivities)
  }, [])

  // Activities scheduled on each weekday (0-6), in display order.
  const byDow = useMemo(() => {
    const map: Activity[][] = [[], [], [], [], [], [], []]
    for (const a of activities) for (const d of a.days) map[d].push(a)
    return map
  }, [activities])

  // Dates in the visible month where every scheduled activity is done.
  const [fullyDone, setFullyDone] = useState<Set<string>>(new Set())
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const result = new Set<string>()
      const dim = new Date(year, month + 1, 0).getDate()
      for (let d = 1; d <= dim; d++) {
        const cellIso = iso(year, month, d)
        const sched = byDow[new Date(year, month, d).getDay()]
        if (!sched.length) continue
        const done = await getDoneIds(cellIso)
        if (sched.every((a) => done.includes(a.id))) result.add(cellIso)
      }
      if (!cancelled) setFullyDone(result)
    })()
    return () => {
      cancelled = true
    }
  }, [byDow, year, month])

  const firstDow = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const todayIso = iso(now.getFullYear(), now.getMonth(), now.getDate())

  const cells: (number | null)[] = []
  for (let i = 0; i < firstDow; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(d)

  function step(delta: number) {
    let m = month + delta
    let y = year
    if (m < 0) { m = 11; y-- }
    if (m > 11) { m = 0; y++ }
    setMonth(m)
    setYear(y)
  }

  return (
    <div className="flex min-h-full flex-col justify-center bg-gradient-to-b from-teal/20 via-cream to-sand/40 px-4 pb-28 pt-6">
      <div className="mx-auto w-full max-w-3xl rounded-[2.5rem] bg-white/75 p-4 shadow-card ring-1 ring-black/[0.04] backdrop-blur sm:p-6">
      <header className="mb-5 flex items-center justify-between">
        <button
          onClick={() => step(-1)}
          aria-label="Previous month"
          className="grid h-14 w-14 place-items-center rounded-full bg-white text-3xl text-teal-deep shadow-md active:scale-90"
        >
          ‹
        </button>
        <h1 className="text-3xl font-extrabold tracking-tight text-ink">
          {MONTHS[month]} <span className="text-teal-deep">{year}</span>
        </h1>
        <button
          onClick={() => step(1)}
          aria-label="Next month"
          className="grid h-14 w-14 place-items-center rounded-full bg-white text-3xl text-teal-deep shadow-md active:scale-90"
        >
          ›
        </button>
      </header>

      <div className="mb-2 grid grid-cols-7 gap-1.5 text-center text-xs font-bold uppercase tracking-wide text-ink/40 sm:text-sm">
        {DOW.map((d, i) => (
          <div key={d} className={i === 0 || i === 6 ? 'text-coral/70' : ''}>
            {d}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1.5 sm:gap-2.5">
        {cells.map((d, i) => {
          if (d === null) return <div key={i} />
          const cellIso = iso(year, month, d)
          const dow = new Date(year, month, d).getDay()
          const list = byDow[dow]
          const isToday = cellIso === todayIso
          const weekend = dow === 0 || dow === 6
          const empty = list.length === 0

          return (
            <button
              key={i}
              onClick={() => nav(`/day/${cellIso}`)}
              className={`relative flex aspect-square flex-col overflow-hidden rounded-2xl p-1.5 text-left transition-transform active:scale-90
                ${isToday
                  ? 'bg-gradient-to-br from-teal to-teal-deep text-white shadow-card ring-2 ring-white'
                  : weekend
                    ? 'bg-peach/30 shadow-soft'
                    : 'bg-cream shadow-soft'}
                ${empty ? 'opacity-50' : ''}`}
            >
              {/* day number */}
              <span
                className={`text-sm font-extrabold leading-none sm:text-base
                  ${isToday ? 'text-white' : 'text-ink/70'}`}
              >
                {d}
              </span>

              {/* picture-forward: little covers of what's on this day */}
              <div className="mt-auto flex flex-wrap gap-0.5">
                {list.slice(0, 3).map((a, k) => (
                  <Photo
                    key={k}
                    blob={a.coverPhoto}
                    alt={a.name}
                    className="h-5 w-5 rounded-md object-cover ring-1 ring-white sm:h-7 sm:w-7"
                  />
                ))}
                {list.length > 3 && (
                  <span className="grid h-5 w-5 place-items-center rounded-md bg-sage/40 text-[10px] font-bold text-ink/70 sm:h-7 sm:w-7">
                    +{list.length - 3}
                  </span>
                )}
              </div>

              {fullyDone.has(cellIso) ? (
                <span className="absolute right-1 top-1 grid h-4 w-4 place-items-center rounded-full bg-sage text-[10px] font-bold text-white sm:h-5 sm:w-5">
                  ✓
                </span>
              ) : isToday ? (
                <span className="absolute right-1.5 top-1.5 text-xs">⭐</span>
              ) : null}
            </button>
          )
        })}
      </div>
      </div>

      <Link
        to="/ask"
        aria-label="Ask a question"
        className="fixed bottom-5 left-5 grid h-16 w-16 place-items-center rounded-full bg-white text-3xl shadow-lg active:scale-90"
      >
        💬
      </Link>
      <Link
        to="/guardian"
        aria-label="Guardian settings"
        className="fixed bottom-5 right-5 grid h-14 w-14 place-items-center rounded-full bg-white/70 text-2xl text-ink/50 shadow active:scale-90"
      >
        ⚙️
      </Link>
    </div>
  )
}
