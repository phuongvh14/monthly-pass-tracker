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
