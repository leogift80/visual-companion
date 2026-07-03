// Read-aloud via the browser's built-in speech synthesis. Offline, zero deps.
// If a step has its own recorded audio Blob, prefer that (set in Player); this
// is the text-to-speech fallback and the always-present speaker button.

export function speak(text: string) {
  if (!('speechSynthesis' in window) || !text.trim()) return
  // Cancel anything mid-sentence so taps feel instant and never overlap.
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.rate = 0.9 // a touch slower, calmer
  u.pitch = 1
  u.lang = 'en-US'
  window.speechSynthesis.speak(u)
}

export function stopSpeaking() {
  if ('speechSynthesis' in window) window.speechSynthesis.cancel()
}
