import { useEffect } from 'react'
import { speak } from '../speech'

// Gentle celebration. No score, no timer, no fail state — ever.
export default function Celebration({ onHome }: { onHome: () => void }) {
  useEffect(() => {
    speak('All done! Great job.')
  }, [])

  return (
    <div className="flex min-h-full flex-col items-center justify-center bg-gradient-to-b from-sage/40 to-cream px-8 text-center">
      <div className="animate-floaty text-[9rem] leading-none">🌟</div>

      {/* soft sparkles */}
      <div className="pointer-events-none -mt-4 flex gap-6 text-4xl">
        <span className="animate-sparkle" style={{ animationDelay: '0s' }}>✨</span>
        <span className="animate-sparkle" style={{ animationDelay: '0.4s' }}>💛</span>
        <span className="animate-sparkle" style={{ animationDelay: '0.8s' }}>✨</span>
      </div>

      <h1 className="animate-popin mt-6 text-6xl font-extrabold text-ink">All done!</h1>

      <button onClick={onHome} className="btn-big mt-12 px-14 py-6 text-3xl">
        🏠 Home
      </button>
    </div>
  )
}
