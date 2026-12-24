<script lang="ts">
  import type { PageData } from './$types';
  import Seo from '$components/common/Seo.svelte';
  import PageHeader from '$components/ui/PageHeader.svelte';
  import SectionHead from '$components/ui/SectionHead.svelte';
  import { ANIME_SEASONS, seasonLabel } from '$lib/anime';

  export let data: PageData;

  const ORDER: string[] = ANIME_SEASONS.map((s) => s.value);
  const trail = [
    { name: 'Anime', path: '/anime' },
    { name: 'Musim', path: '/anime/musim' },
  ];

  $: years = [...new Set(data.seasons.map((s) => s.year))].sort((a, b) => b - a);
  $: rows = years.map((year) => ({
    year,
    seasons: data.seasons.filter((s) => s.year === year).sort((a, b) => ORDER.indexOf(a.season) - ORDER.indexOf(b.season)),
  }));
  $: total = data.seasons.reduce((sum, s) => sum + s.total, 0).toLocaleString('id-ID');
  $: span = years.length > 1 ? `${years[years.length - 1]}–${years[0]}` : years.join('');
  $: title = `Jadwal Anime per Musim ${span}`.trim();
  $: description = data.seasons.length
    ? `Daftar anime Winter, Spring, Summer, dan Fall ${span}: ${data.seasons.length} musim dan ${total} judul, diurutkan dari skor MyAnimeList tertinggi.`
    : 'Pilih musim anime untuk melihat daftar lengkap judul yang tayang, diurutkan dari skor MyAnimeList tertinggi.';
</script>

<Seo {title} {description} path="/anime/musim" {trail} />

<div class="page-shell container-xl">
  <PageHeader
    title="Jadwal Anime per Musim"
    description="Pilih musimnya untuk melihat daftar lengkap judul yang tayang, diurutkan dari skor tertinggi."
    {trail}
  >
    <svelte:fragment slot="meta">
      {#if data.seasons.length}<span>{data.seasons.length} musim</span><span>{total} judul</span>{/if}
    </svelte:fragment>
  </PageHeader>

  {#each rows as row (row.year)}
    <section class="season-year" aria-labelledby="musim-{row.year}">
      <SectionHead title={String(row.year)} lead="Tahun" headingId="musim-{row.year}" />
      <ul class="season-index__row">
        {#each row.seasons as s (s.season)}
          <li>
            <a class="season-index__chip" href="/anime/musim/{s.year}/{s.season}">
              <strong>{seasonLabel(s.season)} <span class="visually-hidden">{s.year}</span></strong>
              <span>{s.total} judul</span>
            </a>
          </li>
        {/each}
      </ul>
    </section>
  {:else}
    <div class="empty-state">
      <h2>Data musim belum tersedia</h2>
      <p>Sementara itu, lihat jadwal tayang hari ini di halaman anime.</p>
      <a class="theme-btn theme-btn--primary" href="/anime">Buka halaman anime</a>
    </div>
  {/each}
</div>

<style>
  .season-year { margin-bottom: 1.75rem; }
  .season-year:last-child { margin-bottom: 0; }
  .season-index__row { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 0.75rem; margin: 0; padding: 0; list-style: none; }
  .season-index__chip { display: flex; flex-direction: column; gap: 0.15rem; padding: 0.9rem 1rem; border: 1px solid var(--bs-border-color, #dee2e6); border-radius: 12px; background: var(--bs-body-bg, #fff); color: var(--bs-body-color, #212529); text-decoration: none; transition: border-color 0.15s ease; }
  .season-index__chip:hover { border-color: var(--site-dark, #111111); }
  .season-index__chip strong { font-size: 1rem; font-weight: 800; }
  .season-index__chip > span { color: var(--bs-secondary-color, #6b7280); font-size: 0.8125rem; font-variant-numeric: tabular-nums; }

  @media (max-width: 767.98px) {
    .season-index__row { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.6rem; }
  }
</style>
