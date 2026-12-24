<script lang="ts">
  import type { PageData } from './$types';
  import { afterNavigate, invalidateAll, replaceState } from '$app/navigation';
  import Seo from '$components/common/Seo.svelte';
  import ArticleCard from '$components/common/ArticleCard.svelte';
  import PageHeader from '$components/ui/PageHeader.svelte';
  import SectionHead from '$components/ui/SectionHead.svelte';
  import Carousel from '$components/ui/Carousel.svelte';
  import AiringTodaySection from '$components/anime/AiringTodaySection.svelte';
  import AnimeCard from '$components/anime/AnimeCard.svelte';
  import AnimeShare from '$components/anime/AnimeShare.svelte';
  import AnimeSlide from '$components/anime/AnimeSlide.svelte';
  import TastePromoCard from '$components/anime/TastePromoCard.svelte';
  import { ANIME_SEASONS, animeSlug, formatAirDate, seasonLabel } from '$lib/anime';
  import { getTopAnime, type AnimeCard as AnimeCardType, type AnimeEpisodeCard } from '$lib/api';
  import { absoluteUrl } from '$lib/seo';

  export let data: PageData;

  type Mode = 'genre' | 'season';

  /** A list on screen with the filter that produced it; by then the form may say something else. */
  interface Results {
    items: AnimeCardType[];
    syncing: boolean;
    year: number;
    value: string;
  }

  const MODES: Mode[] = ['genre', 'season'];
  const TOP_LIMIT = 5;
  const LOAD_ERROR = 'Data belum bisa dimuat. Periksa koneksi internetmu, lalu tekan Tampilkan lagi.';
  const title = 'Anime Musim Ini: Jadwal Tayang dan Skor Tertinggi';
  const trail = [{ name: 'Anime', path: '/anime' }];

  $: siteName = data.settings?.site_name ?? 'Mokultur';
  $: hasQuiz = data.settings?.quiz_enabled !== false;
  $: seasonName = data.currentSeason ? `${seasonLabel(data.currentSeason.season)} ${data.currentSeason.year}` : 'Musim Ini';
  $: description = `Anime terbaik musim ini, jadwal tayang hari ini dalam WIB, episode terbaru berskor tinggi, dan berita anime pilihan redaksi ${siteName}.`;
  $: jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: title,
    description,
    url: absoluteUrl('/anime'),
    mainEntity: {
      '@type': 'ItemList',
      name: `Anime terbaik ${seasonName}`,
      itemListElement: data.seasonTop.map((a, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        url: absoluteUrl(`/anime/${a.malId}/${animeSlug(a.title)}`),
        name: a.title,
      })),
    },
  };

  let mode: Mode = 'genre';
  let year: number | '' = '';
  let genre = '';
  let season = '';
  let results: Partial<Record<Mode, Results>> = {};
  let loading = false;
  let error = '';
  let announcement = '';

  function labelOf(kind: Mode, shown: { year: number; value: string }): string {
    const name = kind === 'genre' ? data.genres.find((g) => g.slug === shown.value)?.name : seasonLabel(shown.value);
    return `${name ?? shown.value} ${shown.year}`;
  }

  /** The query that reproduces a list; the server reads the same names. */
  function filterQuery(kind: Mode, shown: { year: number; value: string }): string {
    return `${kind}Year=${shown.year}&${kind}=${encodeURIComponent(shown.value)}`;
  }

  $: blocks = MODES.flatMap((kind) => {
    const shown = results[kind];
    return shown ? [{ kind, label: labelOf(kind, shown), ...shown }] : [];
  });

  /** The form and the lists as the address describes them, so a shared link opens on its own result. */
  function seed() {
    const { genreFilter, seasonFilter, genreResults, seasonResults } = data;
    const asked = seasonFilter.season ? seasonFilter.year : genreFilter.year;
    mode = seasonFilter.season ? 'season' : 'genre';
    year = asked && data.years.includes(asked) ? asked : '';
    genre = genreFilter.genre;
    season = seasonFilter.season;
    results = {
      genre: genreResults && genreFilter.year ? { ...genreResults, year: genreFilter.year, value: genreFilter.genre } : undefined,
      season: seasonResults && seasonFilter.year ? { ...seasonResults, year: seasonFilter.year, value: seasonFilter.season } : undefined,
    };
    error = data.finderFailed ? LOAD_ERROR : '';
  }

  seed();
  // Genre chips link back to this page, which then keeps its state and only receives new data.
  afterNavigate(seed);

  let retrying = false;

  async function retry() {
    retrying = true;
    try {
      await invalidateAll();
    } finally {
      retrying = false;
    }
    seed();
  }

  // The address follows the lists on screen, so copying it shares them.
  function syncUrl() {
    const query = MODES.flatMap((kind) => {
      const shown = results[kind];
      return shown ? [filterQuery(kind, shown)] : [];
    });
    replaceState(`?${query.join('&')}`, {});
  }

  async function submit() {
    const kind = mode;
    const value = kind === 'genre' ? genre : season;
    if (loading || !year || !value) return;

    const asked = year;
    loading = true;
    error = '';
    announcement = '';
    try {
      const res = await getTopAnime(
        kind === 'genre' ? { year: asked, genre: value, limit: TOP_LIMIT } : { year: asked, season: value, limit: TOP_LIMIT }
      );
      results = { ...results, [kind]: { items: res.data, syncing: Boolean(res.syncing), year: asked, value } };
      announcement = `${res.data.length} anime untuk ${labelOf(kind, { year: asked, value })}`;
      syncUrl();
    } catch {
      error = LOAD_ERROR;
    } finally {
      loading = false;
    }
  }

  function episodeMeta(item: AnimeEpisodeCard): string {
    const date = formatAirDate(item.latestEpisode.airedAt);
    return `Ep ${item.latestEpisode.number}${date ? ` · ${date}` : ''}`;
  }
