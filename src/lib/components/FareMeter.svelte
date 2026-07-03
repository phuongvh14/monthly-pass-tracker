<script lang="ts">
  import { wouldHavePaid, verdict, formatMoney, formatShort, type Month } from '../model';

  let {
    month,
    defaultPassPrice,
    currency,
    onTogglePass
  }: { month: Month; defaultPassPrice: number; currency: string; onTogglePass: () => void } = $props();

  const paid = $derived(wouldHavePaid(month));
  const v = $derived(verdict(month, defaultPassPrice));
  const isPass = $derived(month.passPrice !== null);
</script>

<div class="ticket" style="text-align:center">
  <div class="ticket-head">{isPass ? '★ WOULD-HAVE-PAID METER ★' : '★ PAID PER-RIDE METER ★'}</div>

  {#key paid}
    <div class="meter-total wobble">{formatMoney(paid, currency)}</div>
  {/key}
  <div class="meter-sub">
    {isPass
      ? `OF ${formatMoney(month.passPrice!, currency)} PASS PRICE`
      : `VS ${formatMoney(defaultPassPrice, currency)} PASS PRICE`}
  </div>

  <div class="meter-verdict">
    {#if v.kind === 'worth-it'}
      <span class="stamp big thunk">PAID OFF</span>
      <div class="meter-note">+{formatMoney(v.amount, currency)} in your favour</div>
    {:else if v.kind === 'short'}
      <span class="stamp">{formatShort(v.amount)} TO GO</span>
    {:else if v.kind === 'good-call'}
      <span class="stamp">GOOD CALL</span>
      <div class="meter-note">{formatMoney(v.amount, currency)} under the pass</div>
    {:else}
      <span class="stamp blue">PASS WAS CHEAPER</span>
      <div class="meter-note">{formatMoney(v.amount, currency)} over</div>
    {/if}
  </div>

  <button class="linkish" onclick={onTogglePass}>
    {isPass ? 'no pass this month? →' : 'bought the pass after all? →'}
  </button>
</div>

<style>
  .meter-total { font-family: var(--font-display); font-size: 34px; margin-top: 10px; }
  .meter-sub { font-size: 10px; letter-spacing: 1px; }
  .meter-verdict { margin: 12px 0 6px; }
  .meter-note { font-size: 11px; margin-top: 6px; }
</style>
