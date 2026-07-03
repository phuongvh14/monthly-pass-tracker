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
