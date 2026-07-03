import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { getAllActivities, getDoneIds, putActivity, setActivityDone } from '../db/db'
import type { Activity } from '../db/types'
import Photo from '../components/Photo'
import PinGate from '../guardian/PinGate'

const WEEKDAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

// The activities scheduled for one tapped day. Guardian can also quick-assign
// activities to this weekday from here (behind the PIN).
export default function DayView() {
  const { date } = useParams() // YYYY-MM-DD
  const nav = useNavigate()
  const [all, setAll] = useState<Activity[]>([])
  const [doneIds, setDoneIds] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [manage, setManage] = useState(false) // sheet open
  const [verified, setVerified] = useState(false) // PIN passed this session

  const iso = date ?? ''
  const [y, m, d] = iso.split('-').map(Number)
  const dateObj = new Date(y, (m || 1) - 1, d || 1)
  const dow = dateObj.getDay()

  async function refresh() {
    const [acts, done] = await Promise.all([getAllActivities(), getDoneIds(iso)])
    setAll(acts)
    setDoneIds(done)
    setLoading(false)
  }
  useEffect(() => {
    refresh()
  }, [iso])

  const items = all.filter((a) => a.days.includes(dow))
  const doneCount = items.filter((a) => doneIds.includes(a.id)).length

  // Undo a completion (tap the ✓ badge).
  async function unmark(id: string) {
    await setActivityDone(iso, id, false)
    refresh()
  }

  // Toggle whether an activity runs on this weekday.
  async function toggle(a: Activity) {
    const on = a.days.includes(dow)
    const days = on ? a.days.filter((x) => x !== dow) : [...a.days, dow].sort()
    await putActivity({ ...a, days })
    refresh()
  }

  // --- guardian quick-assign sheet ---
  if (manage && !verified) {
    return (
      <div className="min-h-full bg-cream">
        <PinGate onUnlock={() => setVerified(true)} />
        <button
          onClick={() => setManage(false)}
          className="fixed left-5 top-5 rounded-full bg-white px-5 py-3 font-semibold shadow active:scale-95"
        >
          ← Cancel
        </button>
      </div>
    )
  }
  if (manage && verified) {
    return (
      <div className="min-h-full bg-cream px-5 pb-24 pt-6">
        <header className="mb-6 flex items-center gap-4">
          <button
            onClick={() => setManage(false)}
            className="rounded-full bg-white px-5 py-3 font-semibold shadow active:scale-95"
          >
            ✓ Done
          </button>
          <h1 className="text-2xl font-bold text-ink">On {WEEKDAY[dow]}s</h1>
        </header>
        <p className="mb-4 text-lg text-ink/60">Tap to add or remove for every {WEEKDAY[dow]}.</p>
        <div className="space-y-3">
          {all.map((a) => {
            const on = a.days.includes(dow)
            return (
              <button
                key={a.id}
                onClick={() => toggle(a)}
                className={`flex w-full items-center gap-4 rounded-xl2 p-3 shadow transition
                  ${on ? 'bg-teal text-white' : 'bg-white text-ink'}`}
              >
                <Photo blob={a.coverPhoto} alt={a.name} className="h-16 w-16 shrink-0 rounded-xl object-cover" />
                <span className="flex-1 text-left text-xl font-bold">{a.name}</span>
                <span className="text-3xl">{on ? '✓' : '＋'}</span>
              </button>
            )
          })}
          {all.length === 0 && (
            <p className="mt-10 text-center text-lg text-ink/50">No activities yet. Create some in Guardian.</p>
          )}
        </div>
      </div>
    )
  }

  // --- the day list ---
  return (
    <div className="min-h-full bg-gradient-to-b from-teal/10 via-cream to-cream px-5 pb-24 pt-6">
      <header className="mb-7 flex items-center gap-4">
        <button
          onClick={() => nav('/')}
          aria-label="Back to calendar"
          className="grid h-14 w-14 place-items-center rounded-full bg-white text-2xl text-ink/70 shadow-soft active:scale-95"
        >
          ‹
        </button>
        <div className="flex-1">
          <h1 className="text-4xl font-extrabold tracking-tight text-ink">{WEEKDAY[dow]}</h1>
          <div className="text-lg font-semibold text-teal-deep">
            {MONTH[(m || 1) - 1]} {d}
            {items.length > 0 && (
              <span className="ml-2 text-ink/50">
                · {doneCount} of {items.length} done
              </span>
            )}
          </div>
        </div>
        {/* guardian quick-assign */}
        <button
          onClick={() => setManage(true)}
          aria-label="Choose activities for this day"
          className="grid h-12 w-12 place-items-center rounded-full bg-white/70 text-xl text-ink/40 shadow active:scale-95"
        >
          ✏️
        </button>
      </header>

      {/* Gentle banner when everything is finished */}
      {!loading && items.length > 0 && doneCount === items.length && (
        <div className="mx-auto mb-6 flex max-w-2xl items-center justify-center gap-3 rounded-[2rem] bg-sage/30 px-6 py-4 shadow-soft">
          <span className="animate-floaty text-4xl">🌟</span>
          <span className="text-2xl font-extrabold text-ink">All done for today!</span>
        </div>
      )}

      {loading ? null : items.length === 0 ? (
        <div className="mt-24 text-center text-2xl text-ink/60">
          <div className="mb-4 animate-floaty text-8xl">🌤️</div>
          Nothing scheduled today.
        </div>
      ) : (
        <div className="mx-auto grid max-w-2xl grid-cols-1 gap-6 sm:grid-cols-2">
          {items.map((a) => {
            const isDone = doneIds.includes(a.id)
            return (
              <button
                key={a.id}
                onClick={() => nav(`/play/${a.id}?d=${iso}`)}
                className={`group overflow-hidden rounded-[2rem] bg-white shadow-card ring-1 transition-transform active:scale-[0.97]
                  ${isDone ? 'ring-4 ring-sage' : 'ring-black/[0.04]'}`}
              >
                <div className="relative">
                  <Photo
                    blob={a.coverPhoto}
                    alt={a.name}
                    className={`h-64 w-full object-cover transition ${isDone ? 'opacity-60' : ''}`}
                  />
                  {isDone ? (
                    <>
                      {/* big done check */}
                      <span className="pointer-events-none absolute inset-0 grid place-items-center">
                        <span className="grid h-24 w-24 place-items-center rounded-full bg-sage text-6xl text-white shadow-card">
                          ✓
                        </span>
                      </span>
                      {/* tap to undo */}
                      <span
                        role="button"
                        aria-label="Mark not done"
                        onClick={(e) => {
                          e.stopPropagation()
                          unmark(a.id)
                        }}
                        className="absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-full bg-white/90 text-xl shadow-soft active:scale-90"
                      >
                        ↺
                      </span>
                    </>
                  ) : (
                    <span className="absolute bottom-3 right-3 grid h-12 w-12 place-items-center rounded-full bg-white/90 text-2xl shadow-soft">
                      ▶️
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-center gap-2 px-4 py-5 text-center text-3xl font-extrabold text-ink">
                  {isDone && <span className="text-sage">✓</span>}
                  <span className={isDone ? 'text-ink/60' : ''}>{a.name}</span>
                </div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
