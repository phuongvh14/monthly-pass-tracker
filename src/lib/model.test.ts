import { describe, expect, test } from 'vitest';
import { monthIdFor, monthName, verdict, wouldHavePaid, type Month, type Ride } from './model';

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
