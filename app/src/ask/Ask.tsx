import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { buildContext } from './rag'
import { askRelay, type AnswerStyle } from './relay'
import { speak, stopSpeaking } from '../speech'

type State =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'answer'; text: string }
  | { kind: 'unavailable' }

// AI Q&A for both the child and the guardian. Two answer styles. If the relay is
// unreachable, it shows a gentle "not available" state and nothing else breaks.
export default function Ask() {
  const nav = useNavigate()
  const [question, setQuestion] = useState('')
  const [style, setStyle] = useState<AnswerStyle>('simple')
  const [state, setState] = useState<State>({ kind: 'idle' })

  async function ask() {
    if (!question.trim()) return
    stopSpeaking()
    setState({ kind: 'loading' })
    try {
      const context = await buildContext(question)
      const answer = await askRelay(question, context, style)
      setState({ kind: 'answer', text: answer })
      if (style === 'simple') speak(answer)
    } catch {
      // Relay down, network off, bad response — all collapse to one calm state.
      setState({ kind: 'unavailable' })
    }
  }

  return (
    <div className="min-h-full bg-cream px-5 pb-24 pt-6">
      <header className="mb-6 flex items-center justify-between">
        <button
          onClick={() => {
            stopSpeaking()
            nav('/')
          }}
          className="grid h-14 w-14 place-items-center rounded-full bg-white text-2xl shadow active:scale-95"
        >
          ✕
        </button>
        <h1 className="text-2xl font-bold text-ink">Ask a question</h1>
        <div className="w-14" />
      </header>

      {/* Answer style */}
      <div className="mb-4 flex gap-2">
        <StyleBtn active={style === 'simple'} onClick={() => setStyle('simple')}>
          😊 Simple
        </StyleBtn>
        <StyleBtn active={style === 'full'} onClick={() => setStyle('full')}>
          📖 Detailed
        </StyleBtn>
      </div>

      <textarea
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
        placeholder="Type your question…"
        rows={3}
        className="mb-4 w-full resize-none rounded-xl2 border-2 border-sand bg-white px-5 py-4 text-xl"
      />

      <button
        onClick={ask}
        disabled={state.kind === 'loading'}
        className="btn-big w-full py-5 text-2xl disabled:opacity-50"
      >
        {state.kind === 'loading' ? 'Thinking…' : 'Ask 💬'}
      </button>

      {state.kind === 'answer' && (
        <div className="mt-8 rounded-xl2 bg-white p-6 shadow">
          <p className="whitespace-pre-wrap text-2xl leading-relaxed text-ink">{state.text}</p>
          <button
            onClick={() => speak(state.text)}
            aria-label="Read answer aloud"
            className="mt-5 grid h-16 w-16 place-items-center rounded-full bg-peach text-3xl shadow active:scale-95"
          >
            🔊
          </button>
        </div>
      )}

      {state.kind === 'unavailable' && (
        <div className="mt-8 rounded-xl2 bg-sand p-6 text-center">
          <div className="mb-3 text-5xl">🌙</div>
          <p className="text-xl font-semibold text-ink/70">
            Answers aren't available right now.
          </p>
          <p className="mt-1 text-lg text-ink/50">Everything else still works.</p>
        </div>
      )}
    </div>
  )
}

function StyleBtn({
  active,
  onClick,
  children,
}: {
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      className={`flex-1 rounded-xl2 py-3 text-lg font-bold shadow active:scale-95 ${
        active ? 'bg-teal text-white' : 'bg-white text-ink/60'
      }`}
    >
      {children}
    </button>
  )
}
