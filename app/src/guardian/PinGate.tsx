import { useEffect, useState } from 'react'
import { checkPin, hasPin, setPin } from './pin'

// Gate shown before guardian access. First run: set a PIN. After: enter it.
export default function PinGate({ onUnlock }: { onUnlock: () => void }) {
  const [mode, setMode] = useState<'loading' | 'set' | 'enter'>('loading')
  const [pin, setPinValue] = useState('')
  const [confirm, setConfirm] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    hasPin().then((exists) => setMode(exists ? 'enter' : 'set'))
  }, [])

  async function submit() {
    setError('')
    if (mode === 'set') {
      if (pin.length < 4) return setError('Use at least 4 digits.')
      if (pin !== confirm) return setError('PINs do not match.')
      await setPin(pin)
      onUnlock()
    } else {
      if (await checkPin(pin)) onUnlock()
      else {
        setError('Wrong PIN.')
        setPinValue('')
      }
    }
  }

  if (mode === 'loading') return <div className="min-h-full bg-cream" />

  return (
    <div className="flex min-h-full flex-col items-center justify-center bg-cream px-8">
      <div className="mb-6 text-6xl">🔒</div>
      <h1 className="mb-2 text-3xl font-bold text-ink">
        {mode === 'set' ? 'Create a Guardian PIN' : 'Guardian PIN'}
      </h1>
      <p className="mb-8 text-center text-lg text-ink/60">
        {mode === 'set'
          ? 'One trusted person. Keep it safe — it protects the activities.'
          : 'Enter your PIN to manage activities.'}
      </p>

      <input
        type="password"
        inputMode="numeric"
        autoFocus
        value={pin}
        onChange={(e) => setPinValue(e.target.value.replace(/\D/g, ''))}
        placeholder="PIN"
        className="mb-4 w-64 rounded-xl2 border-2 border-sand bg-white px-5 py-4 text-center text-2xl tracking-widest"
      />
      {mode === 'set' && (
        <input
          type="password"
          inputMode="numeric"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value.replace(/\D/g, ''))}
          placeholder="Confirm PIN"
          className="mb-4 w-64 rounded-xl2 border-2 border-sand bg-white px-5 py-4 text-center text-2xl tracking-widest"
        />
      )}
      {error && <p className="mb-4 text-lg font-semibold text-coral">{error}</p>}

      <button onClick={submit} className="btn-big w-64 py-4 text-2xl">
        {mode === 'set' ? 'Save' : 'Unlock'}
      </button>
    </div>
  )
}