</script>

<Seo {title} {description} path="/anime" {trail} jsonLd={[jsonLd]} />

<div class="page-shell container-xl">
  <PageHeader title="Anime" lead="Jelajah" {description} {trail}>
    <svelte:fragment slot="tools">
      {#if hasQuiz}
        <a class="theme-btn theme-btn--primary theme-btn--sm" href="/anime/selera"><i class="bi bi-stars" aria-hidden="true"></i> Cari selera anime kamu</a>
      {/if}
      <a class="theme-btn theme-btn--surface theme-btn--sm" href="/anime/musim"><i class="bi bi-calendar3" aria-hidden="true"></i> Jadwal per musim</a>
    </svelte:fragment>
  </PageHeader>

  {#if data.incomplete}
    <div class="empty-state anime-block" role="alert">
      <h2>Sebagian halaman ini belum bisa dimuat</h2>
      <p>Data anime sedang tidak bisa diambil. Coba lagi sebentar lagi.</p>
      <button type="button" class="theme-btn theme-btn--primary" aria-busy={retrying} on:click={retry}>{retrying ? 'Memuat…' : 'Coba lagi'}</button>
    </div>
  {/if}

  {#if data.seasonTop.length}
    <section class="anime-block" aria-labelledby="anime-top">
      <SectionHead title="Yang Terbaik {seasonName}" sub="Skor MyAnimeList tertinggi di musim yang sedang berjalan." headingId="anime-top" mark={seasonName}>
        <AnimeShare slot="action" list="season" url={absoluteUrl('/anime')} title={`Top 5 anime ${seasonName} di ${siteName}`} />
      </SectionHead>

      <!-- The quiz sits beside the season carousel: someone weighing what to watch is exactly who it is for. -->
      <div class="anime-pair" class:anime-pair--solo={!hasQuiz}>
        <Carousel items={data.seasonTop} label="Anime dengan skor tertinggi" let:item let:index>
          <AnimeSlide anime={item} eager={index === 0} />
        </Carousel>
        {#if hasQuiz}<TastePromoCard />{/if}
      </div>
    </section>
  {/if}

  <AiringTodaySection anime={data.airingToday} day={data.airingDay} perCard={9} columns={3} limit={18} />

  <!-- The newsroom's own coverage: the reason this page is not just a MyAnimeList mirror. -->
  {#if data.animeArticles.length}
    <section class="anime-block" aria-labelledby="anime-news">
      <SectionHead title="Berita Anime" sub={`Liputan dan ulasan anime dari redaksi ${siteName}.`} headingId="anime-news">
        <a slot="action" class="theme-btn theme-btn--see-all theme-btn--sm" href="/category/anime">Lihat Semua <i class="bi bi-arrow-right" aria-hidden="true"></i></a>
      </SectionHead>
      <div class="anime-articles">
        {#each data.animeArticles as article (article.id)}
          <ArticleCard
            id={article.id}
            slug={article.slug}
            title={article.title}
            image={article.image}
            publishDate={article.publishDate}
            categoryName={article.category?.name ?? null}
          />
        {/each}
      </div>
    </section>
  {/if}

  {#if data.latestEpisodes}
    <section class="anime-block" aria-labelledby="anime-episodes">
      <SectionHead title="Episode Terbaru Berskor Tinggi" sub="Episode yang baru tayang dari anime dengan skor MyAnimeList tertinggi." headingId="anime-episodes" mark="Berskor Tinggi">
        <svelte:fragment slot="action">
          {#if data.latestEpisodes.length}
            <AnimeShare list="episodes" url={absoluteUrl('/anime')} title={`Episode terbaru berskor tinggi di ${siteName}`} />
          {/if}
        </svelte:fragment>
      </SectionHead>
      {#if data.latestEpisodes.length}
        <div class="anime-grid">
          {#each data.latestEpisodes as item, i (i)}
            <AnimeCard anime={item} rank={i + 1} meta={episodeMeta(item)} />
          {/each}
        </div>
      {:else}
        <div class="empty-state"><p>Belum ada episode terbaru yang tercatat.</p></div>
      {/if}
    </section>
  {/if}

  {#if data.years.length && data.genres.length}
    <section id="telusuri" class="anime-block anime-finder" aria-labelledby="anime-finder">
      <SectionHead
        title="Telusuri Top {TOP_LIMIT}"
        mark="Top {TOP_LIMIT}"
        sub="Pilih tahun, lalu saring per genre atau per musim. Hasilnya bisa langsung dibagikan lewat tautan."
        headingId="anime-finder"
      />
      <div class="finder">
        <ul class="chip-row" aria-label="Cara menyaring">
          <li><button type="button" class:is-active={mode === 'genre'} aria-pressed={mode === 'genre'} on:click={() => (mode = 'genre')}>Tahun &amp; genre</button></li>
          <li><button type="button" class:is-active={mode === 'season'} aria-pressed={mode === 'season'} on:click={() => (mode = 'season')}>Tahun &amp; musim</button></li>
        </ul>

        <form class="finder__form" action="/anime" method="GET" on:submit|preventDefault={submit}>
          <div class="finder__field">
            <label for="finder-year">Tahun</label>
            <select class="form-select" id="finder-year" name="{mode}Year" bind:value={year} required>
              <option value="">Pilih tahun</option>
              {#each data.years as option (option)}<option value={option}>{option}</option>{/each}
            </select>
          </div>
          {#if mode === 'genre'}
            <div class="finder__field">
              <label for="finder-genre">Genre</label>
              <select class="form-select" id="finder-genre" name="genre" bind:value={genre} required>
                <option value="">Pilih genre</option>
                {#each data.genres as option (option.slug)}<option value={option.slug}>{option.name}</option>{/each}
              </select>
            </div>
          {:else}
            <div class="finder__field">
              <label for="finder-season">Musim</label>
              <select class="form-select" id="finder-season" name="season" bind:value={season} required>
                <option value="">Pilih musim</option>
                {#each ANIME_SEASONS as option (option.value)}<option value={option.value}>{option.label}</option>{/each}
              </select>
            </div>
          {/if}
          <!-- Not `disabled`: that would drop the keyboard focus while the list loads. -->
          <button type="submit" class="theme-btn theme-btn--primary" class:is-loading={loading} aria-disabled={loading}>{loading ? 'Memuat…' : 'Tampilkan'}</button>
        </form>

        {#if error}<p class="finder__error" role="alert"><i class="bi bi-exclamation-circle" aria-hidden="true"></i> {error}</p>{/if}
      </div>

      <p class="visually-hidden" role="status">{announcement}</p>

      {#each blocks as block (block.kind)}
        <div class="results">
          <div class="results__head">
            <h3>Top {TOP_LIMIT} {block.label}</h3>
            {#if block.items.length}
              <AnimeShare
                list={block.kind === 'genre' ? 'genre' : 'season-year'}
                year={block.year}
                genre={block.kind === 'genre' ? block.value : null}
                season={block.kind === 'season' ? block.value : null}
                url={absoluteUrl(`/anime?${filterQuery(block.kind, block)}#telusuri`)}
                title={`Top ${TOP_LIMIT} anime ${block.label} di ${siteName}`}
              />
            {/if}
          </div>
          {#if block.items.length}
            <div class="anime-grid">
              {#each block.items as item, i (item.malId)}<AnimeCard anime={item} rank={i + 1} />{/each}
            </div>
          {:else if block.syncing}
            <div class="empty-state"><p>Tahun ini belum pernah kami ambil dari MyAnimeList. Datanya sedang diambil, coba lagi sebentar lagi.</p></div>
          {:else}
            <div class="empty-state"><p>Belum ada data untuk kombinasi ini. Coba tahun atau {block.kind === 'genre' ? 'genre' : 'musim'} lain.</p></div>
          {/if}
        </div>
      {/each}
    </section>
  {/if}
</div>

<style>
  .anime-block { margin-bottom: 2.5rem; }
  .anime-block:last-child { margin-bottom: 0; }

  .anime-pair { display: grid; grid-template-columns: minmax(0, 1fr); align-items: start; gap: 1.5rem; }
  .anime-articles { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 1rem; }
  .anime-grid { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 1.25rem; }

  .finder { padding: 0.25rem 1.25rem 1.25rem; border: 1px solid var(--bs-border-color, #dee2e6); border-radius: 18px; background: var(--bs-tertiary-bg, #f8f9fa); }
  .finder__form { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 0.75rem; margin-top: 0.9rem; }
  .finder__field { flex: 1 1 180px; min-width: 0; }
  .finder__field label { display: block; margin-bottom: 0.3rem; font-size: 0.8125rem; font-weight: 600; }
  .finder__field select { min-height: 44px; border-radius: 12px; }
  .finder__field select:focus-visible { outline: 3px solid var(--site-dark, #111111); outline-offset: 2px; box-shadow: none; }
  .finder__form button { min-height: 44px; }
  .finder__error { margin: 0.75rem 0 0; font-size: 0.875rem; font-weight: 600; }
  .finder__error i { color: var(--bs-form-invalid-color, #b42318); }

  .results { margin-top: 1.75rem; }
  .results__head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem; margin-bottom: 0.9rem; }
  .results__head h3 { margin: 0; font-size: 1rem; font-weight: 800; }

  @media (min-width: 768px) {
    .anime-pair { grid-template-columns: minmax(0, 3fr) minmax(0, 2fr); gap: 2rem; }
    .anime-pair--solo { grid-template-columns: minmax(0, 1fr); }
  }

  @media (max-width: 991.98px) {
    .anime-articles { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .anime-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  }

  @media (max-width: 767.98px) {
    .anime-articles { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.75rem; }
  }

  @media (max-width: 575.98px) {
    .anime-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.9rem; }
    .finder__field { flex-basis: 100%; }
    .finder__form button { width: 100%; }
  }
</style>
