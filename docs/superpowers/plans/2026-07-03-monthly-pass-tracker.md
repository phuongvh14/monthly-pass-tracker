# Monthly Pass Tracker Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A phone-first, offline PWA that logs transit rides via fare-preset buttons and tells the user whether their monthly pass saves money, styled as vintage paper-ticket ephemera.

**Architecture:** All money math, month rollover, and persistence logic live in two plain TypeScript modules (`model.ts`, `store.ts`) with no UI, covered by Vitest unit tests. Svelte 5 components (runes) render state and dispatch actions; `App.svelte` owns the single `Data` state object and saves it to localStorage on every change. Manual sync between devices is export/import of one JSON file.

**Tech Stack:** Vite 6, Svelte 5 (runes), TypeScript, Vitest, @testing-library/svelte, vite-plugin-pwa. Package manager & runner: **Bun**.

**Spec:** `docs/superpowers/specs/2026-07-03-monthly-pass-tracker-design.md`

**File map (final state):**

```
package.json  vite.config.ts  svelte.config.js  tsconfig.json  index.html
public/icon.svg
src/main.ts
src/App.svelte
src/styles/paper.css
src/lib/model.ts          + src/lib/model.test.ts
src/lib/store.ts          + src/lib/store.test.ts
src/lib/components.test.ts
src/lib/components/{FareMeter,PunchButtons,RideList,ArchiveDrawer,SettingsPanel,FirstRun}.svelte
```

---

### Task 1: Project scaffold

**Files:**
- Create: `package.json`, `vite.config.ts`, `svelte.config.js`, `tsconfig.json`, `index.html`, `public/icon.svg`, `src/main.ts`, `src/App.svelte`, `src/styles/paper.css`

- [ ] **Step 1: Write config files**

`package.json`:

```json
{
  "name": "monthly-pass-tracker",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest"
  },
  "devDependencies": {
    "@sveltejs/vite-plugin-svelte": "^5.0.0",
    "jsdom": "^25.0.0",
    "svelte": "^5.16.0",
    "typescript": "^5.7.0",
    "vite": "^6.0.0",
    "vitest": "^2.1.0"
  }
}
```

`vite.config.ts`:

```ts
import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
  base: './',
  plugins: [svelte()],
  test: { environment: 'jsdom' }
});
```

`svelte.config.js`:

```js
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
export default { preprocess: vitePreprocess() };
```

`tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "noEmit": true,
    "skipLibCheck": true,
    "verbatimModuleSyntax": true,
    "isolatedModules": true,
    "types": ["svelte", "vite/client"]
  },
  "include": ["src"]
}
```

- [ ] **Step 2: Write entry files**

`index.html`:

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#efe6cf" />
    <link rel="icon" href="./icon.svg" type="image/svg+xml" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Special+Elite&family=Courier+Prime:wght@400;700&display=swap" rel="stylesheet" />
    <title>Pass Tracker</title>
  </head>
  <body>
    <div id="app"></div>
    <script type="module" src="/src/main.ts"></script>
  </body>
</html>
```

`public/icon.svg`:

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="12" fill="#efe6cf"/>
  <rect x="8" y="18" width="48" height="28" rx="4" fill="#f5ecd7" stroke="#4a3f2e" stroke-width="2"/>
  <circle cx="8" cy="32" r="4" fill="#efe6cf" stroke="#4a3f2e" stroke-width="2"/>
  <circle cx="56" cy="32" r="4" fill="#efe6cf" stroke="#4a3f2e" stroke-width="2"/>
  <line x1="18" y1="26" x2="46" y2="26" stroke="#4a3f2e" stroke-width="2"/>
  <line x1="18" y1="32" x2="40" y2="32" stroke="#b5a582" stroke-width="2"/>
  <line x1="18" y1="38" x2="44" y2="38" stroke="#b5a582" stroke-width="2"/>
</svg>
```

`src/main.ts`:

```ts
import { mount } from 'svelte';
import App from './App.svelte';
import './styles/paper.css';

const app = mount(App, { target: document.getElementById('app')! });
export default app;
```

`src/App.svelte` (placeholder, replaced in Task 8):

```svelte
<div class="ticket">
  <div class="ticket-head">★ PASS TRACKER ★</div>
  <p style="text-align:center; font-size:12px">under construction</p>
</div>
```

- [ ] **Step 3: Write the full paper aesthetic stylesheet**

`src/styles/paper.css`:

```css
:root {
  --paper: #f5ecd7;
  --paper-dark: #d8c9a8;
  --bg: #efe6cf;
  --ink: #4a3f2e;
  --ink-faint: #b5a582;
  --red: #a33b2e;
  --blue: #5b7285;
  --font-mono: 'Courier Prime', monospace;
  --font-display: 'Special Elite', serif;
}
* { box-sizing: border-box; }
body {
  margin: 0;
  background: var(--bg);
  color: var(--ink);
  font-family: var(--font-mono);
  background-image: radial-gradient(rgba(74, 63, 46, 0.05) 1px, transparent 1px);
  background-size: 5px 5px;
}
#app { max-width: 420px; margin: 0 auto; padding: 16px 14px 40px; min-height: 100vh; }

.ticket {
  background: var(--paper);
  border-radius: 5px;
  box-shadow: 2px 3px 0 rgba(74, 63, 46, 0.2);
  padding: 14px 16px;
  position: relative;
}
.ticket-head {
  font-size: 11px;
  letter-spacing: 2px;
  text-align: center;
  border-bottom: 1.5px dashed var(--ink-faint);
  padding-bottom: 6px;
}

.stamp {
  display: inline-block;
  border: 2.5px solid var(--red);
  color: var(--red);
  border-radius: 4px;
  padding: 2px 10px;
  font-size: 12px;
  letter-spacing: 2px;
  font-weight: 700;
  transform: rotate(-6deg);
  opacity: 0.85;
}
.stamp.blue { border-color: var(--blue); color: var(--blue); transform: rotate(4deg); }
.stamp.big { font-size: 22px; padding: 6px 16px; border-width: 3.5px; }

.btn-fare {
  flex: 1;
  border: 2px solid var(--ink);
  border-radius: 4px;
  background: var(--paper);
  font-family: var(--font-mono);
  font-weight: 700;
  font-size: 17px;
  color: var(--ink);
  padding: 12px 0;
  box-shadow: 2px 2px 0 rgba(74, 63, 46, 0.35);
  cursor: pointer;
}
.btn-fare:nth-child(odd) { transform: rotate(-0.6deg); }
.btn-fare:nth-child(even) { transform: rotate(0.7deg); }
.btn-fare:active { transform: translate(2px, 2px); box-shadow: none; }

.linkish {
  background: none;
  border: none;
  font-family: var(--font-mono);
  color: var(--ink);
  text-decoration: underline;
  font-size: 12px;
  cursor: pointer;
  padding: 4px;
}

.stubline {
  border-bottom: 1px dotted var(--ink-faint);
  font-size: 12px;
  padding: 6px 2px;
  display: flex;
  justify-content: space-between;
}
.stubline:last-child { border-bottom: none; }

header.app-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  letter-spacing: 2px;
  margin-bottom: 12px;
}
.iconbtn { background: none; border: none; font-size: 18px; cursor: pointer; color: var(--ink); padding: 2px 8px; }

input {
  font-family: var(--font-mono);
  background: var(--paper);
  border: 1.5px solid var(--ink);
  border-radius: 3px;
  padding: 6px 8px;
  color: var(--ink);
  font-size: 14px;
  width: 100%;
}
label { font-size: 11px; letter-spacing: 1px; display: block; margin: 10px 0 4px; }
.error { color: var(--red); font-size: 12px; }

@keyframes wobble {
  0% { transform: rotate(0); }
  30% { transform: rotate(-1.2deg) scale(1.02); }
  60% { transform: rotate(0.8deg); }
  100% { transform: rotate(0); }
}
.wobble { animation: wobble 0.35s ease-out; }

@keyframes thunk {
  0% { transform: rotate(-6deg) scale(2.2); opacity: 0; }
  60% { transform: rotate(-6deg) scale(0.95); opacity: 1; }
  100% { transform: rotate(-6deg) scale(1); opacity: 0.85; }
}
.stamp.thunk { animation: thunk 0.4s cubic-bezier(0.2, 0.8, 0.3, 1.2); }

@keyframes scribble { from { background-size: 0% 2px; } to { background-size: 100% 2px; } }
.scribbling {
  background-image: linear-gradient(var(--ink), var(--ink));
  background-repeat: no-repeat;
  background-position: 0 55%;
  animation: scribble 0.3s linear forwards;
}
```

