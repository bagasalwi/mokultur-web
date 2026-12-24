<script lang="ts">
  import type { PageData } from './$types';
  import Seo from '$components/common/Seo.svelte';
  import PageHeader from '$components/ui/PageHeader.svelte';
  import { typeLabel } from '$components/anime/labels';
  import type { AnimeCard } from '$lib/api';
  import { animeSlug, seasonLabel } from '$lib/anime';
  import { clip, imgFallback } from '$lib/format';
  import { imgSrcset, imgUrl } from '$lib/img';
  import { absoluteUrl } from '$lib/seo';

  export let data: PageData;

  const MONTHS: Record<string, string> = {
    winter: 'Januari–Maret',
    spring: 'April–Juni',
    summer: 'Juli–September',
    fall: 'Oktober–Desember',
  };
  /** The page lists every title; the structured list stops at the best-rated ones. */
  const LISTED = 50;

  const hrefOf = (anime: AnimeCard) => `/anime/${anime.malId}/${animeSlug(anime.title)}`;

  $: label = `${seasonLabel(data.season)} ${data.year}`;
  $: path = `/anime/musim/${data.year}/${data.season}`;
  $: months = MONTHS[data.season];
  $: trail = [
    { name: 'Anime', path: '/anime' },
    { name: 'Musim', path: '/anime/musim' },
    { name: label, path },
  ];
  // The three best-scored titles carry the season, so the description names them.
  $: highlights = data.anime.slice(0, 3).map((a) => a.title).join(', ');
  $: description = clip(
    `Daftar ${data.total} anime musim ${label}${months ? ` (${months})` : ''}, diurutkan dari skor tertinggi.${highlights ? ` Termasuk ${highlights}.` : ''}`,
    158
  );
  $: cover = data.anime.find((a) => a.image);
  $: image = cover?.image ? { url: cover.image, alt: `Poster ${cover.title}` } : null;
  $: jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: `Jadwal Anime ${label}`,
    numberOfItems: data.anime.length,
    itemListElement: data.anime.slice(0, LISTED).map((a, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      url: absoluteUrl(hrefOf(a)),
      name: a.title,
    })),
  };

  function metaOf(anime: AnimeCard): string {
    return [typeLabel(anime.mediaType), anime.numEpisodes ? `${anime.numEpisodes} eps` : null].filter(Boolean).join(' · ');
  }
</script>

<Seo title="Jadwal Anime {label}" {description} {path} {trail} {image} card={image ? 'summary' : 'summary_large_image'} jsonLd={[jsonLd]} />

<div class="page-shell container-xl">
  <PageHeader
    title="Anime {label}"
    mark={label}
    description={`${data.total} judul${months ? ` tayang ${months}` : ''}, diurutkan dari skor tertinggi.`}
    {trail}
  />

  {#if data.anime.length}
    <ul class="season-grid">
      {#each data.anime as anime, i (anime.malId)}
        <li>
          <a class="season-card" href={hrefOf(anime)}>
            <span class="season-card__poster">
              <img
                src={imgUrl(anime.image, 320) ?? '/images/noimage.png'}
                srcset={imgSrcset(anime.image, 200)}
                sizes="(max-width: 767px) 45vw, 200px"
                alt=""
                loading={i < 6 ? 'eager' : 'lazy'}
                decoding="async"
                on:error={imgFallback}
              />
              {#if anime.score}
                <span class="season-card__score"><i class="bi bi-star-fill" aria-hidden="true"></i> <span class="visually-hidden">Skor</span> {anime.score.toFixed(2)}</span>
              {/if}
            </span>
            <h2 class="season-card__title">{anime.title}</h2>
            {#if metaOf(anime)}<p class="season-card__meta">{metaOf(anime)}</p>{/if}
          </a>
        </li>
      {/each}
    </ul>
    <p class="season-footnote">Skor dan data judul bersumber dari MyAnimeList, disegarkan berkala.</p>
  {:else}
    <div class="empty-state">
      <h2>Daftar musim ini belum tersedia</h2>
      <p>Pilih musim lain untuk melihat judul yang sudah tercatat.</p>
      <a class="theme-btn theme-btn--primary" href="/anime/musim">Lihat musim lain</a>
    </div>
  {/if}
</div>

<style>
  .season-grid { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 1.25rem 1rem; margin: 0; padding: 0; list-style: none; }
  .season-card { display: block; color: inherit; text-decoration: none; }
  .season-card__poster { position: relative; display: block; aspect-ratio: 2 / 3; overflow: hidden; border-radius: 12px; background: var(--bs-secondary-bg, #e5e7eb); }
  .season-card__poster img { display: block; width: 100%; height: 100%; object-fit: cover; transition: transform 0.2s ease; }
  .season-card:hover .season-card__poster img { transform: scale(1.04); }
  .season-card__score { position: absolute; bottom: 0.4rem; left: 0.4rem; padding: 0.15rem 0.5rem; border-radius: 999px; background: rgba(0, 0, 0, 0.82); color: #fff; font-size: 0.75rem; font-weight: 800; font-variant-numeric: tabular-nums; }
  .season-card__score i { color: var(--site-primary, #f1ff32); }
  .season-card__title { display: -webkit-box; margin: 0.5rem 0 0.15rem; overflow: hidden; font-size: 0.8125rem; font-weight: 700; line-height: 1.3; -webkit-box-orient: vertical; -webkit-line-clamp: 2; line-clamp: 2; }
  .season-card__meta { margin: 0; color: var(--bs-secondary-color, #6b7280); font-size: 0.75rem; }
  .season-footnote { margin: 2rem 0 0; color: var(--bs-secondary-color, #6b7280); font-size: 0.8125rem; }

  @media (max-width: 1199.98px) { .season-grid { grid-template-columns: repeat(5, minmax(0, 1fr)); } }
  @media (max-width: 991.98px) { .season-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
  @media (max-width: 767.98px) { .season-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem 0.75rem; } }
  @media (max-width: 479.98px) { .season-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
</style>
