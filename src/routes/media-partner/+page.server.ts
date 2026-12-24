import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { getMediaPartners } from '$lib/api';

export const load: PageServerLoad = async ({ setHeaders }) => {
  const res = await getMediaPartners().catch(() => error(503, 'Daftar media partner belum bisa dimuat. Coba lagi sebentar lagi.'));

  setHeaders({ 'cache-control': 'public, max-age=3600, stale-while-revalidate=86400' });

  return { featured: res.featured, sections: res.sections, stats: res.stats };
};
