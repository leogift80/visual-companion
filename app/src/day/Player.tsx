import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { getActivity, setActivityDone } from '../db/db'
import type { Activity, Step } from '../db/types'
import PinnedPhoto from '../components/PinnedPhoto'
import { speak, stopSpeaking } from '../speech'
import Celebration from './Celebration'

function localIso(dt: Date): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `${dt.getFullYear()}-${p(dt.getMonth() + 1)}-${p(dt.getDate())}`
}

// What the read-aloud button says: the instruction, then any settings.
function spoken(step: Step): string {
  const facts = (step.facts ?? []).map((f) => `${f.label}: ${f.value}.`).join(' ')
  return [step.text, facts].filter(Boolean).join('. ')
}

// Full-screen step player: one step at a time, dominated by a large photo,
// short text beneath, always-present read-aloud, one big Done button.
export default function Player() {
  const { id } = useParams()
  const [params] = useSearchParams()
  // Which day this run counts toward (passed from the day view). Defaults today.
  const date = params.get('d') || localIso(new Date())
  const nav = useNavigate()
  const [activity, setActivity] = useState<Activity | null>(null)
  const [i, setI] = useState(0)
  const [done, setDone] = useState(false)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    if (!id) return
    getActivity(id).then((a) => {
      if (a) {
        a.steps.sort((s1, s2) => s1.order - s2.order)
        setActivity(a)
      } else nav('/')
    })
    return () => stopSpeaking()
  }, [id, nav])

  const step = activity?.steps[i]

  // Auto-speak each step on arrival. Prefer a recorded audio Blob if present,
  // otherwise text-to-speech.
  useEffect(() => {
    if (!step || done) return
    if (step.audio) {
      const url = URL.createObjectURL(step.audio)
      const el = new Audio(url)
      audioRef.current = el
      el.play().catch(() => speak(spoken(step)))
      return () => {
        el.pause()
        URL.revokeObjectURL(url)
      }
    }
    speak(spoken(step))
    return () => stopSpeaking()
  }, [step, done])

  function repeat() {
    if (!step) return
    if (step.audio && audioRef.current) {
      audioRef.current.currentTime = 0
      audioRef.current.play().catch(() => speak(spoken(step)))
    } else {
      speak(spoken(step))
    }
  }

  function onDone() {
    if (!activity) return
    stopSpeaking()
    if (i + 1 < activity.steps.length) setI(i + 1)
    else {
      // Finished — mark this activity complete for the day.
      setActivityDone(date, activity.id, true)
      setDone(true)
    }
  }

  // An activity with no steps yet (guardian hasn't filled it in) — show a
  // gentle empty state instead of a stuck blank screen.
  if (activity && activity.steps.length === 0)
    return (
      <div className="flex min-h-full flex-col items-center justify-center bg-cream px-8 text-center">
        <div className="mb-4 text-8xl">🌱</div>
        <p className="mb-10 text-2xl font-bold text-ink/60">Nothing here yet.</p>
        <button onClick={() => nav('/')} className="btn-big px-14 py-6 text-3xl">
          🏠 Home
        </button>
      </div>
    )

  if (!activity || !step) return <div className="min-h-full bg-cream" />
  if (done) return <Celebration onHome={() => nav('/')} />

  const total = activity.steps.length

  return (
    <div className="flex min-h-full flex-col bg-cream">
      {/* Top bar: back + calm progress */}
      <div className="flex items-center justify-between px-5 pt-6">
        <button
          onClick={() => nav('/')}
          aria-label="Go back home"
          className="grid h-14 w-14 place-items-center rounded-full bg-white text-2xl text-ink/70 shadow-soft active:scale-95"
        >
          ✕
        </button>
        <div className="flex items-center gap-2 rounded-full bg-white px-4 py-2 shadow-soft">
          {Array.from({ length: total }).map((_, k) => (
            <span
              key={k}
              className={`h-2.5 rounded-full transition-all ${
                k === i ? 'w-6 bg-teal' : k < i ? 'w-2.5 bg-teal/40' : 'w-2.5 bg-sand'
              }`}
            />
          ))}
          <span className="ml-1 text-base font-bold text-ink/60">
            {i + 1}/{total}
          </span>
        </div>
      </div>

      {/* The photo dominates, with any callout pins on top */}
      <div className="flex flex-1 items-center justify-center px-5 py-4">
        <PinnedPhoto
          blob={step.photo}
          pins={step.pins ?? []}
          alt={step.text}
          className="aspect-[4/3] max-h-[52vh] w-full"
        />
      </div>

      {/* Big setting chips (Temperature, Time, …) */}
      {(step.facts ?? []).length > 0 && (
        <div className="flex flex-wrap justify-center gap-3 px-6 pb-1">
          {(step.facts ?? []).map((f, i) => (
            <div key={i} className="rounded-2xl bg-peach/60 px-5 py-2 text-center shadow-soft">
              <div className="text-xs font-bold uppercase tracking-wide text-ink/50">{f.label}</div>
              <div className="text-2xl font-extrabold text-ink">{f.value}</div>
            </div>
          ))}
        </div>
      )}

      {/* Short instruction + always-present speaker */}
      <div className="flex items-center justify-center gap-4 px-6 pt-3">
        <p className="text-center text-4xl font-extrabold leading-tight text-ink">{step.text}</p>
        <button
          onClick={repeat}
          aria-label="Read aloud"
          className="grid h-20 w-20 shrink-0 place-items-center rounded-full bg-peach text-4xl shadow-soft ring-4 ring-peach/30 active:scale-90"
        >
          🔊
        </button>
      </div>

      {/* One big action */}
      <div className="px-6 pb-10 pt-6">
        <button onClick={onDone} className="btn-big w-full py-7 text-4xl">
          {i + 1 < total ? 'Done ✓' : 'Finish 🎉'}
        </button>
      </div>
    </div>
  )
}
