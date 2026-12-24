<script lang="ts">
  import type { PageData } from './$types';
  import AnimeSlide from '$components/anime/AnimeSlide.svelte';
  import { airingSlot, isMovie, statusLabel, typeLabel } from '$components/anime/labels';
  import Seo from '$components/common/Seo.svelte';
  import ShareSheet from '$components/common/ShareSheet.svelte';
  import SideCard from '$components/sidebar/SideCard.svelte';
  import Breadcrumbs from '$components/ui/Breadcrumbs.svelte';
  import SectionHead from '$components/ui/SectionHead.svelte';
  import { animeSlug, formatAirDate, seasonLabel } from '$lib/anime';
  import { clip } from '$lib/format';
  import { absoluteUrl } from '$lib/seo';

  export let data: PageData;

  $: anime = data.anime;
  $: siteName = data.settings?.site_name ?? 'Mokultur';
  $: path = `/anime/${anime.malId}/${animeSlug(anime.title)}`;
  $: trail = [
    { name: 'Anime', path: '/anime' },
    { name: anime.title, path },
  ];

  $: movie = isMovie(anime.mediaType);
  $: type = typeLabel(anime.mediaType);
  $: status = statusLabel(anime.status);
  $: finished = status === statusLabel('finished_airing');
  $: season = [seasonLabel(anime.season), anime.seasonYear].filter(Boolean).join(' ');
  $: studios = anime.studios.join(', ');
  $: episodes = anime.episodes.slice(0, 12);

  $: summary = [
    [movie ? 'Film anime' : `Anime ${type ?? ''}`.trim(), season].filter(Boolean).join(' '),
    !movie && anime.numEpisodes ? `${anime.numEpisodes} episode` : null,
    studios ? `garapan ${studios}` : null,
    anime.score !== null ? `skor MyAnimeList ${anime.score.toFixed(2)}` : null,
  ]
    .filter(Boolean)
    .join(', ');
  $: description = clip(anime.synopsis ? `${summary}. ${anime.synopsis}` : `${anime.title}: ${summary}.`, 158);

  $: facts = [
    { label: 'Tipe', value: type },
    { label: 'Status', value: status },
    { label: 'Musim', value: season },
    { label: 'Episode', value: anime.numEpisodes ? String(anime.numEpisodes) : null },
    { label: 'Jadwal tayang', value: finished ? null : airingSlot(anime) },
    { label: 'Studio', value: studios },
    { label: 'Peringkat MyAnimeList', value: anime.rank ? `#${anime.rank}` : null },
    { label: 'Popularitas', value: anime.popularity ? `#${anime.popularity}` : null },
  ].filter((fact) => fact.value);

  $: jsonLd = {
    '@context': 'https://schema.org',
    '@type': movie ? 'Movie' : 'TVSeries',
    name: anime.title,
    alternateName: anime.titleEn && anime.titleEn !== anime.title ? anime.titleEn : undefined,
    url: absoluteUrl(path),
    image: anime.image ?? undefined,
    description: anime.synopsis ?? undefined,
    numberOfEpisodes: movie ? undefined : anime.numEpisodes || undefined,
    genre: anime.genres.map((g) => g.name),
    productionCompany: anime.studios.map((name) => ({ '@type': 'Organization', name })),
    sameAs: anime.malUrl,
  };
</script>

<Seo
  title={anime.title}
  {description}
  {path}
  {trail}
  type={movie ? 'video.movie' : 'video.tv_show'}
  image={anime.image ? { url: anime.image, alt: `Poster ${anime.title}` } : null}
  card={anime.image ? 'summary' : 'summary_large_image'}
  jsonLd={[jsonLd]}
/>