- [ ] **Step 4: Install and verify**

Run: `bun install`
Then: `bun run build`
Expected: build succeeds, `dist/` created. (Don't run `bun run test` yet — no test files exist and Vitest exits non-zero on "no test files".)

Optionally `bun run dev` and open the URL: a cream ticket saying "PASS TRACKER / under construction" on a paper-grain background.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "chore: scaffold Svelte 5 + Vite + Vitest project with paper stylesheet"
```

---

### Task 2: Model — types, month ids, ride sums

**Files:**
- Create: `src/lib/model.ts`
- Test: `src/lib/model.test.ts`

- [ ] **Step 1: Write the failing tests**

`src/lib/model.test.ts`:

```ts
import { describe, expect, test } from 'vitest';
import { monthIdFor, monthName, wouldHavePaid, type Month, type Ride } from './model';

export const ride = (amount: number, at = '2026-07-01T08:00:00.000Z'): Ride => ({ at, amount });

export const month = (over: Partial<Month> = {}): Month => ({
  id: '2026-07',
  passPrice: 200000,
  referencePassPrice: 200000,
  rides: [],
  sealed: false,
  ...over
});

describe('monthIdFor', () => {
  test('formats local year-month with zero padding', () => {
    expect(monthIdFor(new Date(2026, 6, 3))).toBe('2026-07');
    expect(monthIdFor(new Date(2026, 11, 31))).toBe('2026-12');
  });
});

describe('monthName', () => {
  test('renders a readable month heading', () => {
    expect(monthName('2026-07')).toBe('JULY 2026');
  });
});

describe('wouldHavePaid', () => {
  test('is 0 with no rides', () => {
    expect(wouldHavePaid(month())).toBe(0);
  });
  test('sums ride amounts', () => {
    const m = month({ rides: [ride(7000), ride(15000)] });
    expect(wouldHavePaid(m)).toBe(22000);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `bun run test`
Expected: FAIL — cannot resolve `./model`.

- [ ] **Step 3: Write the implementation**

`src/lib/model.ts`:

```ts
export type FarePreset = { id: string; label?: string; amount: number };

export type Settings = {
  currency: string;
  defaultPassPrice: number;
  presets: FarePreset[]; // 1–8 items
};

export type Ride = { at: string; amount: number; label?: string };

export type Month = {
  id: string; // "2026-07"
  passPrice: number | null; // null = no-pass month
  referencePassPrice: number; // frozen at seal time
  rides: Ride[];
  sealed: boolean;
};

export type Data = { version: 1; settings: Settings; months: Month[] };

export function monthIdFor(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function monthName(id: string): string {
  const [y, m] = id.split('-').map(Number);
  const name = new Date(y, m - 1, 1).toLocaleString('en-US', { month: 'long' });
  return `${name.toUpperCase()} ${y}`;
}

export function wouldHavePaid(month: Month): number {
  return month.rides.reduce((sum, r) => sum + r.amount, 0);
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `bun run test`
Expected: PASS (5 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/model.ts src/lib/model.test.ts
git commit -m "feat: model types, month ids, would-have-paid sum"
```

---

### Task 3: Model — verdicts (both directions, ties, frozen reference)

**Files:**
- Modify: `src/lib/model.ts`
- Test: `src/lib/model.test.ts`

- [ ] **Step 1: Add failing tests**

Append to `src/lib/model.test.ts` (add `verdict` to the import from `./model`):

```ts
describe('verdict — pass month', () => {
  test('short before break-even', () => {
    const m = month({ rides: [ride(150000)] });
    expect(verdict(m, 200000)).toEqual({ kind: 'short', amount: 50000 });
  });
  test('worth it at exact break-even', () => {
    const m = month({ rides: [ride(200000)] });
    expect(verdict(m, 999)).toEqual({ kind: 'worth-it', amount: 0 });
  });
  test('worth it past break-even', () => {
    const m = month({ rides: [ride(200000), ride(38000)] });
    expect(verdict(m, 999)).toEqual({ kind: 'worth-it', amount: 38000 });
  });
});

describe('verdict — no-pass month', () => {
  test('live month compares against the default pass price', () => {
    const m = month({ passPrice: null, referencePassPrice: 175000, rides: [ride(120000)] });
    expect(verdict(m, 200000)).toEqual({ kind: 'good-call', amount: 80000 });
  });
  test('sealed month uses the frozen reference price', () => {
    const m = month({ passPrice: null, referencePassPrice: 175000, sealed: true, rides: [ride(180000)] });
    expect(verdict(m, 200000)).toEqual({ kind: 'pass-was-cheaper', amount: 5000 });
  });
  test('exact tie is a good call', () => {
    const m = month({ passPrice: null, rides: [ride(200000)] });
    expect(verdict(m, 200000)).toEqual({ kind: 'good-call', amount: 0 });
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `bun run test`
Expected: FAIL — `verdict` is not exported.

- [ ] **Step 3: Implement**

Add to `src/lib/model.ts`:

```ts
export type Verdict =
  | { kind: 'worth-it'; amount: number }
  | { kind: 'short'; amount: number }
  | { kind: 'good-call'; amount: number }
  | { kind: 'pass-was-cheaper'; amount: number };

export function verdict(month: Month, defaultPassPrice: number): Verdict {
  const paid = wouldHavePaid(month);
  if (month.passPrice !== null) {
    const diff = paid - month.passPrice;
    return diff >= 0 ? { kind: 'worth-it', amount: diff } : { kind: 'short', amount: -diff };
  }
  const ref = month.sealed ? month.referencePassPrice : defaultPassPrice;
  return paid <= ref
    ? { kind: 'good-call', amount: ref - paid }
    : { kind: 'pass-was-cheaper', amount: paid - ref };
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `bun run test`
Expected: PASS (11 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/model.ts src/lib/model.test.ts
git commit -m "feat: savings verdicts for pass and no-pass months"
```

---

### Task 4: Model — mutations (punch, undo, toggle, current month)

**Files:**
- Modify: `src/lib/model.ts`
- Test: `src/lib/model.test.ts`

- [ ] **Step 1: Add failing tests**

Append to `src/lib/model.test.ts` (extend the `./model` import with `addRide, undoLastRide, togglePass, newMonth, currentMonth, updateCurrentMonth, type Data, type Settings`):

```ts
const settings: Settings = {
  currency: '₫',
  defaultPassPrice: 200000,
  presets: [{ id: 'a', label: 'bus', amount: 7000 }]
};

describe('addRide / undoLastRide', () => {
  test('addRide appends without mutating the original', () => {
    const m0 = month();
    const m1 = addRide(m0, 7000, 'bus', new Date('2026-07-03T08:12:00Z'));
    expect(m0.rides).toHaveLength(0);
    expect(m1.rides).toEqual([{ at: '2026-07-03T08:12:00.000Z', amount: 7000, label: 'bus' }]);
  });
  test('addRide omits empty labels', () => {
    const m = addRide(month(), 7000, undefined, new Date('2026-07-03T08:12:00Z'));
    expect('label' in m.rides[0]).toBe(false);
  });
  test('undoLastRide removes only the most recent ride', () => {
    const m = month({ rides: [ride(7000), ride(15000)] });
    expect(undoLastRide(m).rides).toEqual([ride(7000)]);
  });
  test('undoLastRide on empty month is a no-op', () => {
    expect(undoLastRide(month()).rides).toEqual([]);
  });
});

describe('togglePass', () => {
  test('flips a pass month to no-pass and back', () => {
    const noPass = togglePass(month(), 200000);
    expect(noPass.passPrice).toBeNull();
    expect(togglePass(noPass, 200000).passPrice).toBe(200000);
  });
});

describe('newMonth / currentMonth / updateCurrentMonth', () => {
  test('newMonth starts fresh with the default pass price', () => {
    expect(newMonth('2026-08', settings)).toEqual({
      id: '2026-08', passPrice: 200000, referencePassPrice: 200000, rides: [], sealed: false
    });
  });
  test('currentMonth is the last month', () => {
    const data: Data = { version: 1, settings, months: [month({ id: '2026-06', sealed: true }), month()] };
    expect(currentMonth(data).id).toBe('2026-07');
  });
  test('updateCurrentMonth replaces only the last month, immutably', () => {
    const data: Data = { version: 1, settings, months: [month({ id: '2026-06', sealed: true }), month()] };
    const next = updateCurrentMonth(data, (m) => ({ ...m, passPrice: null }));
    expect(next.months[1].passPrice).toBeNull();
    expect(next.months[0]).toBe(data.months[0]);
    expect(data.months[1].passPrice).toBe(200000);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `bun run test`
Expected: FAIL — missing exports.

- [ ] **Step 3: Implement**

Add to `src/lib/model.ts`:

```ts
export function addRide(month: Month, amount: number, label: string | undefined, at: Date): Month {
  const ride: Ride = label ? { at: at.toISOString(), amount, label } : { at: at.toISOString(), amount };
  return { ...month, rides: [...month.rides, ride] };
}

export function undoLastRide(month: Month): Month {
  return { ...month, rides: month.rides.slice(0, -1) };
}

export function togglePass(month: Month, defaultPassPrice: number): Month {
  return { ...month, passPrice: month.passPrice === null ? defaultPassPrice : null };
}

export function newMonth(id: string, settings: Settings): Month {
  return {
    id,
    passPrice: settings.defaultPassPrice,
    referencePassPrice: settings.defaultPassPrice,
    rides: [],
    sealed: false
  };
}

export function currentMonth(data: Data): Month {
  return data.months[data.months.length - 1];
}

export function updateCurrentMonth(data: Data, fn: (m: Month) => Month): Data {
  const months = [...data.months];
  months[months.length - 1] = fn(months[months.length - 1]);
  return { ...data, months };
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `bun run test`
Expected: PASS (19 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/model.ts src/lib/model.test.ts
git commit -m "feat: ride mutations, pass toggle, current-month helpers"
```

---

### Task 5: Model — month rollover & sealing

**Files:**
- Modify: `src/lib/model.ts`
- Test: `src/lib/model.test.ts`

- [ ] **Step 1: Add failing tests**

Append to `src/lib/model.test.ts` (add `rollover` to the import):

```ts
describe('rollover', () => {
  const base = (): Data => ({ version: 1, settings, months: [month()] });

  test('same month → unchanged', () => {
    const data = base();
    expect(rollover(data, new Date(2026, 6, 15))).toBe(data);
  });

  test('new month seals the old one and starts fresh', () => {
    const next = rollover(base(), new Date(2026, 7, 1));
    expect(next.months).toHaveLength(2);
    expect(next.months[0].sealed).toBe(true);
    expect(next.months[1]).toEqual(newMonth('2026-08', settings));
  });

  test('sealing freezes the reference price at the current default', () => {
    const data: Data = {
      version: 1,
      settings: { ...settings, defaultPassPrice: 250000 },
      months: [month({ passPrice: null, referencePassPrice: 200000 })]
    };
    const next = rollover(data, new Date(2026, 7, 1));
    expect(next.months[0].referencePassPrice).toBe(250000);
  });

  test('skipped months create no empty stubs', () => {
    const next = rollover(base(), new Date(2026, 9, 5)); // July → October
    expect(next.months.map((m) => m.id)).toEqual(['2026-07', '2026-10']);
  });

  test('does not mutate its input', () => {
    const data = base();
    rollover(data, new Date(2026, 7, 1));
    expect(data.months).toHaveLength(1);
    expect(data.months[0].sealed).toBe(false);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `bun run test`
Expected: FAIL — `rollover` is not exported.

- [ ] **Step 3: Implement**

Add to `src/lib/model.ts`:

```ts
export function rollover(data: Data, now: Date): Data {
  const id = monthIdFor(now);
  const last = data.months[data.months.length - 1];
  if (last && last.id === id) return data;
  const months = data.months.map((m) =>
    m.sealed ? m : { ...m, sealed: true, referencePassPrice: data.settings.defaultPassPrice }
  );
  return { ...data, months: [...months, newMonth(id, data.settings)] };
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `bun run test`
Expected: PASS (24 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/model.ts src/lib/model.test.ts
git commit -m "feat: automatic month rollover with sealing and frozen reference price"
```

---

### Task 6: Model — money formatting

**Files:**
- Modify: `src/lib/model.ts`
- Test: `src/lib/model.test.ts`

- [ ] **Step 1: Add failing tests**

Append to `src/lib/model.test.ts` (add `formatMoney, formatShort` to the import):

```ts
describe('formatting', () => {
  test('formatMoney groups thousands and appends the currency', () => {
    expect(formatMoney(128000, '₫')).toBe('128,000₫');
    expect(formatMoney(0, '₫')).toBe('0₫');
  });
  test('formatShort abbreviates thousands', () => {
    expect(formatShort(72000)).toBe('72K');
    expect(formatShort(7000)).toBe('7K');
    expect(formatShort(500)).toBe('500');
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `bun run test`
Expected: FAIL — missing exports.

- [ ] **Step 3: Implement**

Add to `src/lib/model.ts`:

```ts
export function formatMoney(amount: number, currency: string): string {
  return amount.toLocaleString('en-US') + currency;
}

export function formatShort(amount: number): string {
  return amount >= 1000 ? `${Math.round(amount / 1000)}K` : String(amount);
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `bun run test`
Expected: PASS (26 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/model.ts src/lib/model.test.ts
git commit -m "feat: money formatting helpers"
```

---

### Task 7: Store — persistence, quarantine, export/import validation

**Files:**
- Create: `src/lib/store.ts`
- Test: `src/lib/store.test.ts`

- [ ] **Step 1: Write the failing tests**

`src/lib/store.test.ts`:

```ts
import { beforeEach, describe, expect, test } from 'vitest';
import { load, save, importJson, validateData } from './store';
import type { Data } from './model';

const data: Data = {
  version: 1,
  settings: { currency: '₫', defaultPassPrice: 200000, presets: [{ id: 'a', label: 'bus', amount: 7000 }] },
  months: [
    {
      id: '2026-07',
      passPrice: 200000,
      referencePassPrice: 200000,
      rides: [{ at: '2026-07-03T08:12:00.000Z', amount: 7000, label: 'bus' }],
      sealed: false
    }
  ]
};

beforeEach(() => localStorage.clear());

describe('load / save', () => {
  test('empty storage → null data, no quarantine', () => {
    expect(load(localStorage)).toEqual({ data: null, quarantined: null });
  });
  test('save then load round-trips', () => {
    save(localStorage, data);
    expect(load(localStorage)).toEqual({ data, quarantined: null });
  });
  test('corrupted JSON is quarantined and cleared, never thrown', () => {
    localStorage.setItem('pass-tracker-data', '{not json');
    const r = load(localStorage);
    expect(r.data).toBeNull();
    expect(r.quarantined).toBe('{not json');
    expect(localStorage.getItem('pass-tracker-quarantine')).toBe('{not json');
    expect(localStorage.getItem('pass-tracker-data')).toBeNull();
  });
  test('valid JSON with the wrong shape is quarantined too', () => {
    localStorage.setItem('pass-tracker-data', '{"hello":"world"}');
    const r = load(localStorage);
    expect(r.data).toBeNull();
    expect(r.quarantined).toBe('{"hello":"world"}');
  });
});

describe('validateData', () => {
  test('accepts a well-formed blob', () => {
    expect(validateData(data)).toBe(true);
  });
  test('accepts null passPrice (no-pass month)', () => {
    const d = structuredClone(data);
    d.months[0].passPrice = null;
    expect(validateData(d)).toBe(true);
  });
  test('rejects wrong version, bad month id, malformed rides', () => {
    expect(validateData({ ...data, version: 2 })).toBe(false);
    const badId = structuredClone(data);
    badId.months[0].id = 'july';
    expect(validateData(badId)).toBe(false);
    const badRide = structuredClone(data) as any;
    badRide.months[0].rides[0].amount = 'seven';
    expect(validateData(badRide)).toBe(false);
  });
});

describe('importJson', () => {
  test('accepts a valid export', () => {
    expect(importJson(JSON.stringify(data))).toEqual(data);
  });
  test('rejects non-JSON with a friendly message', () => {
    expect(() => importJson('hello')).toThrow(/pass-tracker file/);
  });
  test('rejects wrong-shape JSON with a friendly message', () => {
    expect(() => importJson('{"a":1}')).toThrow(/pass-tracker file/);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `bun run test`
Expected: FAIL — cannot resolve `./store`.

- [ ] **Step 3: Write the implementation**

`src/lib/store.ts`:

```ts
import type { Data } from './model';

const KEY = 'pass-tracker-data';
const QUARANTINE_KEY = 'pass-tracker-quarantine';

function isRide(r: unknown): boolean {
  if (typeof r !== 'object' || r === null) return false;
  const q = r as Record<string, unknown>;
  return (
    typeof q.at === 'string' &&
    typeof q.amount === 'number' &&
    (q.label === undefined || typeof q.label === 'string')
  );
}

function isPreset(p: unknown): boolean {
  if (typeof p !== 'object' || p === null) return false;
  const q = p as Record<string, unknown>;
  return (
    typeof q.id === 'string' &&
    typeof q.amount === 'number' &&
    (q.label === undefined || typeof q.label === 'string')
  );
}

function isMonth(m: unknown): boolean {
  if (typeof m !== 'object' || m === null) return false;
  const q = m as Record<string, unknown>;
  return (
    typeof q.id === 'string' &&
    /^\d{4}-\d{2}$/.test(q.id) &&
    (q.passPrice === null || typeof q.passPrice === 'number') &&
    typeof q.referencePassPrice === 'number' &&
    typeof q.sealed === 'boolean' &&
    Array.isArray(q.rides) &&
    q.rides.every(isRide)
  );
}

export function validateData(x: unknown): x is Data {
  if (typeof x !== 'object' || x === null) return false;
  const d = x as Record<string, unknown>;
  if (d.version !== 1) return false;
  const s = d.settings as Record<string, unknown> | null | undefined;
  if (typeof s !== 'object' || s === null) return false;
  if (typeof s.currency !== 'string' || typeof s.defaultPassPrice !== 'number') return false;
  if (!Array.isArray(s.presets) || !s.presets.every(isPreset)) return false;
  return Array.isArray(d.months) && d.months.every(isMonth);
}

/** Future schema migrations switch on `version` here; v1 passes through. */
function migrate(parsed: unknown): unknown {
  return parsed;
}

export type LoadResult = { data: Data | null; quarantined: string | null };

export function load(storage: Storage): LoadResult {
  const raw = storage.getItem(KEY);
  if (raw === null) return { data: null, quarantined: null };
  try {
    const parsed = migrate(JSON.parse(raw));
    if (validateData(parsed)) return { data: parsed, quarantined: null };
  } catch {
    // fall through to quarantine
  }
  storage.setItem(QUARANTINE_KEY, raw);
  storage.removeItem(KEY);
  return { data: null, quarantined: raw };
}

export function save(storage: Storage, data: Data): void {
  storage.setItem(KEY, JSON.stringify(data));
}

export function importJson(text: string): Data {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("This doesn't look like a pass-tracker file (not valid JSON).");
  }
  parsed = migrate(parsed);
  if (!validateData(parsed)) throw new Error("This doesn't look like a pass-tracker file.");
  return parsed;
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `bun run test`
Expected: PASS (36 tests).

- [ ] **Step 5: Commit**

```bash
git add src/lib/store.ts src/lib/store.test.ts
git commit -m "feat: localStorage persistence with quarantine and validated import"
```

---

### Task 8: First run + App shell

**Files:**
- Create: `src/lib/components/FirstRun.svelte`
- Modify: `src/App.svelte` (replace placeholder entirely)

- [ ] **Step 1: Write FirstRun**

`src/lib/components/FirstRun.svelte`:

```svelte
<script lang="ts">
  import type { FarePreset, Settings } from '../model';

  let { onComplete }: { onComplete: (s: Settings) => void } = $props();

  let passPrice = $state(0);
  let currency = $state('₫');
  let presets = $state<FarePreset[]>([{ id: crypto.randomUUID(), label: '', amount: 0 }]);
  let error = $state('');

  function addPreset() {
    if (presets.length < 8) presets.push({ id: crypto.randomUUID(), label: '', amount: 0 });
  }

  function start() {
    if (!passPrice || passPrice <= 0) {
      error = 'Enter your monthly pass price.';
      return;
    }
    const clean = presets
      .filter((p) => p.amount > 0)
      .map((p) => (p.label ? { id: p.id, label: p.label, amount: p.amount } : { id: p.id, amount: p.amount }));
    if (clean.length === 0) {
      error = 'Add at least one fare preset.';
      return;
    }
    onComplete({ currency: currency || '₫', defaultPassPrice: passPrice, presets: clean });
  }
</script>

<div class="ticket" style="margin-top:24px">
  <div class="ticket-head">★ FILL IN YOUR TICKET ★</div>

  <label for="fr-price">MONTHLY PASS PRICE</label>
  <input id="fr-price" type="number" min="0" bind:value={passPrice} />

  <label for="fr-currency">CURRENCY SYMBOL</label>
  <input id="fr-currency" type="text" maxlength="4" bind:value={currency} />

  <label>FARE PRESETS — single-ticket prices you'll punch</label>
  {#each presets as p, i (p.id)}
    <div style="display:flex; gap:6px; margin-bottom:6px">
      <input type="text" placeholder="label (bus…)" bind:value={presets[i].label} />
      <input type="number" placeholder="7000" min="0" bind:value={presets[i].amount} />
    </div>
  {/each}
  <button class="linkish" onclick={addPreset}>+ add preset</button>

  {#if error}<p class="error">{error}</p>{/if}
  <button class="btn-fare" style="width:100%; margin-top:14px" onclick={start}>START TRACKING</button>
</div>
```

- [ ] **Step 2: Replace App.svelte**

`src/App.svelte`:

```svelte
<script lang="ts">
  import { load, save } from './lib/store';
  import {
    monthIdFor,
    monthName,
    newMonth,
    rollover,
    currentMonth,
    type Data,
    type Settings
  } from './lib/model';
  import FirstRun from './lib/components/FirstRun.svelte';

  const initial = load(localStorage);
  let data = $state<Data | null>(initial.data ? rollover(initial.data, new Date()) : null);
  let quarantined = $state<string | null>(initial.quarantined);
  let view = $state<'home' | 'archive' | 'settings'>('home');

  $effect(() => {
    if (data) save(localStorage, data);
  });

  function begin(settings: Settings) {
    data = { version: 1, settings, months: [newMonth(monthIdFor(new Date()), settings)] };
  }

  function downloadQuarantined() {
    if (!quarantined) return;
    const blob = new Blob([quarantined], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'pass-tracker-quarantined.json';
    a.click();
    URL.revokeObjectURL(a.href);
    quarantined = null;
  }
</script>

{#if quarantined}
  <div class="ticket" style="margin-bottom:12px">
    <p style="font-size:12px; margin:6px 0">
      Your previous data couldn't be read. Download the raw file if you want to keep it — then we start fresh.
    </p>
    <button class="linkish" onclick={downloadQuarantined}>download quarantined data</button>
  </div>
{/if}

{#if !data}
  <FirstRun onComplete={begin} />
{:else}
  <header class="app-head">
    <button class="iconbtn" onclick={() => (view = 'archive')}>☰</button>
    <span>{monthName(currentMonth(data).id)}</span>
    <button class="iconbtn" onclick={() => (view = 'settings')}>⚙</button>
  </header>
  <p style="text-align:center; font-size:12px">home screen arrives in Task 9 (view: {view})</p>
{/if}
```

- [ ] **Step 3: Verify manually**

Run: `bun run dev`, open the URL with devtools → Application → clear localStorage, reload.
Check: the FILL IN YOUR TICKET form appears; submitting with no price shows the error; entering price 200000 and one preset (bus / 7000) lands on the header "JULY 2026" (current month). Reload the page — it stays past first-run (data persisted).

- [ ] **Step 4: Run tests still pass**

Run: `bun run test`
Expected: PASS (36 tests).

- [ ] **Step 5: Commit**

```bash
git add src/App.svelte src/lib/components/FirstRun.svelte
git commit -m "feat: first-run ticket setup and app shell with persistence"
```

---

### Task 9: Home screen — FareMeter, PunchButtons, RideList

**Files:**
- Create: `src/lib/components/FareMeter.svelte`, `src/lib/components/PunchButtons.svelte`, `src/lib/components/RideList.svelte`
- Modify: `src/App.svelte`

- [ ] **Step 1: Write FareMeter**

`src/lib/components/FareMeter.svelte`:

```svelte
<script lang="ts">
  import { wouldHavePaid, verdict, formatMoney, formatShort, type Month } from '../model';

  let {
    month,
    defaultPassPrice,
    currency,
    onTogglePass
  }: { month: Month; defaultPassPrice: number; currency: string; onTogglePass: () => void } = $props();

  const paid = $derived(wouldHavePaid(month));
  const v = $derived(verdict(month, defaultPassPrice));
  const isPass = $derived(month.passPrice !== null);
</script>

<div class="ticket" style="text-align:center">
  <div class="ticket-head">{isPass ? '★ WOULD-HAVE-PAID METER ★' : '★ PAID PER-RIDE METER ★'}</div>

  {#key paid}
    <div class="meter-total wobble">{formatMoney(paid, currency)}</div>
  {/key}
  <div class="meter-sub">
    {isPass
      ? `OF ${formatMoney(month.passPrice!, currency)} PASS PRICE`
      : `VS ${formatMoney(defaultPassPrice, currency)} PASS PRICE`}
  </div>

  <div class="meter-verdict">
    {#if v.kind === 'worth-it'}
      <span class="stamp big thunk">PAID OFF</span>
      <div class="meter-note">+{formatMoney(v.amount, currency)} in your favour</div>
    {:else if v.kind === 'short'}
      <span class="stamp">{formatShort(v.amount)} TO GO</span>
    {:else if v.kind === 'good-call'}
      <span class="stamp">GOOD CALL</span>
      <div class="meter-note">{formatMoney(v.amount, currency)} under the pass</div>
    {:else}
      <span class="stamp blue">PASS WAS CHEAPER</span>
      <div class="meter-note">{formatMoney(v.amount, currency)} over</div>
    {/if}
  </div>

  <button class="linkish" onclick={onTogglePass}>
    {isPass ? 'no pass this month? →' : 'bought the pass after all? →'}
  </button>
</div>

<style>
  .meter-total { font-family: var(--font-display); font-size: 34px; margin-top: 10px; }
  .meter-sub { font-size: 10px; letter-spacing: 1px; }
  .meter-verdict { margin: 12px 0 6px; }
  .meter-note { font-size: 11px; margin-top: 6px; }
</style>
```

- [ ] **Step 2: Write PunchButtons**

`src/lib/components/PunchButtons.svelte`:

```svelte
<script lang="ts">
  import { formatShort, type FarePreset } from '../model';

  let { presets, onPunch }: { presets: FarePreset[]; onPunch: (p: FarePreset) => void } = $props();
</script>

<div class="punch-label">— PUNCH A RIDE —</div>
<div class="punch-row">
  {#each presets as p (p.id)}
    <button class="btn-fare" onclick={() => onPunch(p)}>
      {formatShort(p.amount)}
      {#if p.label}<span class="fare-label">{p.label}</span>{/if}
    </button>
  {/each}
</div>

<style>
  .punch-label { font-size: 11px; letter-spacing: 2px; text-align: center; margin: 18px 0 8px; }
  .punch-row { display: flex; gap: 8px; }
  .fare-label { display: block; font-size: 9px; font-weight: 400; letter-spacing: 1px; }
</style>
```

- [ ] **Step 3: Write RideList**

`src/lib/components/RideList.svelte`:

```svelte
<script lang="ts">
  import { formatMoney, type Month, type Ride } from '../model';

  let { month, currency, onUndo }: { month: Month; currency: string; onUndo: () => void } = $props();

  let scribbling = $state(false);

  type Row = { key: string; left: string; right: string };

  function sameDay(a: Date, b: Date): boolean {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }

  const rows = $derived.by(() => {
    const now = new Date();
    const byDay = new Map<string, Ride[]>();
    for (const r of month.rides) {
      const k = new Date(r.at).toDateString();
      if (!byDay.has(k)) byDay.set(k, []);
      byDay.get(k)!.push(r);
    }
    const out: Row[] = [];
    for (const [k, rides] of [...byDay.entries()].reverse()) {
      const day = new Date(k);
      if (sameDay(day, now)) {
        for (const r of rides.slice().reverse()) {
          const t = new Date(r.at);
          const hh = String(t.getHours()).padStart(2, '0');
          const mm = String(t.getMinutes()).padStart(2, '0');
          out.push({
            key: r.at + out.length,
            left: `today ${hh}:${mm}`,
            right: `${r.label ? r.label + ' · ' : ''}${formatMoney(r.amount, currency)}`
          });
        }
      } else {
        const total = rides.reduce((s, r) => s + r.amount, 0);
        out.push({
          key: k,
          left: day.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toLowerCase(),
          right: `${rides.length} ${rides.length === 1 ? 'ride' : 'rides'} · ${formatMoney(total, currency)}`
        });
      }
    }
    return out;
  });

  function scribble() {
    if (scribbling || month.rides.length === 0) return;
    scribbling = true;
    setTimeout(() => {
      scribbling = false;
      onUndo();
    }, 350);
  }
</script>

{#if month.rides.length > 0}
  <div class="ticket" style="margin-top:10px; padding:8px 14px">
    {#each rows as row, i (row.key)}
      <div class="stubline" class:scribbling={scribbling && i === 0}>
        <span>{row.left}</span><span>{row.right}</span>
      </div>
    {/each}
  </div>
  <div style="text-align:center; margin-top:6px">
    <button class="linkish" onclick={scribble}>✗ scribble out last punch</button>
  </div>
{/if}
```

- [ ] **Step 4: Wire the home screen in App.svelte**

Replace `src/App.svelte`'s `<script>` imports and add handlers — full new file:

```svelte
<script lang="ts">
  import { load, save } from './lib/store';
  import {
    addRide,
    currentMonth,
    monthIdFor,
    monthName,
    newMonth,
    rollover,
    togglePass,
    undoLastRide,
    updateCurrentMonth,
    type Data,
    type FarePreset,
    type Settings
  } from './lib/model';
  import FirstRun from './lib/components/FirstRun.svelte';
  import FareMeter from './lib/components/FareMeter.svelte';
  import PunchButtons from './lib/components/PunchButtons.svelte';
  import RideList from './lib/components/RideList.svelte';

  const initial = load(localStorage);
  let data = $state<Data | null>(initial.data ? rollover(initial.data, new Date()) : null);
  let quarantined = $state<string | null>(initial.quarantined);
  let view = $state<'home' | 'archive' | 'settings'>('home');

  $effect(() => {
    if (data) save(localStorage, data);
  });

  function begin(settings: Settings) {
    data = { version: 1, settings, months: [newMonth(monthIdFor(new Date()), settings)] };
  }

  function punch(p: FarePreset) {
    if (!data) return;
    data = updateCurrentMonth(rollover(data, new Date()), (m) => addRide(m, p.amount, p.label, new Date()));
  }

  function undo() {
    if (!data) return;
    data = updateCurrentMonth(data, undoLastRide);
  }

  function togglePassMonth() {
    if (!data) return;
    const price = data.settings.defaultPassPrice;
    data = updateCurrentMonth(data, (m) => togglePass(m, price));
  }

  function downloadQuarantined() {
    if (!quarantined) return;
    const blob = new Blob([quarantined], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'pass-tracker-quarantined.json';
    a.click();
    URL.revokeObjectURL(a.href);
    quarantined = null;
  }
</script>

{#if quarantined}
  <div class="ticket" style="margin-bottom:12px">
    <p style="font-size:12px; margin:6px 0">
      Your previous data couldn't be read. Download the raw file if you want to keep it — then we start fresh.
    </p>
    <button class="linkish" onclick={downloadQuarantined}>download quarantined data</button>
  </div>
{/if}

{#if !data}
  <FirstRun onComplete={begin} />
{:else}
  <header class="app-head">
    <button class="iconbtn" onclick={() => (view = 'archive')}>☰</button>
    <span>{monthName(currentMonth(data).id)}</span>
    <button class="iconbtn" onclick={() => (view = 'settings')}>⚙</button>
  </header>
  <FareMeter
    month={currentMonth(data)}
    defaultPassPrice={data.settings.defaultPassPrice}
    currency={data.settings.currency}
    onTogglePass={togglePassMonth}
  />
  <RideList month={currentMonth(data)} currency={data.settings.currency} onUndo={undo} />
  <PunchButtons presets={data.settings.presets} onPunch={punch} />
{/if}
```

(The `view` switch for archive/settings is wired in Tasks 10–11; until then ☰/⚙ change state without effect.)

- [ ] **Step 5: Verify manually**

Run: `bun run dev`. Check:
1. Punching a fare button ticks the meter up with a wobble and adds a "today HH:MM" line.
2. "✗ scribble out last punch" draws a strike through the top line, then removes it and the meter drops.
3. Punch enough rides to cross the pass price → the PAID OFF stamp thunks in, with "+X in your favour".
4. "no pass this month? →" flips the meter header to PAID PER-RIDE / VS pass price and shows GOOD CALL; the link now reads "bought the pass after all? →" and flips back.
5. Reload — everything persists.

- [ ] **Step 6: Run tests, commit**

Run: `bun run test` — Expected: PASS (36 tests).

```bash
git add src/App.svelte src/lib/components
git commit -m "feat: home screen — fare meter, punch buttons, ride list with scribble undo"
```

---

### Task 10: Archive drawer

**Files:**
- Create: `src/lib/components/ArchiveDrawer.svelte`
- Modify: `src/App.svelte`

- [ ] **Step 1: Write ArchiveDrawer**

`src/lib/components/ArchiveDrawer.svelte`:

```svelte
<script lang="ts">
  import { monthName, verdict, wouldHavePaid, formatMoney, type Month } from '../model';

  let {
    months,
    defaultPassPrice,
    currency,
    onClose
  }: { months: Month[]; defaultPassPrice: number; currency: string; onClose: () => void } = $props();

  const sealed = $derived(months.filter((m) => m.sealed).reverse());
</script>

<header class="app-head">
  <button class="iconbtn" onclick={onClose}>✕</button>
  <span>THE DRAWER</span>
  <span style="width:34px"></span>
</header>

{#if sealed.length === 0}
  <p style="text-align:center; font-size:12px; margin-top:32px">
    No finished months yet — your first stub appears when this month ends.
  </p>
{:else}
  {#each sealed as m, i (m.id)}
    {@const paid = wouldHavePaid(m)}
    {@const v = verdict(m, defaultPassPrice)}
    <div class="ticket" style="margin-bottom:10px; transform: rotate({i % 2 === 0 ? -0.5 : 0.6}deg)">
      <div style="display:flex; justify-content:space-between; align-items:center">
        <b style="font-size:13px; letter-spacing:1px">{monthName(m.id)}</b>
        {#if v.kind === 'worth-it'}<span class="stamp">WORTH IT</span>
        {:else if v.kind === 'short'}<span class="stamp blue">SHORT</span>
        {:else if v.kind === 'good-call'}<span class="stamp">GOOD CALL</span>
        {:else}<span class="stamp blue">PASS WAS CHEAPER</span>{/if}
      </div>
      <div style="font-size:11px; margin-top:6px; line-height:1.6">
        {#if m.passPrice !== null}
          {m.rides.length} rides · would-have-paid {formatMoney(paid, currency)}<br />
          pass {formatMoney(m.passPrice, currency)} →
          {v.kind === 'worth-it'
            ? `saved ${formatMoney(v.amount, currency)}`
            : `short by ${formatMoney(v.amount, currency)}`}
        {:else}
          no pass · {m.rides.length} rides · paid {formatMoney(paid, currency)}<br />
          vs pass {formatMoney(m.referencePassPrice, currency)} →
          {v.kind === 'good-call'
            ? `${formatMoney(v.amount, currency)} under`
            : `${formatMoney(v.amount, currency)} over`}
        {/if}
      </div>
    </div>
  {/each}
{/if}
```

- [ ] **Step 2: Wire into App.svelte**

In `src/App.svelte`, add the import:

```ts
import ArchiveDrawer from './lib/components/ArchiveDrawer.svelte';
```

and change the `{:else}` branch of the template to route views — replace from `{:else}` to the end with:

```svelte
{:else if view === 'archive'}
  <ArchiveDrawer
    months={data.months}
    defaultPassPrice={data.settings.defaultPassPrice}
    currency={data.settings.currency}
    onClose={() => (view = 'home')}
  />
{:else}
  <header class="app-head">
    <button class="iconbtn" onclick={() => (view = 'archive')}>☰</button>
    <span>{monthName(currentMonth(data).id)}</span>
    <button class="iconbtn" onclick={() => (view = 'settings')}>⚙</button>
  </header>
  <FareMeter
    month={currentMonth(data)}
    defaultPassPrice={data.settings.defaultPassPrice}
    currency={data.settings.currency}
    onTogglePass={togglePassMonth}
  />
  <RideList month={currentMonth(data)} currency={data.settings.currency} onUndo={undo} />
  <PunchButtons presets={data.settings.presets} onPunch={punch} />
{/if}
```

- [ ] **Step 3: Verify manually**

Run: `bun run dev`. ☰ opens THE DRAWER (empty-state text on a fresh install); ✕ returns home. To see stubs, temporarily seed one in the devtools console then reload:

```js
const d = JSON.parse(localStorage.getItem('pass-tracker-data'));
d.months.unshift({ id: '2026-06', passPrice: 200000, referencePassPrice: 200000, sealed: true,
  rides: Array.from({ length: 41 }, (_, i) => ({ at: `2026-06-${String((i % 28) + 1).padStart(2, '0')}T08:00:00.000Z`, amount: 7000 })) });
localStorage.setItem('pass-tracker-data', JSON.stringify(d));
```

Check: JUNE 2026 stub shows "41 rides · would-have-paid 287,000₫ / pass 200,000₫ → saved 87,000₫" with a WORTH IT stamp, slightly rotated. Remove the seed by re-importing or clearing storage afterwards if desired.

- [ ] **Step 4: Run tests, commit**

Run: `bun run test` — Expected: PASS (36 tests).

```bash
git add src/App.svelte src/lib/components/ArchiveDrawer.svelte
git commit -m "feat: archive drawer with verdict-stamped month stubs"
```

---

### Task 11: Settings panel with export/import

**Files:**
- Create: `src/lib/components/SettingsPanel.svelte`
- Modify: `src/App.svelte`

- [ ] **Step 1: Write SettingsPanel**

`src/lib/components/SettingsPanel.svelte`:

```svelte
<script lang="ts">
  import { importJson } from '../store';
  import type { Data, FarePreset, Settings } from '../model';

  let {
    data,
    onUpdate,
    onImport,
    onClose
  }: { data: Data; onUpdate: (s: Settings) => void; onImport: (d: Data) => void; onClose: () => void } = $props();

  let passPrice = $state(data.settings.defaultPassPrice);
  let currency = $state(data.settings.currency);
  let presets = $state<FarePreset[]>(data.settings.presets.map((p) => ({ ...p })));
  let error = $state('');

  function addPreset() {
    if (presets.length < 8) presets.push({ id: crypto.randomUUID(), label: '', amount: 0 });
  }

  function removePreset(id: string) {
    presets = presets.filter((p) => p.id !== id);
  }

  function apply() {
    error = '';
    if (!passPrice || passPrice <= 0) {
      error = 'Pass price must be above zero.';
      return;
    }
    const clean = presets
      .filter((p) => p.amount > 0)
      .map((p) => (p.label ? { id: p.id, label: p.label, amount: p.amount } : { id: p.id, amount: p.amount }));
    if (clean.length === 0) {
      error = 'Keep at least one fare preset.';
      return;
    }
    onUpdate({ currency: currency || '₫', defaultPassPrice: passPrice, presets: clean.slice(0, 8) });
    onClose();
  }

  function exportData() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `pass-tracker-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function importFile(e: Event) {
    error = '';
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const incoming = importJson(await file.text());
      const rides = incoming.months.reduce((s, m) => s + m.rides.length, 0);
      const ok = confirm(
        `This file: ${incoming.months.length} months, ${rides} rides — replace current ${data.months.length} months?`
      );
      if (ok) {
        onImport(incoming);
        onClose();
      }
    } catch (err) {
      error = err instanceof Error ? err.message : 'Import failed.';
    } finally {
      input.value = '';
    }
  }
</script>

<header class="app-head">
  <button class="iconbtn" onclick={onClose}>✕</button>
  <span>SETTINGS</span>
  <span style="width:34px"></span>
</header>

<div class="ticket">
  <label for="st-price">PASS PRICE (this month onward)</label>
  <input id="st-price" type="number" min="0" bind:value={passPrice} />

  <label for="st-currency">CURRENCY SYMBOL</label>
  <input id="st-currency" type="text" maxlength="4" bind:value={currency} />

  <label>FARE PRESETS</label>
  {#each presets as p, i (p.id)}
    <div style="display:flex; gap:6px; margin-bottom:6px; align-items:center">
      <input type="text" placeholder="label (bus…)" bind:value={presets[i].label} />
      <input type="number" placeholder="7000" min="0" bind:value={presets[i].amount} />
      <button class="linkish" onclick={() => removePreset(p.id)}>✕</button>
    </div>
  {/each}
  <button class="linkish" onclick={addPreset}>+ add preset</button>

  {#if error}<p class="error">{error}</p>{/if}
  <button class="btn-fare" style="width:100%; margin-top:14px" onclick={apply}>SAVE</button>
</div>

<div class="ticket" style="margin-top:12px">
  <div class="ticket-head">★ MOVE YOUR DATA ★</div>
  <div style="display:flex; justify-content:space-around; margin-top:10px">
    <button class="linkish" onclick={exportData}>export → file</button>
    <label class="linkish" style="width:auto; margin:0; font-size:12px; letter-spacing:normal">
      file → import
      <input type="file" accept="application/json,.json" onchange={importFile} style="display:none" />
    </label>
  </div>
</div>
```

- [ ] **Step 2: Wire into App.svelte**

Add the import:

```ts
import SettingsPanel from './lib/components/SettingsPanel.svelte';
```

Add the handlers to the script:

```ts
function updateSettings(s: Settings) {
  if (!data) return;
  data = { ...data, settings: s };
  data = updateCurrentMonth(data, (m) => (m.passPrice !== null ? { ...m, passPrice: s.defaultPassPrice } : m));
}

function replaceData(d: Data) {
  data = rollover(d, new Date());
}
```

Add a settings branch to the view routing, between the archive branch and the final `{:else}`:

```svelte
{:else if view === 'settings'}
  <SettingsPanel {data} onUpdate={updateSettings} onImport={replaceData} onClose={() => (view = 'home')} />
```

- [ ] **Step 3: Verify manually**

Run: `bun run dev`. Check:
1. ⚙ opens SETTINGS; changing pass price to 250000 and saving updates the meter's "OF 250,000₫ PASS PRICE" (current pass month follows the new default).
2. Add/remove presets → punch row updates.
3. Export downloads a JSON file; re-importing it shows the confirm dialog with correct counts and replaces data.
4. Importing a non-JSON file shows the friendly error inline.

- [ ] **Step 4: Run tests, commit**

Run: `bun run test` — Expected: PASS (36 tests).

```bash
git add src/App.svelte src/lib/components/SettingsPanel.svelte
git commit -m "feat: settings panel with pass price, presets, export/import"
```

---

### Task 12: Component smoke tests

**Files:**
- Create: `src/lib/components.test.ts`
- Modify: `package.json`, `vite.config.ts`

- [ ] **Step 1: Install testing-library**

Run: `bun add -d @testing-library/svelte@^5.2.4`

Modify `vite.config.ts` to add the svelteTesting plugin:

```ts
import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { svelteTesting } from '@testing-library/svelte/vite';

export default defineConfig({
  base: './',
  plugins: [svelte(), svelteTesting()],
  test: { environment: 'jsdom' }
});
```

- [ ] **Step 2: Write the failing tests**

`src/lib/components.test.ts`:

```ts
import { describe, expect, test } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import PunchButtons from './components/PunchButtons.svelte';
import FareMeter from './components/FareMeter.svelte';
import type { FarePreset, Month } from './model';

const month = (over: Partial<Month> = {}): Month => ({
  id: '2026-07',
  passPrice: 200000,
  referencePassPrice: 200000,
  rides: [],
  sealed: false,
  ...over
});

describe('PunchButtons', () => {
  test('clicking a fare button reports its preset', async () => {
    const hits: FarePreset[] = [];
    const preset: FarePreset = { id: 'a', label: 'bus', amount: 7000 };
    render(PunchButtons, { presets: [preset], onPunch: (p: FarePreset) => hits.push(p) });
    await fireEvent.click(screen.getByRole('button', { name: /7K/i }));
    expect(hits).toEqual([preset]);
  });
});

describe('FareMeter', () => {
  test('shows the would-have-paid total and distance to break-even', () => {
    const m = month({ rides: [{ at: '2026-07-01T08:00:00.000Z', amount: 128000 }] });
    render(FareMeter, { month: m, defaultPassPrice: 200000, currency: '₫', onTogglePass: () => {} });
    expect(screen.getByText('128,000₫')).toBeTruthy();
    expect(screen.getByText('72K TO GO')).toBeTruthy();
  });
  test('stamps PAID OFF at break-even', () => {
    const m = month({ rides: [{ at: '2026-07-01T08:00:00.000Z', amount: 200000 }] });
    render(FareMeter, { month: m, defaultPassPrice: 200000, currency: '₫', onTogglePass: () => {} });
    expect(screen.getByText('PAID OFF')).toBeTruthy();
  });
});
```

- [ ] **Step 3: Run tests**

Run: `bun run test`
Expected: PASS (39 tests). If the render fails with a "lifecycle_function_unavailable / mount" error, the `svelteTesting()` plugin addition in Step 1 is missing — fix and re-run.

- [ ] **Step 4: Commit**

```bash
git add package.json bun.lock vite.config.ts src/lib/components.test.ts
git commit -m "test: component smoke tests for punch buttons and fare meter"
```

---

### Task 13: PWA — installable & offline

**Files:**
- Modify: `package.json`, `vite.config.ts`

- [ ] **Step 1: Install and configure vite-plugin-pwa**

Run: `bun add -d vite-plugin-pwa@^0.21.0`

Modify `vite.config.ts`:

```ts
import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { svelteTesting } from '@testing-library/svelte/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    svelte(),
    svelteTesting(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Monthly Pass Tracker',
        short_name: 'Pass Tracker',
        description: 'Does the monthly pass actually save money?',
        theme_color: '#efe6cf',
        background_color: '#efe6cf',
        display: 'standalone',
        icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }]
      }
    })
  ],
  test: { environment: 'jsdom' }
});
```

- [ ] **Step 2: Verify the production build**

Run: `bun run build`
Expected: build succeeds; `dist/` contains `sw.js`, `manifest.webmanifest`, `icon.svg`.

Run: `bun run preview`, open the URL.
Check: app loads; devtools → Application → Service Workers shows an activated worker; setting Network to "Offline" and reloading still shows the app.

- [ ] **Step 3: Run tests, commit**

Run: `bun run test` — Expected: PASS (39 tests).

```bash
git add package.json bun.lock vite.config.ts
git commit -m "feat: installable offline PWA via vite-plugin-pwa"
```

---

### Task 14: README and final verification

**Files:**
- Create: `README.md`

- [ ] **Step 1: Write README.md**

```markdown
# Monthly Pass Tracker

Does the monthly transit pass actually save money? Punch each ride at its
single-ticket price; the fare meter compares the running total against the
pass price. Vintage paper-ticket UI. Local-first PWA — data stays on the
device; move it between devices with Settings → export/import.

## Develop

    bun install
    bun run dev        # dev server
    bun run test       # unit + component tests
    bun run build      # production build → dist/
    bun run preview    # serve the production build

## Deploy

The build is fully static (`base: './'`), so `dist/` can be hosted anywhere —
e.g. GitHub Pages: push the repo, enable Pages with a workflow or the
`gh-pages` branch, or drag `dist/` into Netlify. Install it from the browser
menu ("Add to Home Screen") on your phone.

Design spec: `docs/superpowers/specs/2026-07-03-monthly-pass-tracker-design.md`
```

- [ ] **Step 2: Full verification**

Run: `bun run test` — Expected: PASS (39 tests).
Run: `bun run build` — Expected: success.
Manual sweep on `bun run preview`: first-run → punch → scribble undo → PAID OFF → no-pass toggle → drawer → settings → export → import.

- [ ] **Step 3: Commit**

```bash
git add README.md
git commit -m "docs: README with usage and deploy notes"
```
