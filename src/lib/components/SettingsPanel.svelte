<script lang="ts">
  import { importJson } from '../store';
  import type { Data, FarePreset, Settings } from '../model';

  let {
    data,
    onUpdate,
    onImport,
    onClose
  }: { data: Data; onUpdate: (s: Settings) => void; onImport: (d: Data) => void; onClose: () => void } = $props();

  // Svelte binds an empty type="number" input to null, so new rows widen amount to number | null
  // (mirrors FirstRun.svelte); existing presets still load their real numbers.
  type Row = { id: string; label: string; amount: number | null };

  let passPrice = $state<number | null>(data.settings.defaultPassPrice);
  let currency = $state(data.settings.currency);
  let presets = $state<Row[]>(data.settings.presets.map((p) => ({ id: p.id, label: p.label ?? '', amount: p.amount })));
  let error = $state('');

  function addPreset() {
    if (presets.length < 8) presets.push({ id: crypto.randomUUID(), label: '', amount: null });
  }

  function removePreset(id: string) {
    presets = presets.filter((p) => p.id !== id);
  }

  function apply() {
    error = '';
    if (typeof passPrice !== 'number' || passPrice <= 0) {
      error = 'Pass price must be above zero.';
      return;
    }
    const clean: FarePreset[] = presets
      .filter((p): p is Row & { amount: number } => typeof p.amount === 'number' && p.amount > 0)
      .map((p) => (p.label ? { id: p.id, label: p.label, amount: p.amount } : { id: p.id, amount: p.amount }));
    if (clean.length === 0) {
      error = 'Keep at least one fare preset.';
      return;
    }
    onUpdate({ currency: currency || '₫', defaultPassPrice: passPrice, presets: clean.slice(0, 8) });
    onClose();
  }

  function exportData() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `pass-tracker-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function importFile(e: Event) {
    error = '';
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const incoming = importJson(await file.text());
      const rides = incoming.months.reduce((s, m) => s + m.rides.length, 0);
      const ok = confirm(
        `This file: ${incoming.months.length} months, ${rides} rides — replace current ${data.months.length} months?`
      );
      if (ok) {
        onImport(incoming);
        onClose();
      }
    } catch (err) {
      error = err instanceof Error ? err.message : 'Import failed.';
    } finally {
      input.value = '';
    }
  }
</script>

<header class="app-head">
  <button class="iconbtn" onclick={onClose} aria-label="close settings">✕</button>
  <span>SETTINGS</span>
  <span style="width:34px"></span>
</header>

<div class="ticket">
  <label for="st-price">PASS PRICE (this month onward)</label>
  <input id="st-price" type="number" min="0" bind:value={passPrice} />

  <label for="st-currency">CURRENCY SYMBOL</label>
  <input id="st-currency" type="text" maxlength="4" bind:value={currency} />

  <span id="st-presets-label" class="presets-label">FARE PRESETS</span>
  <div role="group" aria-labelledby="st-presets-label">
    {#each presets as p, i (p.id)}
      <div style="display:flex; gap:6px; margin-bottom:6px; align-items:center">
        <input type="text" placeholder="label (bus…)" aria-label="preset label" bind:value={presets[i].label} />
        <input type="number" placeholder="7000" min="0" aria-label="preset amount" bind:value={presets[i].amount} />
        <button class="linkish" aria-label="remove preset" onclick={() => removePreset(p.id)}>✕</button>
      </div>
    {/each}
  </div>
  <button class="linkish" onclick={addPreset}>+ add preset</button>

  {#if error}<p class="error">{error}</p>{/if}
  <button class="btn-fare" style="width:100%; margin-top:14px" onclick={apply}>SAVE</button>
</div>

<div class="ticket" style="margin-top:12px">
  <div class="ticket-head">★ MOVE YOUR DATA ★</div>
  <p style="font-size:10px; text-align:center; margin:6px 0 0; opacity:.7">
    exports your saved data — press SAVE first if you changed anything above
  </p>
  <div style="display:flex; justify-content:space-around; margin-top:10px">
    <button class="linkish" onclick={exportData}>export → file</button>
    <label class="linkish" style="width:auto; margin:0; font-size:12px; letter-spacing:normal">
      file → import
      <input type="file" accept="application/json,.json" onchange={importFile} style="display:none" />
    </label>
  </div>
</div>

<style>
  .presets-label {
    font-size: 11px;
    letter-spacing: 1px;
    display: block;
    margin: 10px 0 4px;
  }
</style>
