import { describe, expect, test } from 'vitest';
import {
  addRide,
  currentMonth,
  formatMoney,
  formatShort,
  monthIdFor,
  monthName,
  newMonth,
  rollover,
  togglePass,
  undoLastRide,
  updateCurrentMonth,
  verdict,
  wouldHavePaid,
  type Data,
  type Month,
  type Ride,
  type Settings
} from './model';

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
  test('togglePass does not mutate its input', () => {
    const m = month();
    togglePass(m, 200000);
    expect(m.passPrice).toBe(200000);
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

  test('rollover keeps already-sealed months by reference', () => {
    const sealedJune = month({ id: '2026-06', sealed: true });
    const data: Data = { version: 1, settings, months: [sealedJune, month()] };
    expect(rollover(data, new Date(2026, 7, 1)).months[0]).toBe(sealedJune);
  });
});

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
