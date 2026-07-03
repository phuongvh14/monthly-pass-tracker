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

/** Assumes a validated `YYYY-MM` id (store-level validateData enforces this on import). */
export function monthName(id: string): string {
  const [y, m] = id.split('-').map(Number);
  const name = new Date(y, m - 1, 1).toLocaleString('en-US', { month: 'long' });
  return `${name.toUpperCase()} ${y}`;
}

export function wouldHavePaid(month: Month): number {
  return month.rides.reduce((sum, r) => sum + r.amount, 0);
}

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

/**
 * `at` is stored as a UTC ISO datetime; month membership comes from the containing
 * Month record (the month the ride was punched into), never re-derived from `at`.
 */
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

/** Invariant: `data.months` is never empty (first run seeds a month; rollover only appends). */
export function currentMonth(data: Data): Month {
  return data.months[data.months.length - 1];
}

/** Invariant: `data.months` is never empty (first run seeds a month; rollover only appends). */
export function updateCurrentMonth(data: Data, fn: (m: Month) => Month): Data {
  const months = [...data.months];
  months[months.length - 1] = fn(months[months.length - 1]);
  return { ...data, months };
}

export function rollover(data: Data, now: Date): Data {
  const id = monthIdFor(now);
  const last = data.months[data.months.length - 1];
  if (last && last.id === id) return data;
  const months = data.months.map((m) =>
    m.sealed ? m : { ...m, sealed: true, referencePassPrice: data.settings.defaultPassPrice }
  );
  return { ...data, months: [...months, newMonth(id, data.settings)] };
}

export function formatMoney(amount: number, currency: string): string {
  return amount.toLocaleString('en-US') + currency;
}

export function formatShort(amount: number): string {
  return amount >= 1000 ? `${Math.round(amount / 1000)}K` : String(amount);
}
