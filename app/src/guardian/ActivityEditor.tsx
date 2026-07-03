import { useRef, useState } from 'react'
import { putActivity } from '../db/db'
import type { Activity, Step } from '../db/types'
import Photo from '../components/Photo'
import PinnedPhoto from '../components/PinnedPhoto'
import { shrinkImage } from '../util/image'

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

// Create/edit one activity: name, cover photo, scheduled days, and an ordered
// list of steps (photo + short text + optional audio each).
export default function ActivityEditor({
  activity,
  onClose,
}: {
  activity: Activity
  onClose: () => void
}) {
  const [name, setName] = useState(activity.name)
  const [cover, setCover] = useState<Blob | null>(activity.coverPhoto)
  const [days, setDays] = useState<number[]>(activity.days)
  const [steps, setSteps] = useState<Step[]>(
    [...activity.steps].sort((a, b) => a.order - b.order),
  )
  const coverInput = useRef<HTMLInputElement>(null)

  function toggleDay(d: number) {
    setDays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d]))
  }

  async function pickCover(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (f) setCover(await shrinkImage(f))
  }

  function addStep() {
    setSteps((cur) => [...cur, { order: cur.length, text: '', photo: null, audio: null }])
  }
  function updateStep(idx: number, patch: Partial<Step>) {
    setSteps((cur) => cur.map((s, i) => (i === idx ? { ...s, ...patch } : s)))
  }
  function deleteStep(idx: number) {
    setSteps((cur) => cur.filter((_, i) => i !== idx).map((s, i) => ({ ...s, order: i })))
  }
  function move(idx: number, dir: -1 | 1) {
    setSteps((cur) => {
      const next = [...cur]
      const j = idx + dir
      if (j < 0 || j >= next.length) return cur
      ;[next[idx], next[j]] = [next[j], next[idx]]
      return next.map((s, i) => ({ ...s, order: i }))
    })
  }

  async function save() {
    const updated: Activity = {
      ...activity,
      name: name.trim() || 'Untitled',
      coverPhoto: cover,
      days,
      steps: steps.map((s, i) => ({ ...s, order: i })),
    }
    await putActivity(updated)
    onClose()
  }

  return (
    <div className="min-h-full bg-cream px-5 pb-32 pt-6">
      <header className="mb-6 flex items-center justify-between">
        <button onClick={onClose} className="rounded-full bg-white px-5 py-3 font-semibold shadow active:scale-95">
          ← Back
        </button>
        <h1 className="text-2xl font-bold text-ink">Edit activity</h1>
        <button onClick={save} className="rounded-full bg-teal px-6 py-3 font-bold text-white shadow active:scale-95">
          Save
        </button>
      </header>

      {/* Name */}
      <label className="mb-2 block text-lg font-semibold text-ink/70">Name</label>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="mb-6 w-full rounded-xl2 border-2 border-sand bg-white px-5 py-4 text-xl"
      />

      {/* Cover */}
      <label className="mb-2 block text-lg font-semibold text-ink/70">Cover photo</label>
      <div className="mb-6 flex items-center gap-4">
        <Photo blob={cover} alt="cover" className="h-28 w-28 rounded-xl2 object-cover" />
        <input ref={coverInput} type="file" accept="image/*" hidden onChange={pickCover} />
        <button
          onClick={() => coverInput.current?.click()}
          className="rounded-xl2 bg-white px-5 py-4 font-semibold shadow active:scale-95"
        >
          📷 Choose photo
        </button>
        {cover && (
          <button onClick={() => setCover(null)} className="text-coral underline">
            remove
          </button>
        )}
      </div>

      {/* Days */}
      <label className="mb-2 block text-lg font-semibold text-ink/70">Scheduled days</label>
      <div className="mb-8 flex flex-wrap gap-2">
        {DAY_NAMES.map((d, i) => (
          <button
            key={i}
            onClick={() => toggleDay(i)}
            className={`h-14 w-14 rounded-full font-bold shadow active:scale-95 ${
              days.includes(i) ? 'bg-teal text-white' : 'bg-white text-ink/60'
            }`}
          >
            {d}
          </button>
        ))}
      </div>

      {/* Steps */}
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-xl font-bold text-ink">Steps</h2>
        <button onClick={addStep} className="rounded-full bg-teal px-5 py-2 font-semibold text-white active:scale-95">
          ➕ Add step
        </button>
      </div>

      <div className="space-y-4">
        {steps.map((s, idx) => (
          <StepRow
            key={idx}
            index={idx}
            step={s}
            isFirst={idx === 0}
            isLast={idx === steps.length - 1}
            onChange={(patch) => updateStep(idx, patch)}
            onDelete={() => deleteStep(idx)}
            onMove={(dir) => move(idx, dir)}
          />
        ))}
        {steps.length === 0 && (
          <p className="py-8 text-center text-lg text-ink/50">No steps yet. Add the first one.</p>
        )}
      </div>
    </div>
  )
}

