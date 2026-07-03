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
