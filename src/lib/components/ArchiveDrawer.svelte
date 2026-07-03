<script lang="ts">
  import { monthName, verdict, wouldHavePaid, formatMoney, type Month } from '../model';

  let {
    months,
    defaultPassPrice,
    currency,
    onClose
  }: { months: Month[]; defaultPassPrice: number; currency: string; onClose: () => void } = $props();

  const sealed = $derived(months.filter((m) => m.sealed).reverse());
</script>

<header class="app-head">
  <button class="iconbtn" onclick={onClose} aria-label="close archive">✕</button>
  <span>THE DRAWER</span>
  <span style="width:34px"></span>
</header>

{#if sealed.length === 0}
  <p style="text-align:center; font-size:12px; margin-top:32px">
    No finished months yet — your first stub appears when this month ends.
  </p>
{:else}
  {#each sealed as m, i (m.id)}
    {@const paid = wouldHavePaid(m)}
    {@const v = verdict(m, defaultPassPrice)}
    <div class="ticket" style="margin-bottom:10px; transform: rotate({i % 2 === 0 ? -0.5 : 0.6}deg)">
      <div style="display:flex; justify-content:space-between; align-items:center">
        <b style="font-size:13px; letter-spacing:1px">{monthName(m.id)}</b>
        {#if v.kind === 'worth-it'}<span class="stamp">WORTH IT</span>
        {:else if v.kind === 'short'}<span class="stamp blue">SHORT</span>
        {:else if v.kind === 'good-call'}<span class="stamp">GOOD CALL</span>
        {:else}<span class="stamp blue">PASS WAS CHEAPER</span>{/if}
      </div>
      <div style="font-size:11px; margin-top:6px; line-height:1.6">
        {#if m.passPrice !== null}
          {m.rides.length} rides · would-have-paid {formatMoney(paid, currency)}<br />
          pass {formatMoney(m.passPrice, currency)} →
          {v.kind === 'worth-it'
            ? `saved ${formatMoney(v.amount, currency)}`
            : `short by ${formatMoney(v.amount, currency)}`}
        {:else}
          no pass · {m.rides.length} rides · paid {formatMoney(paid, currency)}<br />
          vs pass {formatMoney(m.referencePassPrice, currency)} →
          {v.kind === 'good-call'
            ? `${formatMoney(v.amount, currency)} under`
            : `${formatMoney(v.amount, currency)} over`}
        {/if}
      </div>
    </div>
  {/each}
{/if}