<div class="page-shell container-xl">
  <Breadcrumbs {trail} />

  <!-- The carousel's slide as the page header, so a slide and its destination read as the same object. -->
  <AnimeSlide {anime} heading="h1" linked={false} eager eyebrow={status}>
    <svelte:fragment slot="actions">
      <a class="theme-btn theme-btn--primary" href={anime.malUrl} target="_blank" rel="noopener"><i class="bi bi-box-arrow-up-right" aria-hidden="true"></i> Buka di MyAnimeList</a>
      <ShareSheet url={absoluteUrl(path)} title={`${anime.title} di ${siteName}`} triggerClass="theme-btn theme-btn--ghost" />
    </svelte:fragment>
  </AnimeSlide>

  <div class="page-grid anime-body">
    <div>
      <section class="anime-part" aria-labelledby="anime-synopsis">
        <SectionHead title="Sinopsis" lead="Baca" headingId="anime-synopsis" />
        {#if anime.synopsis}
          <p class="synopsis" lang="en">{anime.synopsis}</p>
        {:else}
          <p class="synopsis">Sinopsis judul ini belum tersedia.</p>
        {/if}
      </section>

      {#if episodes.length}
        <section class="anime-part" aria-labelledby="anime-episodes">
          <SectionHead title="Episode Terbaru" headingId="anime-episodes" />
          <ul class="episodes">
            {#each episodes as ep, i (i)}
              <li class="episode">
                <span class="episode__no">{ep.number}</span>
                <span class="episode__title">
                  {ep.title ?? `Episode ${ep.number}`}
                  {#if ep.filler}<span class="episode__tag">filler</span>{/if}
                  {#if ep.recap}<span class="episode__tag">rekap</span>{/if}
                </span>
                <span class="episode__date">{formatAirDate(ep.airedAt)}</span>
              </li>
            {/each}
          </ul>
        </section>
      {/if}
    </div>

    {#if facts.length}
      <aside class="page-aside">
        <SideCard title="Informasi" titleLead="Lembar" headingId="anime-facts">
          <dl class="facts">
            {#each facts as fact (fact.label)}
              <div class="facts__row">
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            {/each}
          </dl>
        </SideCard>
      </aside>
    {/if}
  </div>
</div>

<style>
  .anime-body { margin-top: 2rem; }
  .anime-part { margin-bottom: 2rem; }
  .anime-part:last-child { margin-bottom: 0; }

  .synopsis { max-width: 70ch; margin: 0; line-height: 1.75; white-space: pre-line; }

  .episodes { margin: 0; padding: 0; border-top: 1px solid var(--bs-border-color, #dee2e6); list-style: none; }
  .episode { display: flex; align-items: center; gap: 0.75rem; padding: 0.6rem 0; border-bottom: 1px solid var(--bs-border-color, #dee2e6); }
  .episode__no { display: inline-flex; flex: 0 0 auto; align-items: center; justify-content: center; min-width: 2rem; height: 2rem; padding: 0 0.35rem; border-radius: 8px; background: var(--bs-tertiary-bg, #f3f4f6); font-size: 0.8125rem; font-weight: 700; font-variant-numeric: tabular-nums; }
  .episode__title { flex: 1 1 auto; min-width: 0; font-size: 0.9375rem; overflow-wrap: anywhere; }
  .episode__tag { display: inline-block; margin-left: 0.35rem; padding: 0.05rem 0.5rem; border-radius: 999px; background: var(--bs-tertiary-bg, #f3f4f6); color: var(--bs-secondary-color, #4b5563); font-size: 0.75rem; font-weight: 700; }
  .episode__date { flex: 0 0 auto; color: var(--bs-secondary-color, #6b7280); font-size: 0.8125rem; white-space: nowrap; }

  .facts { margin: 0; }
  .facts__row { display: flex; justify-content: space-between; gap: 1rem; padding: 0.5rem 0; border-bottom: 1px solid var(--bs-border-color, #dee2e6); }
  .facts__row:first-child { padding-top: 0; }
  .facts__row:last-child { padding-bottom: 0; border-bottom: 0; }
  .facts__row dt { flex: none; color: var(--bs-secondary-color, #6b7280); font-size: 0.8125rem; font-weight: 600; }
  .facts__row dd { min-width: 0; margin: 0; font-size: 0.875rem; text-align: right; overflow-wrap: anywhere; }
</style>
