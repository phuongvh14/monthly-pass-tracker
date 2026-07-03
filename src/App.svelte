<script lang="ts">
  import { load, save } from './lib/store';
  import {
    monthIdFor,
    monthName,
    newMonth,
    rollover,
    currentMonth,
    addRide,
    togglePass,
    undoLastRide,
    updateCurrentMonth,
    type Data,
    type Settings,
    type FarePreset
  } from './lib/model';
  import FirstRun from './lib/components/FirstRun.svelte';
  import FareMeter from './lib/components/FareMeter.svelte';
  import RideList from './lib/components/RideList.svelte';
  import PunchButtons from './lib/components/PunchButtons.svelte';
  import ArchiveDrawer from './lib/components/ArchiveDrawer.svelte';
  import SettingsPanel from './lib/components/SettingsPanel.svelte';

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

  function punch(p: FarePreset) {
    if (!data) return;
    data = updateCurrentMonth(rollover(data, new Date()), (m) => addRide(m, p.amount, p.label, new Date()));
  }

  function undo() {
    if (!data) return;
    data = updateCurrentMonth(data, undoLastRide);
  }

  function togglePassMonth() {
    if (!data) return;
    const price = data.settings.defaultPassPrice;
    data = updateCurrentMonth(data, (m) => togglePass(m, price));
  }

  function updateSettings(s: Settings) {
    if (!data) return;
    data = { ...data, settings: s };
    data = updateCurrentMonth(data, (m) => (m.passPrice !== null ? { ...m, passPrice: s.defaultPassPrice } : m));
  }

  function replaceData(d: Data) {
    data = rollover(d, new Date());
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
{:else if view === 'archive'}
  <ArchiveDrawer
    months={data.months}
    defaultPassPrice={data.settings.defaultPassPrice}
    currency={data.settings.currency}
    onClose={() => (view = 'home')}
  />
{:else if view === 'settings'}
  <SettingsPanel {data} onUpdate={updateSettings} onImport={replaceData} onClose={() => (view = 'home')} />
{:else}
  <header class="app-head">
    <button class="iconbtn" onclick={() => (view = 'archive')} aria-label="open archive">☰</button>
    <span>{monthName(currentMonth(data).id)}</span>
    <button class="iconbtn" onclick={() => (view = 'settings')} aria-label="open settings">⚙</button>
  </header>
  <FareMeter
    month={currentMonth(data)}
    defaultPassPrice={data.settings.defaultPassPrice}
    currency={data.settings.currency}
    onTogglePass={togglePassMonth}
  />
  <RideList month={currentMonth(data)} currency={data.settings.currency} onUndo={undo} />
  <PunchButtons presets={data.settings.presets} onPunch={punch} />
{/if}
