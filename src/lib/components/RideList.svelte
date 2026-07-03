<script lang="ts">
  import { formatMoney, type Month, type Ride } from '../model';

  let { month, currency, onUndo }: { month: Month; currency: string; onUndo: () => void } = $props();

  let scribbling = $state(false);
  let timer: ReturnType<typeof setTimeout> | undefined;

  // Clear a pending scribble timer on unmount so onUndo() can't fire after a view switch.
  $effect(() => () => clearTimeout(timer));

  type Row = { key: string; left: string; right: string; today: boolean };

  function sameDay(a: Date, b: Date): boolean {
    return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  }

  // Relies on month.rides being chronological by construction (addRide appends) and Map
  // preserving insertion order, so reversing the buckets/rides yields newest-first rows.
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
            right: `${r.label ? r.label + ' · ' : ''}${formatMoney(r.amount, currency)}`,
            today: true
          });
        }
      } else {
        const total = rides.reduce((s, r) => s + r.amount, 0);
        out.push({
          key: k,
          left: day.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toLowerCase(),
          right: `${rides.length} ${rides.length === 1 ? 'ride' : 'rides'} · ${formatMoney(total, currency)}`,
          today: false
        });
      }
    }
    return out;
  });

  function scribble() {
    if (scribbling || month.rides.length === 0) return;
    // Only animate the strike when the top row is an itemized today-ride; striking a
    // day-summary line would be dissonant, so undo immediately in that case.
    if (!rows[0]?.today) {
      onUndo();
      return;
    }
    scribbling = true;
    timer = setTimeout(() => {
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
