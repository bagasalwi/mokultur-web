import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { listTalents } from '$lib/api';
import { requireWebFeature } from '$lib/server/site';

export const load: PageServerLoad = async ({ setHeaders }) => {
  requireWebFeature('talent');

  const res = await listTalents().catch(() => error(503, 'Daftar talent belum bisa dimuat. Coba lagi sebentar lagi.'));

  setHeaders({ 'cache-control': 'public, max-age=300, stale-while-revalidate=900' });

  return { talents: res.data, featured: res.featured, stats: res.stats };
};
