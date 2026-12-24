import type { PageServerLoad } from './$types';
import { getAnimeSeason } from '$lib/api';
import { ANIME_SEASONS } from '$lib/anime';
import { error } from '@sveltejs/kit';

export const load: PageServerLoad = async ({ params, setHeaders, parent }) => {
  // Disabled features are gone, not merely hidden: the route 404s.
  const { settings } = await parent();
  if (settings?.anime_enabled === false) throw error(404, 'Anime tidak tersedia.');

  const year = Number(params.year);
  const season = params.season.toLowerCase();

  if (!Number.isInteger(year) || !ANIME_SEASONS.some((s) => s.value === season)) throw error(404, 'Musim tidak ditemukan');

  const res = await getAnimeSeason(year, season).catch((e: { status?: number }) =>
    e?.status === 404 || e?.status === 422
      ? error(404, 'Musim tidak ditemukan')
      : error(503, 'Daftar anime musim ini belum bisa dimuat. Coba lagi sebentar lagi.'),
  );

  setHeaders({ 'cache-control': 'public, max-age=3600, stale-while-revalidate=86400' });

  return { year: res.year, season: res.season, total: res.total, anime: res.data };
};
