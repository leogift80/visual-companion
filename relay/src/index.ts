// Cloudflare Worker — the AI relay. Holds the Anthropic API key as a secret and
// forwards questions to the Anthropic Messages API. The app never sees the key.
// This whole file is the disposable convenience layer: if it's down, the task
// app is completely unaffected.

interface Env {
  ANTHROPIC_API_KEY: string
  ALLOWED_ORIGIN?: string
}

const MODEL = 'claude-haiku-4-5-20251001'

function cors(origin: string) {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  }
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const allowed = env.ALLOWED_ORIGIN || '*'
    const headers = { ...cors(allowed), 'Content-Type': 'application/json' }

    if (request.method === 'OPTIONS') return new Response(null, { headers: cors(allowed) })

    // Server-side origin check. CORS headers only advise browsers; this actually
    // rejects mismatched callers so a leaked Worker URL can't be used from other
    // sites. (A non-browser caller can still fake an Origin header — the spend
    // cap on the API account and Cloudflare rate limiting are the backstops.)
    if (allowed !== '*' && request.method === 'POST') {
      const origin = request.headers.get('Origin')
      if (origin !== allowed) {
        return new Response(JSON.stringify({ error: 'forbidden' }), { status: 403, headers })
      }
    }

    // Health check — hit this in a browser to confirm the relay is up and that
    // the API key secret is set. Needs no key, returns no secrets.
    if (request.method === 'GET')
      return new Response(
        JSON.stringify({ ok: true, model: MODEL, hasKey: !!env.ANTHROPIC_API_KEY }),
        { headers },
      )

    if (request.method !== 'POST')
      return new Response(JSON.stringify({ error: 'POST only' }), { status: 405, headers })

    let body: { question?: string; context?: string; style?: 'simple' | 'full' }
    try {
      body = await request.json()
    } catch {
      return new Response(JSON.stringify({ error: 'bad json' }), { status: 400, headers })
    }

    const question = (body.question ?? '').slice(0, 2000)
    const context = (body.context ?? '').slice(0, 20000)
    const simple = body.style !== 'full'
    if (!question.trim())
      return new Response(JSON.stringify({ error: 'no question' }), { status: 400, headers })

    const system = simple
      ? `You help a young person who reads at a limited level. Answer ONLY from the activity information provided. Use very short, simple, kind sentences. One or two sentences maximum. No lists. If the answer isn't in the information, gently say you don't know.`
      : `You are a helpful assistant for a guardian managing daily activities for a young person on the autism spectrum. Answer based on the activity information provided. Be clear, practical, and concise. If the answer isn't in the information, say so.`

    const userMsg = `Activity information:\n\n${context}\n\nQuestion: ${question}`

    try {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': env.ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: MODEL,
          max_tokens: simple ? 150 : 600,
          system,
          messages: [{ role: 'user', content: userMsg }],
        }),
      })

      if (!res.ok) {
        const detail = (await res.text()).slice(0, 300)
        return new Response(JSON.stringify({ error: 'upstream', detail }), { status: 502, headers })
      }

      const data = (await res.json()) as { content?: Array<{ type: string; text?: string }> }
      const answer = (data.content ?? [])
        .filter((b) => b.type === 'text')
        .map((b) => b.text)
        .join('')
        .trim()

      return new Response(JSON.stringify({ answer }), { headers })
    } catch (err) {
      return new Response(JSON.stringify({ error: 'relay failure', detail: String(err) }), {
        status: 502,
        headers,
      })
    }
  },
}
