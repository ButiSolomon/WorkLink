# Lekwa WorkLink demo app (no backend)

A working demo of Lekwa WorkLink for job seekers, employers, tradespeople and admins.
Everything is saved only on the phone or computer that opens it (browser storage). There are no real jobs, people or payments.

This started as a workspace made with Grok from the first single-file demo (`apps/demo`), then was cleaned up and upgraded:
the Grok hosting plumbing was removed, the new logo and PWA icons were added, and it now builds as a plain static site.

## Try it

- **One file you can send to a phone:** run `npm run build:single`, then open `dist-single/index.html`.
- **Installable web app (PWA) with offline support:** run `npm run build` and upload the `dist/` folder to any static host
  (Vercel, Netlify, Cloudflare Pages or GitHub Pages). On Vercel, set the Root Directory to `apps/demo-app`.

## For developers

```bash
cd apps/demo-app
npm install
npm run dev          # http://localhost:5173
npm test             # scam-phrase filter tests
npm run typecheck
```

Code layout: `src/components/worklink/` (screens per role), `src/lib/worklink/` (store, seed data, translations, CV PDF).
The data model in `src/lib/worklink/types.ts` mirrors the Supabase schema plan, so screens can move to `apps/web` later.
