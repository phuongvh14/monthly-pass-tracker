<script lang="ts">
  import { load, save } from './lib/store';
  import {
    monthIdFor,
    monthName,
    newMonth,
    rollover,
    currentMonth,
    type Data,
    type Settings
  } from './lib/model';
  import FirstRun from './lib/components/FirstRun.svelte';

  const initial = load(localStorage);
  let data = $state<Data | null>(initial.data ? rollover(initial.data, new Date()) : null);
  let quarantined = $state<string | null>(initial.quarantined);
  let saveFailed = $state(false);
  let view = $state<'home' | 'archive' | 'settings'>('home');

  $effect(() => {
    if (data) saveFailed = !save(localStorage, data);
  });

  function begin(settings: Settings) {
    data = { version: 1, settings, months: [newMonth(monthIdFor(new Date()), settings)] };
  }

  function downloadQuarantined() {
    if (!quarantined) return;
    const blob = new Blob([quarantined], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'pass-tracker-quarantined.json';
    a.click();
    URL.revokeObjectURL(a.href);
    quarantined = null;
  }
</script>

{#if quarantined}
  <div class="ticket" style="margin-bottom:12px">
    <p style="font-size:12px; margin:6px 0">
      Your previous data couldn't be read. Download the raw file if you want to keep it — then we start fresh.
    </p>
    <button class="linkish" onclick={downloadQuarantined}>download quarantined data</button>
  </div>
{/if}

{#if saveFailed}
  <div class="ticket" style="margin-bottom:12px">
    <p class="error" style="margin:6px 0">
      Couldn't save to this browser's storage — your latest changes may be lost on reload.
    </p>
  </div>
{/if}

{#if !data}
  <FirstRun onComplete={begin} />
{:else}
  <header class="app-head">
    <button class="iconbtn" onclick={() => (view = 'archive')}>☰</button>
    <span>{monthName(currentMonth(data).id)}</span>
    <button class="iconbtn" onclick={() => (view = 'settings')}>⚙</button>
  </header>
  <p style="text-align:center; font-size:12px">home screen arrives in the next task (view: {view})</p>
{/if}
