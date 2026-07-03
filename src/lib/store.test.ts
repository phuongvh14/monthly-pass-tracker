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
    expect(save(localStorage, data)).toBe(true);
    expect(load(localStorage)).toEqual({ data, quarantined: null });
  });
  test('save returns false when storage throws (quota/blocked)', () => {
    const throwing = {
      setItem() {
        throw new Error('quota');
      }
    } as unknown as Storage;
    expect(save(throwing, data)).toBe(false);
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
  test('an existing quarantine is not clobbered by a later corruption', () => {
    localStorage.setItem('pass-tracker-data', '{corrupt A');
    load(localStorage); // quarantines A
    localStorage.setItem('pass-tracker-data', '{corrupt B');
    const r = load(localStorage);
    expect(r.data).toBeNull();
    expect(r.quarantined).toBe('{corrupt B');
    expect(localStorage.getItem('pass-tracker-quarantine')).toBe('{corrupt A');
    expect(localStorage.getItem('pass-tracker-data')).toBeNull();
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
  test('rejects empty presets', () => {
    const d = structuredClone(data);
    d.settings.presets = [];
    expect(validateData(d)).toBe(false);
  });
  test('rejects more than 8 presets', () => {
    const d = structuredClone(data);
    d.settings.presets = Array.from({ length: 9 }, (_, i) => ({ id: `p${i}`, amount: 7000 }));
    expect(validateData(d)).toBe(false);
  });
  test('rejects empty months (invariant: months never empty)', () => {
    const d = structuredClone(data);
    d.months = [];
    expect(validateData(d)).toBe(false);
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
