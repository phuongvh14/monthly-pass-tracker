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
