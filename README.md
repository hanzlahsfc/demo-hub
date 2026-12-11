# Cemzlah Demo Lab

Live demo directory for **demo.cemzlah.com**: a landing page plus one full-screen route per demo.

## How routing works

- `/` — landing page: search, tag filters and the demo grid (data from `demos.public.json`, no demo URLs in it).
- `/<slug>` — viewer shell (back link, demo name, full-screen toggle) with the demo in an iframe.
- `/az-food-corner/app/*` — AZ Food Corner is served from our own domain through a Vercel rewrite
  to its deployment, which is built with `basePath: /az-food-corner/app`. Its URLs never leave this domain.

`vercel.json` provides `cleanUrls`, the AZ rewrite, `noindex`, and cache rules: screenshots for a day,
JS/CSS always revalidated, `/sw.js` never cached.

`/sw.js` is a self-retiring worker. An older app on this origin left a Workbox worker that served its
own cached HTML for every navigation; this file deletes caches, unregisters itself and reloads tabs.

## Structure

```
demo-hub/
├── demos.json             # source of truth (includes real demo URLs)
├── demos.public.json      # generated, URL-free copy the landing page fetches
├── index.html             # landing page
├── <slug>.html            # generated viewer page per demo
├── sw.js                  # retires old service workers
├── vercel.json            # clean URLs, rewrites, headers
├── assets/
│   ├── hub.css / hub.js
│   ├── viewer.css / viewer.js
│   └── shots/<slug>.png   # card screenshots, 1200x800
└── tools/gen-viewers.mjs  # viewer generator
```

## Adding a demo

1. Add an entry to `demos.json`: `slug`, `name`, `blurb`, `url`, `tags`, `accent`, `featured`.
   Add `src` (a path on this domain) if the demo is proxied instead of embedded directly.
2. Drop a 1200x800 screenshot at `assets/shots/<slug>.png`.
3. Regenerate:

   ```sh
   node tools/gen-viewers.mjs
   ```

The generator writes `<slug>.html` plus `demos.public.json`. It is idempotent.

## Previewing locally

```sh
npx serve .
```

`serve` maps `/bismillah` to `bismillah.html`, matching Vercel's clean URLs without an extension.
For the AZ proxy to work locally you need Vercel (`vercel dev`).

## Deploying

```sh
vercel deploy --prod
```

The production domain `demo.cemzlah.com` is attached to the `demo-hub` project in Vercel.
