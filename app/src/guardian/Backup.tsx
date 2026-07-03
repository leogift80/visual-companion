import { useRef, useState } from 'react'
import { exportLibrary, importLibrary } from './backupIO'
import { setPin } from './pin'

function todayStamp(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

// Export/Backup is a first-class feature: it is how content survives device
// failure and is handed to a future guardian.
export default function Backup({ onClose }: { onClose: () => void }) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)

  async function doExport() {
    setBusy(true)
    setMsg(null)
    try {
      const blob = await exportLibrary()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `visual-companion-backup-${todayStamp()}.json`
      a.click()
      URL.revokeObjectURL(url)
      setMsg({ kind: 'ok', text: 'Backup downloaded. Keep it somewhere safe.' })
    } catch {
      setMsg({ kind: 'err', text: 'Could not create the backup.' })
    } finally {
      setBusy(false)
    }
  }

  async function doImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = '' // allow re-selecting same file
    if (!file) return
    if (!confirm('Importing REPLACES all current activities with the backup. Continue?')) return
    setBusy(true)
    setMsg(null)
    try {
      const text = await file.text()
      const { count } = await importLibrary(text)
      setMsg({ kind: 'ok', text: `Restored ${count} activit${count === 1 ? 'y' : 'ies'}.` })
    } catch (err) {
      setMsg({ kind: 'err', text: err instanceof Error ? err.message : 'Import failed.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-full bg-cream px-5 pb-24 pt-6">
      <header className="mb-8 flex items-center justify-between">
        <button onClick={onClose} className="rounded-full bg-white px-5 py-3 font-semibold shadow active:scale-95">
          ← Back
        </button>
        <h1 className="text-2xl font-bold text-ink">Backup</h1>
        <div className="w-20" />
      </header>

      <p className="mb-8 text-center text-lg text-ink/60">
        Your activities and photos live only on this device. Export a backup file
        and keep it safe — it restores everything on any device.
      </p>

      <button onClick={doExport} disabled={busy} className="btn-big mb-5 w-full py-6 text-2xl disabled:opacity-50">
        ⬇️ Export backup
      </button>

      <input ref={fileInput} type="file" accept="application/json,.json" hidden onChange={doImport} />
      <button
        onClick={() => fileInput.current?.click()}
        disabled={busy}
        className="w-full rounded-xl2 border-2 border-teal bg-white py-6 text-2xl font-bold text-teal-deep shadow active:scale-95 disabled:opacity-50"
      >
        ⬆️ Import backup
      </button>

      {msg && (
        <p
          className={`mt-8 rounded-xl2 px-5 py-4 text-center text-lg font-semibold ${
            msg.kind === 'ok' ? 'bg-sage/30 text-ink' : 'bg-coral/20 text-ink'
          }`}
        >
          {msg.text}
        </p>
      )}

      <ChangePin />
    </div>
  )
}

// Change the guardian PIN. Only reachable after the PIN gate, so no
// current-PIN prompt — it's a soft gate, not real auth.
function ChangePin() {
  const [pin, setPinValue] = useState('')
  const [confirm, setConfirm] = useState('')
  const [note, setNote] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)

  async function save() {
    setNote(null)
    if (pin.length < 4) return setNote({ kind: 'err', text: 'Use at least 4 digits.' })
    if (pin !== confirm) return setNote({ kind: 'err', text: 'PINs do not match.' })
    await setPin(pin)
    setPinValue('')
    setConfirm('')
    setNote({ kind: 'ok', text: 'PIN updated.' })
  }

  return (
    <div className="mt-10 rounded-xl2 bg-white p-5 shadow-soft">
      <h2 className="mb-3 text-xl font-bold text-ink">🔑 Change PIN</h2>
      <div className="flex flex-wrap items-center gap-3">
        <input
          type="password"
          inputMode="numeric"
          value={pin}
          onChange={(e) => setPinValue(e.target.value.replace(/\D/g, ''))}
          placeholder="New PIN"
          className="w-40 rounded-xl border-2 border-sand px-4 py-3 text-center text-xl tracking-widest"
        />
        <input
          type="password"
          inputMode="numeric"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value.replace(/\D/g, ''))}
          placeholder="Confirm"
          className="w-40 rounded-xl border-2 border-sand px-4 py-3 text-center text-xl tracking-widest"
        />
        <button
          onClick={save}
          className="rounded-full bg-teal px-6 py-3 font-bold text-white shadow active:scale-95"
        >
          Save
        </button>
      </div>
      {note && (
        <p className={`mt-3 text-base font-semibold ${note.kind === 'ok' ? 'text-teal-deep' : 'text-coral'}`}>
          {note.text}
        </p>
      )}
    </div>
  )
}
