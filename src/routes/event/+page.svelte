<script lang="ts">
  import type { PageData } from './$types';
  import Seo from '$components/common/Seo.svelte';
  import ChannelTitle from '$components/ui/ChannelTitle.svelte';
  import PageHeader from '$components/ui/PageHeader.svelte';
  import { absoluteUrl } from '$lib/seo';
  import { monthKey, monthLabel } from '$lib/event';
  import type { EventItem } from '$lib/api';
  import EventSpotlight from '$components/event/EventSpotlight.svelte';
  import EventAgendaRow from '$components/event/EventAgendaRow.svelte';

  export let data: PageData;

  const trail = [{ name: 'Jadwal Event', path: '/event' }];

  $: siteName = data.settings?.site_name ?? 'Mokultur';
  $: description = `Jadwal event anime, game, cosplay, dan pop culture terdekat di Indonesia, lengkap dengan tanggal, lokasi, dan link tiket dari ${siteName}.`;

  // Filters run on the client: the whole schedule is already on the page, and
  // without JS every event simply stays visible.
  let city = 'all';
  let month = 'all';

  $: cities = [...new Set(data.upcoming.map((e) => e.city).filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b, 'id'));
  $: months = [...new Set(data.upcoming.map((e) => monthKey(e.startDate)))].sort();
  $: filtering = city !== 'all' || month !== 'all';
  $: spotlight = data.upcoming[0] ?? null;
  $: matches = data.upcoming.filter((e) => (city === 'all' || e.city === city) && (month === 'all' || monthKey(e.startDate) === month));
  // The spotlight already shows the next event; repeat it only inside a filter.
  $: listed = filtering ? matches : matches.filter((e) => e !== spotlight);
  $: groups = listed.reduce<{ key: string; events: EventItem[] }[]>((acc, e) => {
    const key = monthKey(e.startDate);
    const last = acc[acc.length - 1];
    if (last?.key === key) last.events.push(e);
    else acc.push({ key, events: [e] });
    return acc;
  }, []);

  function showAll() {
    city = 'all';
    month = 'all';
  }
</script>

<Seo
  title="Jadwal Event Anime, Game, dan Cosplay"
  {description}
  path="/event"
  image={spotlight?.poster ? { url: spotlight.poster, alt: `Poster ${spotlight.name}` } : null}
  {trail}
  jsonLd={[
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: 'Jadwal Event',
      description,
      url: absoluteUrl('/event'),
      mainEntity: {
        '@type': 'ItemList',
        itemListElement: data.upcoming.slice(0, 20).map((e, i) => ({ '@type': 'ListItem', position: i + 1, url: absoluteUrl(`/event/${e.slug}`), name: e.name })),
      },
    },
  ]}
/>