function StepRow({
  index,
  step,
  isFirst,
  isLast,
  onChange,
  onDelete,
  onMove,
}: {
  index: number
  step: Step
  isFirst: boolean
  isLast: boolean
  onChange: (patch: Partial<Step>) => void
  onDelete: () => void
  onMove: (dir: -1 | 1) => void
}) {
  const photoInput = useRef<HTMLInputElement>(null)
  const audioInput = useRef<HTMLInputElement>(null)

  async function pickPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (f) onChange({ photo: await shrinkImage(f) })
  }
  function pickAudio(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (f) onChange({ audio: f })
  }

  // --- in-app voice recording (record your own instruction) ---
  const [recorder, setRecorder] = useState<MediaRecorder | null>(null)
  const [micError, setMicError] = useState(false)

  async function toggleRecord() {
    if (recorder) {
      recorder.stop() // onstop saves the blob and releases the mic
      return
    }
    setMicError(false)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      // Safari records audio/mp4; Chrome/Firefox audio/webm.
      const mime = MediaRecorder.isTypeSupported('audio/mp4')
        ? 'audio/mp4'
        : MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : ''
      const rec = new MediaRecorder(stream, mime ? { mimeType: mime } : undefined)
      const chunks: BlobPart[] = []
      rec.ondataavailable = (e) => {
        if (e.data.size) chunks.push(e.data)
      }
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop())
        if (chunks.length) onChange({ audio: new Blob(chunks, { type: rec.mimeType || 'audio/webm' }) })
        setRecorder(null)
      }
      rec.start()
      setRecorder(rec)
    } catch {
      // Mic denied or insecure origin — the file picker still works.
      setMicError(true)
    }
  }

  function playAudio() {
    if (!step.audio) return
    const url = URL.createObjectURL(step.audio)
    const el = new Audio(url)
    el.onended = () => URL.revokeObjectURL(url)
    el.play().catch(() => URL.revokeObjectURL(url))
  }

  const [showAnno, setShowAnno] = useState(false)
  const facts = step.facts ?? []
  const pins = step.pins ?? []

  function addPin(x: number, y: number) {
    const text = window.prompt('Label text (e.g. "Temperature: 305 F")')?.trim()
    if (text) onChange({ pins: [...pins, { x, y, text }] })
  }
  function delPin(i: number) {
    onChange({ pins: pins.filter((_, k) => k !== i) })
  }
  function moveTip(i: number, x: number, y: number) {
    onChange({ pins: pins.map((p, k) => (k === i ? { ...p, x, y } : p)) })
  }
  function moveLabel(i: number, lx: number, ly: number) {
    onChange({ pins: pins.map((p, k) => (k === i ? { ...p, lx, ly } : p)) })
  }
  function addFact() {
    onChange({ facts: [...facts, { label: '', value: '' }] })
  }
  function setFact(i: number, patch: Partial<{ label: string; value: string }>) {
    onChange({ facts: facts.map((f, k) => (k === i ? { ...f, ...patch } : f)) })
  }
  function delFact(i: number) {
    onChange({ facts: facts.filter((_, k) => k !== i) })
  }

  return (
    <div className="rounded-xl2 bg-white p-4 shadow">
      <div className="flex items-start gap-4">
        <div className="flex flex-col items-center gap-1 pt-1">
          <button onClick={() => onMove(-1)} disabled={isFirst} className="text-2xl disabled:opacity-20">▲</button>
          <span className="text-sm font-bold text-ink/40">{index + 1}</span>
          <button onClick={() => onMove(1)} disabled={isLast} className="text-2xl disabled:opacity-20">▼</button>
        </div>

        <button onClick={() => photoInput.current?.click()} className="shrink-0">
          <Photo blob={step.photo} alt="" className="h-24 w-24 rounded-xl object-cover" />
        </button>
        <input ref={photoInput} type="file" accept="image/*" hidden onChange={pickPhoto} />

        <div className="min-w-0 flex-1">
          <textarea
            value={step.text}
            onChange={(e) => onChange({ text: e.target.value })}
            placeholder="Short instruction…"
            rows={2}
            className="w-full resize-none rounded-xl border-2 border-sand px-3 py-2 text-lg"
          />
          <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
            <button
              onClick={toggleRecord}
              className={`rounded-full px-3 py-1 font-semibold ${
                recorder ? 'animate-pulse bg-coral text-white' : 'bg-sand'
              }`}
            >
              {recorder ? '⏹ Stop recording' : '🎙️ Record voice'}
            </button>
            <input ref={audioInput} type="file" accept="audio/*" hidden onChange={pickAudio} />
            <button onClick={() => audioInput.current?.click()} className="rounded-full bg-sand px-3 py-1 font-semibold">
              🎤 {step.audio ? 'Replace audio' : 'Audio file'}
            </button>
            {step.audio && (
              <button onClick={playAudio} className="rounded-full bg-sage/40 px-3 py-1 font-semibold">
                ▶ Play
              </button>
            )}
            {micError && <span className="text-coral">Mic not available — use a file.</span>}
            {step.audio && (
              <button onClick={() => onChange({ audio: null })} className="text-coral underline">
                remove audio
              </button>
            )}
            <button
              onClick={() => setShowAnno((v) => !v)}
              className="rounded-full bg-sand px-3 py-1 font-semibold"
            >
              🏷️ Labels & settings{facts.length + pins.length > 0 ? ` (${facts.length + pins.length})` : ''}
            </button>
            <button onClick={onDelete} className="ml-auto text-coral underline">
              delete step
            </button>
          </div>
        </div>
      </div>

      {showAnno && (
        <div className="mt-4 space-y-5 rounded-xl2 bg-cream p-4">
          {/* Pins: tap the photo to drop a callout label */}
          <div>
            <div className="mb-2 text-sm font-bold text-ink/60">
              Tap to add a label. Drag the label to angle the arrow; drag the small
              ring to point the tip.
            </div>
            <PinnedPhoto
              blob={step.photo}
              pins={pins}
              onPlace={addPin}
              onMoveTip={moveTip}
              onMoveLabel={moveLabel}
              className="aspect-[4/3] w-full"
            />
            {pins.length > 0 && (
              <div className="mt-2 space-y-1">
                {pins.map((p, i) => (
                  <div key={i} className="flex items-center gap-2 text-sm">
                    <span className="h-3 w-3 rounded-full bg-coral" />
                    <span className="flex-1 truncate">{p.text}</span>
                    <button onClick={() => delPin(i)} className="text-coral underline">
                      remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Facts: big setting chips shown in the player */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-bold text-ink/60">Settings (Temperature, Time…)</span>
              <button onClick={addFact} className="rounded-full bg-teal px-3 py-1 text-sm font-semibold text-white">
                ➕ Add
              </button>
            </div>
            <div className="space-y-2">
              {facts.map((f, i) => (
                <div key={i} className="flex items-center gap-2">
                  <input
                    value={f.label}
                    onChange={(e) => setFact(i, { label: e.target.value })}
                    placeholder="Label"
                    className="w-2/5 rounded-lg border-2 border-sand px-2 py-1 text-sm"
                  />
                  <input
                    value={f.value}
                    onChange={(e) => setFact(i, { value: e.target.value })}
                    placeholder="Value"
                    className="flex-1 rounded-lg border-2 border-sand px-2 py-1 text-sm"
                  />
                  <button onClick={() => delFact(i)} className="text-coral underline text-sm">
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
