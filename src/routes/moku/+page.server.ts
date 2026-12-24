import type { PageServerLoad } from './$types';
import { requireWebFeature } from '$lib/server/site';

/** Only on a site that offers it (WEB_FEATURES). */
export const load: PageServerLoad = ({ setHeaders }) => {
  requireWebFeature('moku');
  setHeaders({ 'cache-control': 'public, max-age=300, stale-while-revalidate=900' });
};
