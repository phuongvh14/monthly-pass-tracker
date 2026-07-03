<script lang="ts">
  import type { FarePreset, Settings } from '../model';

  let { onComplete }: { onComplete: (s: Settings) => void } = $props();

  let passPrice = $state(0);
  let currency = $state('₫');
  let presets = $state<FarePreset[]>([{ id: crypto.randomUUID(), label: '', amount: 0 }]);
  let error = $state('');

  function addPreset() {
    if (presets.length < 8) presets.push({ id: crypto.randomUUID(), label: '', amount: 0 });
  }

  function start() {
    if (!passPrice || passPrice <= 0) {
      error = 'Enter your monthly pass price.';
      return;
    }
    const clean = presets
      .filter((p) => p.amount > 0)
      .map((p) => (p.label ? { id: p.id, label: p.label, amount: p.amount } : { id: p.id, amount: p.amount }));
    if (clean.length === 0) {
      error = 'Add at least one fare preset.';
      return;
    }
    onComplete({ currency: currency || '₫', defaultPassPrice: passPrice, presets: clean });
  }
</script>

<div class="ticket" style="margin-top:24px">
  <div class="ticket-head">★ FILL IN YOUR TICKET ★</div>

  <label for="fr-price">MONTHLY PASS PRICE</label>
  <input id="fr-price" type="number" min="0" bind:value={passPrice} />

  <label for="fr-currency">CURRENCY SYMBOL</label>
  <input id="fr-currency" type="text" maxlength="4" bind:value={currency} />

  <span id="fr-presets-label" class="presets-label">FARE PRESETS — single-ticket prices you'll punch</span>
  <div role="group" aria-labelledby="fr-presets-label">
    {#each presets as p, i (p.id)}
      <div style="display:flex; gap:6px; margin-bottom:6px">
        <input type="text" placeholder="label (bus…)" aria-label="preset label" bind:value={presets[i].label} />
        <input type="number" placeholder="7000" min="0" aria-label="preset amount" bind:value={presets[i].amount} />
      </div>
    {/each}
  </div>
  <button class="linkish" onclick={addPreset}>+ add preset</button>

  {#if error}<p class="error">{error}</p>{/if}
  <button class="btn-fare" style="width:100%; margin-top:14px" onclick={start}>START TRACKING</button>
</div>

<style>
  .presets-label {
    font-size: 11px;
    letter-spacing: 1px;
    display: block;
    margin: 10px 0 4px;
  }
</style>