<div class="agenda page-shell container-xl">
  <PageHeader
    title="Jadwal Event"
    description="Event anime, game, cosplay, dan pop culture yang bisa kamu datangi. Tambahkan ke kalender supaya tidak terlewat."
    {trail}
  >
    <svelte:fragment slot="meta">
      {#if data.upcoming.length}<span><strong>{data.upcoming.length}</strong> event mendatang</span>{/if}
    </svelte:fragment>
  </PageHeader>

  {#if spotlight}
    <EventSpotlight event={spotlight} />
  {/if}

  {#if data.upcoming.length > 1}
    <div class="agenda-filters" role="group" aria-label="Saring jadwal">
      {#if cities.length > 1}
        <div class="agenda-filters__set">
          <span class="agenda-filters__label" id="agenda-city">Kota</span>
          <ul class="chip-row chip-row--wrap" aria-labelledby="agenda-city">
            <li><button type="button" class:is-active={city === 'all'} aria-pressed={city === 'all'} on:click={() => (city = 'all')}>Semua</button></li>
            {#each cities as name (name)}
              <li><button type="button" class:is-active={city === name} aria-pressed={city === name} on:click={() => (city = name)}>{name}</button></li>
            {/each}
          </ul>
        </div>
      {/if}
      {#if months.length > 1}
        <div class="agenda-filters__set">
          <span class="agenda-filters__label" id="agenda-month">Bulan</span>
          <ul class="chip-row chip-row--wrap" aria-labelledby="agenda-month">
            <li><button type="button" class:is-active={month === 'all'} aria-pressed={month === 'all'} on:click={() => (month = 'all')}>Semua</button></li>
            {#each months as key (key)}
              <li><button type="button" class:is-active={month === key} aria-pressed={month === key} on:click={() => (month = key)}>{monthLabel(key)}</button></li>
            {/each}
          </ul>
        </div>
      {/if}
    </div>
  {/if}

  <p class="visually-hidden" role="status">{filtering ? `${matches.length} event cocok` : ''}</p>
  <section class="agenda-list" aria-label="Agenda event">
    {#if groups.length}
      {#each groups as group (group.key)}
        <h2 class="agenda-month">{monthLabel(group.key)}</h2>
        {#each group.events as event, i (i)}
          <EventAgendaRow {event} />
        {/each}
      {/each}
    {:else if filtering}
      <div class="empty-state">
        <i class="bi bi-calendar2-week" aria-hidden="true"></i>
        <h2>Belum ada event untuk pilihan ini</h2>
        <p>Coba kota atau bulan lain.</p>
        <button type="button" class="theme-btn theme-btn--see-all theme-btn--sm" on:click={showAll}>Tampilkan semua</button>
      </div>
    {:else if data.failed}
      <div class="empty-state" role="alert">
        <i class="bi bi-exclamation-circle" aria-hidden="true"></i>
        <h2>Jadwal belum bisa dimuat</h2>
        <p>Coba muat ulang halaman ini sebentar lagi.</p>
      </div>
    {:else if !spotlight}
      <div class="empty-state">
        <i class="bi bi-calendar2-week" aria-hidden="true"></i>
        <h2>Belum ada event mendatang</h2>
        <p>Pantau terus, jadwal baru ditambahkan setiap minggu.</p>
      </div>
    {/if}
  </section>

  <aside class="agenda-cta">
    <div>
      <h2><ChannelTitle title="Punya event?" mark="event?" /></h2>
      <p>Kirim detail event-mu. Kami bantu masukkan ke jadwal dan bicarakan liputannya.</p>
    </div>
    <a class="theme-btn theme-btn--primary" href="/contact?type=event"><i class="bi bi-send" aria-hidden="true"></i> Daftarkan event</a>
  </aside>

  {#if data.past.length}
    <details class="agenda-past">
      <summary>
        <h2>Sudah lewat</h2>
        <small>{data.past.length} event</small>
        <i class="bi bi-chevron-down" aria-hidden="true"></i>
      </summary>
      <div class="agenda-past__list">
        {#each data.past as event, i (i)}
          <EventAgendaRow {event} past />
        {/each}
      </div>
    </details>
  {/if}
</div>

<style>
  .agenda-filters { display: grid; gap: 0.6rem; margin: 2rem 0 0.5rem; }
  .agenda-filters__set { display: flex; align-items: flex-start; gap: 0.4rem; }
  .agenda-filters__label { flex: none; min-width: 3.5rem; font-size: 0.8125rem; font-weight: 700; line-height: 36px; color: #6b7280; }
  .agenda-list { margin-top: 0.5rem; }
  .agenda-month {
    position: sticky;
    top: var(--site-header-h, 94px);
    z-index: 2;
    margin: 1.75rem 0 0;
    padding: 0.6rem 0;
    background: #fff;
    border-bottom: 2px solid #1a1a1a;
    font-size: 1.125rem;
    font-weight: 800;
    letter-spacing: -0.01em;
  }

  .agenda-cta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 1rem 2rem;
    margin: 2.5rem 0 0;
    padding: 1.25rem 1.5rem;
    border: 1px dashed #d1d5db;
    border-radius: 18px;
  }
  .agenda-cta h2 { margin: 0; font-size: 1.125rem; font-weight: 800; }
  .agenda-cta p { margin: 0.2rem 0 0; color: #6b7280; font-size: 0.875rem; }
  .agenda-cta .theme-btn { box-shadow: none; }

  .agenda-past { margin-top: 2rem; }
  .agenda-past summary {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 0.9rem 0;
    border-bottom: 1px solid #ececec;
    cursor: pointer;
    list-style: none;
  }
  .agenda-past summary::-webkit-details-marker { display: none; }
  .agenda-past h2 { margin: 0; font-size: 1.125rem; font-weight: 800; }
  .agenda-past summary small { color: #6b7280; font-weight: 600; font-size: 0.8125rem; }
  .agenda-past summary i { margin-left: auto; transition: transform 200ms ease; }
  .agenda-past[open] summary i { transform: rotate(180deg); }
  .agenda-past summary:focus-visible { outline: 3px solid var(--site-dark, #111); outline-offset: 2px; border-radius: 6px; }

  @media (max-width: 767px) {
    .agenda-filters__set { flex-direction: column; }
    .agenda-filters__label { line-height: 1.4; }
  }
  @media (prefers-reduced-motion: reduce) { .agenda-past summary i { transition: none; } }
</style>
