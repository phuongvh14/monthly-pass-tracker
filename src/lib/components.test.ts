import { describe, expect, test, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/svelte';
import PunchButtons from './components/PunchButtons.svelte';
import FareMeter from './components/FareMeter.svelte';
import ArchiveDrawer from './components/ArchiveDrawer.svelte';
import RideList from './components/RideList.svelte';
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

describe('ArchiveDrawer', () => {
  test('renders a WORTH IT stub for a sealed profitable month', () => {
    const sealed = month({
      id: '2026-06',
      sealed: true,
      rides: [{ at: '2026-06-10T08:00:00.000Z', amount: 287000 }]
    });
    render(ArchiveDrawer, {
      months: [sealed, month()],
      defaultPassPrice: 200000,
      currency: '₫',
      onClose: () => {}
    });
    expect(screen.getByText('JUNE 2026')).toBeTruthy();
    expect(screen.getByText('WORTH IT')).toBeTruthy();
    expect(screen.queryByText('JULY 2026')).toBeNull();
  });
});

describe('RideList', () => {
  test('scribble strikes then reports undo after the animation', async () => {
    vi.useFakeTimers();
    try {
      let undone = 0;
      const m = month({ rides: [{ at: new Date().toISOString(), amount: 7000 }] }); // today → animated path
      render(RideList, { month: m, currency: '₫', onUndo: () => undone++ });
      await fireEvent.click(screen.getByRole('button', { name: /scribble out last punch/i }));
      expect(undone).toBe(0); // not yet — animation window
      vi.advanceTimersByTime(350);
      expect(undone).toBe(1);
    } finally {
      vi.useRealTimers();
    }
  });
});
