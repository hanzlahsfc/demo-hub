# Cemzlah Demo Lab

A static gallery of live product demos, with a full-screen viewer page per demo.

## Structure

```
demo-hub/
├── demos.json            # single source of truth: site info + demo entries
├── index.html            # hub grid (built separately)
├── <slug>.html           # generated full-screen viewer, one per demo
├── vercel.json           # clean URLs + asset caching
├── assets/
│   ├── hub.css / hub.js  # hub styles and behaviour
│   ├── viewer.css / viewer.js
│   └── shots/<slug>.png  # screenshots for the hub cards
└── tools/
    └── gen-viewers.mjs   # viewer page generator
```

Each viewer page lives at a clean URL: `/<slug>` (Vercel `cleanUrls` serves `<slug>.html`).
The page is a fixed 56px top bar with a back link, the demo name, and an "Open standalone"
link, plus an iframe that fills the rest of the viewport.

## Adding a demo

1. Add an entry to `demos.json` (`slug`, `name`, `blurb`, `url`, `tags`, `accent`, `featured`).
2. Drop a screenshot at `assets/shots/<slug>.png`.
3. Regenerate the viewer pages:

   ```sh
   node tools/gen-viewers.mjs
   ```

The generator is idempotent and rewrites one `<slug>.html` per demo, logging each file.

## Previewing locally

Any static file server works, but plain `file://` will not resolve `/assets/...`:

```sh
npx serve .
# or
npx http-server .
```

`npx serve` resolves `/bismillah` to `bismillah.html`, matching Vercel's clean URLs.
Other simple servers may need the `.html` extension in the address bar.

## Deploying

```sh
vercel deploy --prod
```

`vercel.json` enables `cleanUrls`, disables trailing slashes, and caches `/assets/*`
for one day (`public, max-age=86400`).
