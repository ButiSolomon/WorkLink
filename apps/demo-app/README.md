# Lekwa WorkLink demo app (no backend)

A working demo of Lekwa WorkLink for job seekers, employers, tradespeople and admins.
Everything is saved only on the phone or computer that opens it (browser storage). There are no real jobs, people or payments.

This started as a workspace made with Grok from the first single-file demo (`apps/demo`), then was cleaned up and upgraded:
the Grok hosting plumbing was removed, the new logo and PWA icons were added, and it now builds as a plain static site.

## What's in it

- **Job seekers:** search by area (Standerton, Sakhile, Morgenzon, Thuthukani, Lekwa farms), apply free, quick CV and PDF,
  WhatsApp job alerts with "reply APPLY" (a preview, no real messages are sent), and a **Learn** tab for learnerships,
  internships and free courses.
- **Find a worker:** free list of tradespeople with ID-checked badges, star ratings and reviews, photos of their work and a
  voice intro (no CV needed). Customers post an "I need someone" request and get quotes; they then talk and pay directly
  on WhatsApp. WorkLink never holds money.
- **Scam protection:** report a job, a tradesperson, a request or a phone call. Admins review every report.
- **Light on data:** employer and admin screens load only when opened, demo photos are drawn instead of downloaded,
  and Data saver hides uploaded photos until tapped.

## Try it

- **One file you can send to a phone:** run `npm run build:single`, then open `dist-single/index.html`.
- **Installable web app (PWA) with offline support:** run `npm run build` and upload the `dist/` folder to any static host
  (Vercel, Netlify, Cloudflare Pages or GitHub Pages). On Vercel, set the Root Directory to `apps/demo-app`.

## For developers

```bash
cd apps/demo-app
npm install
npm run dev          # http://localhost:5173
npm test             # scam filter, ratings, quotes and request tests
npm run typecheck
```

Code layout: `src/components/worklink/` (screens per role), `src/lib/worklink/` (store, seed data, translations, CV PDF).
The data model in `src/lib/worklink/types.ts` mirrors the Supabase schema plan, so screens can move to `apps/web` later.
