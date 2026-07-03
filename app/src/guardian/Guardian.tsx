import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { deleteActivity, getAllActivities, nextOrder, putActivity } from '../db/db'
import type { Activity } from '../db/types'
import { newId } from '../util/crypto'
import Photo from '../components/Photo'
import PinGate from './PinGate'
import ActivityEditor from './ActivityEditor'
import Backup from './Backup'

type View = { name: 'list' } | { name: 'edit'; activity: Activity } | { name: 'backup' }

export default function Guardian() {
  const [unlocked, setUnlocked] = useState(false)
  const [view, setView] = useState<View>({ name: 'list' })
  const [activities, setActivities] = useState<Activity[]>([])
  const nav = useNavigate()

  async function refresh() {
    setActivities(await getAllActivities())
  }
  useEffect(() => {
    if (unlocked) refresh()
  }, [unlocked])

  if (!unlocked) return <PinGate onUnlock={() => setUnlocked(true)} />

  if (view.name === 'edit')
    return (
      <ActivityEditor
        activity={view.activity}
        onClose={async () => {
          await refresh()
          setView({ name: 'list' })
        }}
      />
    )

  if (view.name === 'backup')
    return <Backup onClose={async () => {
      await refresh()
      setView({ name: 'list' })
    }} />

  async function newActivity() {
    const a: Activity = {
      id: newId(),
      name: 'New activity',
      coverPhoto: null,
      days: [],
      order: await nextOrder(),
      steps: [],
    }
    await putActivity(a)
    setView({ name: 'edit', activity: a })
  }

  async function remove(a: Activity) {
    if (!confirm(`Delete "${a.name}"? This cannot be undone.`)) return
    await deleteActivity(a.id)
    refresh()
  }

  // Clone an activity (steps, photos, schedule) — handy for making variants
  // without rebuilding from scratch. Blobs are safely shared/copied by IDB.
  async function duplicate(a: Activity) {
    const copy: Activity = {
      ...a,
      id: newId(),
      name: `${a.name} copy`,
      order: await nextOrder(),
      steps: a.steps.map((s) => ({ ...s })),
    }
    await putActivity(copy)
    refresh()
  }

  return (
    <div className="min-h-full bg-cream px-5 pb-24 pt-6">
      <header className="mb-6 flex items-center justify-between">
        <button
          onClick={() => nav('/')}
          className="rounded-full bg-white px-5 py-3 text-lg font-semibold shadow active:scale-95"
        >
          ← Home
        </button>
        <h1 className="text-2xl font-bold text-ink">Guardian</h1>
        <button
          onClick={() => setView({ name: 'backup' })}
          className="rounded-full bg-white px-5 py-3 text-lg font-semibold shadow active:scale-95"
        >
          💾 Backup
        </button>
      </header>

      <button onClick={newActivity} className="btn-big mb-6 w-full py-5 text-2xl">
        ➕ New activity
      </button>

      <div className="space-y-4">
        {activities.map((a) => (
          <div key={a.id} className="flex items-center gap-4 rounded-xl2 bg-white p-3 shadow">
            <Photo blob={a.coverPhoto} alt={a.name} className="h-20 w-20 shrink-0 rounded-xl object-cover" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-xl font-bold text-ink">{a.name}</div>
              <div className="text-sm text-ink/50">
                {a.steps.length} steps · {daysLabel(a.days)}
              </div>
            </div>
            <button
              onClick={() => setView({ name: 'edit', activity: a })}
              className="rounded-full bg-teal px-5 py-3 font-semibold text-white active:scale-95"
            >
              Edit
            </button>
            <button
              onClick={() => duplicate(a)}
              aria-label="Duplicate"
              className="rounded-full bg-sand px-4 py-3 text-xl active:scale-95"
            >
              📄
            </button>
            <button
              onClick={() => remove(a)}
              aria-label="Delete"
              className="rounded-full bg-coral/20 px-4 py-3 text-xl active:scale-95"
            >
              🗑️
            </button>
          </div>
        ))}
        {activities.length === 0 && (
          <p className="mt-12 text-center text-xl text-ink/50">No activities yet. Add one above.</p>
        )}
      </div>
    </div>
  )
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
function daysLabel(days: number[]): string {
  if (days.length === 0) return 'no days set'
  if (days.length === 7) return 'every day'
  return [...days].sort().map((d) => DAY_NAMES[d]).join(' ')
}
