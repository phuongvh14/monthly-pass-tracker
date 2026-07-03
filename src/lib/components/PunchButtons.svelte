<script lang="ts">
  import { formatShort, type FarePreset } from '../model';

  let { presets, onPunch }: { presets: FarePreset[]; onPunch: (p: FarePreset) => void } = $props();
</script>

<div class="punch-label">— PUNCH A RIDE —</div>
<div class="punch-row">
  {#each presets as p (p.id)}
    <button class="btn-fare" onclick={() => onPunch(p)}>
      {formatShort(p.amount)}
      {#if p.label}<span class="fare-label">{p.label}</span>{/if}
    </button>
  {/each}
</div>

<style>
  .punch-label { font-size: 11px; letter-spacing: 2px; text-align: center; margin: 18px 0 8px; }
  .punch-row { display: flex; gap: 8px; }
  .fare-label { display: block; font-size: 9px; font-weight: 400; letter-spacing: 1px; }
</style>
