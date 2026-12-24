import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { getTalent } from '$lib/api';
import { requireWebFeature } from '$lib/server/site';

export const load: PageServerLoad = async ({ params, setHeaders }) => {
  requireWebFeature('talent');

  const res = await getTalent(params.slug).catch((e) =>
    e?.status === 404
      ? error(404, 'Talent tidak ditemukan')
      : error(503, 'Profil talent belum bisa dimuat. Coba lagi sebentar lagi.'),
  );

  setHeaders({ 'cache-control': 'public, max-age=300, stale-while-revalidate=900' });

  return { talent: res.data };
};
