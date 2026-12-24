import type { PageServerLoad } from './$types';
import { getRatecard } from '$lib/api';
import { error } from '@sveltejs/kit';
import { requireWebFeature } from '$lib/server/site';

export const load: PageServerLoad = async ({ setHeaders }) => {
  requireWebFeature('ratecard');
  let ratecard;
  try {
    ({ data: ratecard } = await getRatecard());
  } catch (err) {
    if ((err as { status?: number }).status === 404) throw error(404, 'Ratecard tidak ditemukan');
    throw error(503, 'Ratecard sedang tidak dapat dimuat');
  }
  /*
   * Not cached anywhere: a price saved in the dashboard has to show on the
   * next load. A public max-age let nginx's micro-cache and Cloudflare's edge
   * each keep the old prices for minutes, one after the other. The API's own
   * cache is flushed on save, and this page gets little traffic.
   */
  setHeaders({
    'cache-control': 'private, no-cache',
    // Kept out of search results; the header also covers crawlers that ignore the meta tag.
    'x-robots-tag': 'noindex, nofollow',
  });
  return { ratecard };
};
