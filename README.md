# Visual Companion

A picture-first, installable web app (PWA) that walks someone through daily activities **one photo at a time**. Built for people who do best with images over text — children, people on the autism spectrum, anyone who benefits from a visual schedule. Runs **fully offline** on an iPad (or any device) once installed. Free and open source.

## Just want to use it? (no tech skills needed)

The app is free to use at:

**https://visual-companion.pages.dev**

1. Open that link — **iPhone/iPad: use Safari · Android: use Chrome · Computer: use Chrome or Edge**
2. Install it: iPhone/iPad → Share button → **Add to Home Screen**. Android/Computer → tap **Install** when offered (or the install icon in the address bar)
3. Open it from the new icon. That's it — it now works completely offline, forever.

Your activities, photos, and audio stay **on your device only** — nothing is ever uploaded anywhere. Two habits keep your content safe: always open it from the installed icon, and once you've built your activities, do Guardian → 💾 Backup → **Export** and keep that file somewhere safe (it restores everything on any device).

Two parts, **deliberately separate lifespans**:

- **The task app** — runs untended for years: no server, no account, no subscription, fully offline. This is the core.
- **The AI Q&A** — an optional convenience layer that is *allowed to fail* without ever affecting the task app.

The app has exactly one outbound dependency (the AI relay), wrapped so its absence is a gentle "not available" and nothing else breaks. Everything the user needs — activities, step photos, audio — lives in **IndexedDB on the device**, never fetched over the network.

## Features

**Kid mode (default, picture-first)**
- Month **calendar** home; each day shows little cover-photo thumbnails of what's on. Tap a day → its activities as big photo cards.
- **Step player:** one step at a time, dominated by a large photo, short text beneath, always-present 🔊 read-aloud (browser speech synthesis, auto-speaks on arrival). One big **Done** advances. Calm dot progress.
- Each step can carry **arrow callouts pinned on the photo** (drag the label to set the angle) and big **setting chips** (Temperature, Time…), like a printed instruction card.
- Ends on a gentle "All done!" celebration. **No scores, no timers, no fail states, ever.**

**Guardian mode (behind a PIN)**
- Create/edit/delete activities: name, cover photo, scheduled weekdays, ordered steps (photo + short text + optional audio + pins/settings).
- Quick-assign an activity to a weekday straight from a calendar day.
- **Backup (first-class):** export the whole library — activities, steps, photos, audio — to one self-describing JSON file; import it on any device. This is how content survives device failure and is handed to a new guardian.

**AI Q&A (optional)**
- A question box for both the user (simple, short, read-aloud) and the guardian (fuller answers). Builds context from the stored activities (basic RAG) and asks via a serverless relay.
- Relay unreachable → gentle "not available right now"; everything else keeps working.

## Tech stack

| Concern | Choice |
|---|---|
| Build | Vite + React + TypeScript |
| Styling | Tailwind (soft, calm palette; rounded system font) |
| Local storage | IndexedDB via `idb` — photos/audio stored inline as Blobs |
| Offline / install | `vite-plugin-pwa` (Workbox) — service worker precaches the app shell |
| Read-aloud | `window.speechSynthesis` — built-in, offline, zero dep |
| AI relay (optional) | Cloudflare Worker — holds the API key as a secret |

## Quick start

```bash
cd app
npm install
npm run dev          # http://localhost:5173
```

Build a static site:
```bash
npm run build        # → app/dist/  (plain static files)
```

## Deploy (any static host)

A PWA needs **HTTPS** to install on iOS. Host the `app/dist/` folder anywhere — Cloudflare Pages, Netlify, GitHub Pages, etc.

Cloudflare Pages via CLI:
```bash
cd app
npm run build
npx wrangler pages deploy dist --project-name <your-project> --branch main
```

**Install on a device:** open the URL in **Safari** (iOS) or Chrome → **Add to Home Screen / Install**. Loads once, then runs offline. It only re-contacts the host when you deploy a new build.

## Moving content between devices

Data is per-device. To copy a library: Guardian → 💾 **Backup → Export** → transfer the `.json` (AirDrop/email/Files) → on the other device Guardian → **Import**. Backups from earlier builds import fine (the schema is versioned).

## Optional: the AI relay

The relay keeps the Anthropic API key off the client. It's a separate deployable with its own lifecycle.

```bash
cd relay
npm install
npx wrangler login
npx wrangler secret put ANTHROPIC_API_KEY     # your key — lives only as a Worker secret
npx wrangler deploy                            # prints the Worker URL
```
Then set `VITE_RELAY_URL` in `app/.env` (see `app/.env.example`), rebuild + redeploy `dist/`. Model is set by `MODEL` in `relay/src/index.ts`. Health check: open the Worker URL in a browser → `{"ok":true,...}`.

Leave `VITE_RELAY_URL` unset and the app works fully — the AI box just shows "not available."

## Project layout

```
app/      the PWA — the long-lived task app
relay/    optional Cloudflare Worker for AI Q&A (separate deploy)
```

## Design principles

- **Picture-first.** Minimal words, big targets, high contrast. The photo is the content.
- **Calm.** No scores, no timers, no fail states. Soft palette, rounded shapes, one clear action per screen.
- **Durable.** The task app has zero hard dependency on any server. Content lives on the device and in a plain-JSON backup.

## License

MIT — see [LICENSE](LICENSE). Contributions welcome.
