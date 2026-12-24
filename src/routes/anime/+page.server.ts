import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { getAiringToday, getCurrentSeasonTop, getLatestEpisodes, getTopAnime, listAnimeGenres, listAnimeYears, listArticles } from '$lib/api';
import { ANIME_SEASONS } from '$lib/anime';

const TOP_LIMIT = 5;
/** The hero carousel shows more than the ranked grids: one anime per slide. */
const SEASON_TOP_LIMIT = 8;

/** A year from the query string; null when it is missing or no year at all. */
function yearParam(value: string | null): number | null {
  const year = Number(value);
  return Number.isInteger(year) && year >= 1917 && year <= 2100 ? year : null;
}

const valueOf = <T>(part: PromiseSettledResult<T>): T | null => (part.status === 'fulfilled' ? part.value : null);

/** A 4xx is an answer ("nothing here"); anything else means the API could not be asked. */
function failed(part: PromiseSettledResult<unknown>): boolean {
  if (part.status === 'fulfilled') return false;
  const status = Number(part.reason?.status);
  return !(status >= 400 && status < 500) || status === 429;
}

export const load: PageServerLoad = async ({ url, setHeaders, parent }) => {
  // Disabled features are gone, not merely hidden: the route 404s.
  const { settings } = await parent();
  if (settings?.anime_enabled === false) throw error(404, 'Anime tidak tersedia.');

  // Filters live in the query string so any result set is a shareable link.
  const genre = url.searchParams.get('genre') ?? '';
  const genreYear = yearParam(url.searchParams.get('genreYear'));
  const askedSeason = url.searchParams.get('season') ?? '';
  const season = ANIME_SEASONS.some((s) => s.value === askedSeason) ? askedSeason : '';
  const seasonYear = yearParam(url.searchParams.get('seasonYear'));

  const [seasonTop, latest, genres, years, airing, articles, genreTop, seasonYearTop] = await Promise.allSettled([
    getCurrentSeasonTop(SEASON_TOP_LIMIT),
    getLatestEpisodes(TOP_LIMIT),
    listAnimeGenres(),
    listAnimeYears(),
    getAiringToday(),
    listArticles({ page: 1, perPage: 8, category: 'anime' }),
    genre && genreYear ? getTopAnime({ year: genreYear, genre, limit: TOP_LIMIT }) : null,
    season && seasonYear ? getTopAnime({ year: seasonYear, season, limit: TOP_LIMIT }) : null,
  ]);

  if ([seasonTop, latest, airing, articles].every(failed)) {
    throw error(503, 'Halaman anime belum bisa dimuat. Coba lagi sebentar lagi.');
  }

  const incomplete = [seasonTop, latest, genres, years, airing, articles].some(failed);
  const finderFailed = failed(genreTop) || failed(seasonYearTop);

  // A page with a part missing, or with a year still being fetched, is not one to keep for the next reader.
  if (!incomplete && !finderFailed && !valueOf(genreTop)?.syncing && !valueOf(seasonYearTop)?.syncing) {
    setHeaders({ 'cache-control': 'public, max-age=300, stale-while-revalidate=900' });
  }

  const results = (part: typeof genreTop, asked: boolean) =>
    !asked || failed(part) ? null : { items: valueOf(part)?.data ?? [], syncing: Boolean(valueOf(part)?.syncing) };
  const top = valueOf(seasonTop);
  const genreList = valueOf(genres)?.data ?? [];
  const knownGenre = genreList.some((g) => g.slug === genre) ? genre : '';

  return {
    incomplete,
    finderFailed,
    currentSeason: top ? { season: top.season, year: top.year } : null,
    seasonTop: top?.data ?? [],
    /** Null when the list could not be fetched, which is not the same as empty. */
    latestEpisodes: failed(latest) ? null : (valueOf(latest)?.data ?? []),
    genres: genreList,
    years: valueOf(years)?.data ?? [],
    genreFilter: { year: genreYear, genre: knownGenre },
    seasonFilter: { year: seasonYear, season },
    genreResults: results(genreTop, Boolean(knownGenre && genreYear)),
    seasonResults: results(seasonYearTop, Boolean(season && seasonYear)),
    airingToday: valueOf(airing)?.data ?? [],
    airingDay: valueOf(airing)?.day ?? null,
    animeArticles: valueOf(articles)?.data ?? [],
  };
};
