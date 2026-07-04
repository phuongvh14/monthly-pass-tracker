# Monthly Pass Tracker

Does the monthly transit pass actually save money? Punch each ride at its
single-ticket price; the fare meter compares the running total against the
pass price. Vintage paper-ticket UI. Local-first PWA — data stays on the
device; move it between devices with Settings → export/import.

## Develop

    bun install
    bun run dev        # dev server
    bun run test       # unit + component tests
    bun run check      # svelte-check type/a11y pass
    bun run build      # production build → dist/
    bun run preview    # serve the production build

## Deploy

The build is fully static (`base: './'`), so `dist/` can be hosted anywhere —
e.g. GitHub Pages (push the repo and enable Pages with a workflow or the
`gh-pages` branch) or drag `dist/` into Netlify. Install it from the browser
menu ("Add to Home Screen") on your phone. Works fully offline after the
first load.

Design spec: `docs/superpowers/specs/2026-07-03-monthly-pass-tracker-design.md`
Implementation plan: `docs/superpowers/plans/2026-07-03-monthly-pass-tracker.md`
