import { getAllActivities } from '../db/db'

// Basic RAG: turn the stored library into small text chunks, score them against
// the question by keyword overlap, and return the most relevant ones as context.
// No photos/audio are sent — only the short text, which is all the model needs.

interface Chunk {
  text: string
  score: number
}

function tokens(s: string): string[] {
  return s.toLowerCase().match(/[a-z0-9]+/g) ?? []
}

export async function buildContext(question: string, maxChunks = 6): Promise<string> {
  const activities = await getAllActivities()
  const qWords = new Set(tokens(question))

  const chunks: Chunk[] = []
  for (const a of activities) {
    const stepLines = a.steps
      .sort((x, y) => x.order - y.order)
      .map((s, i) => `  ${i + 1}. ${s.text}`)
      .join('\n')
    const text = `Activity: ${a.name}\nDays: ${a.days.join(',')}\nSteps:\n${stepLines}`
    const overlap = tokens(text).filter((w) => qWords.has(w)).length
    chunks.push({ text, score: overlap })
  }

  // If nothing matches, still send a few activities so the model has grounding.
  chunks.sort((a, b) => b.score - a.score)
  const picked = chunks.slice(0, maxChunks).map((c) => c.text)
  return picked.join('\n\n---\n\n')
}
