// Thin client for the serverless AI relay. The relay holds the Anthropic API
// key; the app never sees it. This is the ONLY outbound dependency in the app,
// and it is allowed to fail without affecting anything else.

export type AnswerStyle = 'simple' | 'full'

export class RelayUnavailable extends Error {
  constructor() {
    super('relay-unavailable')
  }
}

const RELAY_URL = import.meta.env.VITE_RELAY_URL?.trim()

export function relayConfigured(): boolean {
  return !!RELAY_URL
}

export async function askRelay(
  question: string,
  context: string,
  style: AnswerStyle,
): Promise<string> {
  if (!RELAY_URL) throw new RelayUnavailable()

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 20_000)
  try {
    const res = await fetch(RELAY_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question, context, style }),
      signal: controller.signal,
    })
    if (!res.ok) throw new RelayUnavailable()
    const data = (await res.json()) as { answer?: string }
    if (!data.answer) throw new RelayUnavailable()
    return data.answer
  } catch {
    // Network error, abort, bad JSON — all collapse to a single gentle state.
    throw new RelayUnavailable()
  } finally {
    clearTimeout(timeout)
  }
}
