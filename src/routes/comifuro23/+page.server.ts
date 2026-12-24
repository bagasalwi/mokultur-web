import type { PageServerLoad } from './$types';
import { getTagArticles } from '$lib/api';
import { requireWebFeature } from '$lib/server/site';

/** Only on a site that offers it (WEB_FEATURES). */
export const load: PageServerLoad = async ({ locals, setHeaders }) => {
  requireWebFeature('comifuro23');

  const coverage = await getTagArticles('comifuro23').then((res) => res.data).catch(() => null);
  if (coverage) setHeaders({ 'cache-control': 'public, max-age=3600, stale-while-revalidate=86400' });
  else locals.incomplete = true;

  return { coverage: coverage ?? [] };
};
