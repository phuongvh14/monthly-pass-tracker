# Monthly Pass Tracker — Design

**Date:** 2026-07-03
**Status:** Approved pending user review

## Purpose

A personal app that tracks rides taken on a public-transport monthly pass and answers one question: *does the pass actually save me money?* Each ride logged counts what it *would have cost* as a single ticket; the running total is compared against the pass price.

## Decisions made during brainstorming

- **Fares:** variable — logged via configurable fare-preset buttons (amount + optional label, e.g. "bus 7,000₫", "metro 15,000₫"). No route tracking.
- **Pass period:** calendar month.
- **Platform:** phone-first web app (installable PWA), local-first. Data in localStorage; manual sync between devices via export/import of a single JSON file. No backend, no account.
- **History:** past months kept as an archive ("drawer of stubs").
- **"No pass" months:** supported — months where the user pays per-ride are tracked too, with an inverted verdict.
- **Visual style:** "Paper Ticket" — cream card stock, perforated/torn edges, typewriter type (Special Elite / Courier Prime), rubber-stamp accents, paper grain.
- **Organic UX:** tactile & physical (punch, stamp, scribble interactions) and imperfect & handmade (slight rotations, crooked stamps, uneven ink). Not gamified.
- **Stack:** Vite + Svelte 5 + TypeScript, built with Bun. Deployed as static files (GitHub Pages).

## Screens & flow

### Home — the Fare Meter (chosen layout)

The app always opens here, on the current month.

- Header: month name, ☰ (archive), ⚙ (settings).
- **Meter ticket:** the running would-have-paid total in large type, over "OF *pass price*". Below it, a stamped status: distance to break-even ("72K TO GO") or, once crossed, a red **PAID OFF** stamp thunked diagonally across the ticket, landing slightly crooked.
- **Recent rides ticket:** a short stub list of the latest rides (time · label · fare), with earlier days summarized ("yesterday — 3 rides · 29k").
- **Punch row:** one button per fare preset. Tapping logs a ride instantly — the meter ticks up with a paper-punch wobble and a faint punch-mark stamps into the paper.
- **Undo:** "✗ scribble out last punch" removes the most recent ride with a pen-scratch animation. Only the last ride is undoable.
- **No-pass toggle:** a small line under the meter — "no pass this month? →" — flips the current month to no-pass mode (and back) at any time during the month.

In a **no-pass month**, the meter's meaning flips: it shows what the user has *actually paid* per-ride, compared against the default pass price.

### Archive — the drawer

☰ slides out a stack of past months as torn ticket stubs, newest first. Each stub shows: month name, pass price (or "no pass"), ride count, would-have-paid total, and the verdict stamp:

- Pass month: red **WORTH IT** (+ amount saved) or grey-blue **SHORT** (+ shortfall).
- No-pass month: red **GOOD CALL** (stayed under the reference pass price) or grey-blue **PASS WAS CHEAPER**.

No charts or statistics — just stubs to flip through.

### Settings

- Pass price (applies to the current month and carries forward to new months until changed).
- Currency symbol (default ₫).
- Fare presets: add / edit / remove; each is an amount + optional label. 1–8 presets.
- **Export:** downloads the entire data blob as one JSON file.
- **Import:** reads such a file and replaces all data, after a confirmation that summarizes both sides ("this file: 5 months, 212 rides — replace current 2 months?").

### First run

A one-time "fill in your ticket" step: enter pass price and at least one fare preset, then land on Home.

### Month rollover

Automatic, on first open in a new month: the finished month is sealed into the archive; a fresh ticket starts with the carried-over pass price and presets. Months with no opens/rides create no stubs (skipped months produce no empty records). Sealing freezes the month's reference pass price so later settings changes never rewrite history.

## Data model

One versioned JSON blob in localStorage; the same blob is the export/import format.

```ts
type Settings = {
  currency: string;          // e.g. "₫"
  defaultPassPrice: number;  // carried into each new month
  presets: FarePreset[];     // 1–8 items
};

type FarePreset = { id: string; label?: string; amount: number };

type Ride = { at: string /* UTC ISO datetime; rendered in device-local time */; amount: number; label?: string };

type Month = {
  id: string;                // "2026-07"
  passPrice: number | null;  // null = no-pass month
  referencePassPrice: number;// frozen at seal time (defaultPassPrice then)
  rides: Ride[];             // full list, never summarized away
  sealed: boolean;
};

type Data = { version: 1; settings: Settings; months: Month[] };
```

Month bucketing and "today/yesterday" grouping use the device's local timezone. A ride belongs to the month record it was punched into (bucketed by device-local time at punch); `at` is never used to re-derive month membership.

## Savings math

- `wouldHavePaid(month) = sum(ride.amount)`
- **Pass month verdict:** `wouldHavePaid − passPrice`. ≥ 0 → WORTH IT (saved that much); < 0 → SHORT by the difference.
- **No-pass month verdict:** compare `wouldHavePaid` (what was actually paid) against the reference pass price (live: `defaultPassPrice`; sealed: `referencePassPrice`). ≤ reference → GOOD CALL; > reference → PASS WAS CHEAPER.

## Architecture

```
src/
  lib/
    model.ts        // types + pure logic: sums, verdicts, rollover, sealing
    store.ts        // Svelte store over localStorage: load, save-on-change,
                    // schema version + migration hook, export/import validation
    components/
      FareMeter.svelte
      PunchButtons.svelte
      RideList.svelte
      ArchiveDrawer.svelte
      SettingsPanel.svelte
      FirstRun.svelte
  styles/paper.css  // grain texture, stamps, scribble & wobble animations
  App.svelte, main.ts
```

Key boundary: **all money math, rollover, and storage logic are plain TypeScript modules with no UI**, testable in isolation. Components render state and dispatch actions only.

PWA via `vite-plugin-pwa`: manifest + service worker → installable on the phone home screen, fully offline. Static deploy (GitHub Pages); data never leaves the device.

## Error handling

- **Corrupted localStorage on boot:** quarantine the raw blob (offer it as a download) and start fresh; never crash on parse.
- **Import validation:** full schema check; clear rejection message for non-matching files.
- **Import replace:** destructive, so always preceded by the two-sided confirmation summary.
- **Failed save (quota/blocked storage):** `save()` returns false and the app shows a warning advising export.

## Testing

- **Vitest unit tests** on `model.ts` and `store.ts`: fare sums, both verdict directions (including exact break-even), rollover incl. skipped months, no-pass flipping, sealing/frozen reference price, import validation, migration hook.
- A few Svelte component smoke tests (punch adds a ride, scribble removes the last, drawer renders stubs).
- Tactile animations verified by eye, not by test.

## Out of scope (YAGNI)

- Accounts, backend, automatic sync.
- Charts, statistics, trends.
- Route/stop tracking, GPS, timetables.
- Editing/deleting arbitrary past rides (only last-punch undo).
- Multiple concurrent passes or non-calendar pass periods.
