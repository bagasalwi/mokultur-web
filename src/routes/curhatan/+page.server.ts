import type { PageServerLoad } from './$types';
import { listCurhatan } from '$lib/api';

const FILTERS = ['daily', 'weekly'];

export const load: PageServerLoad = async ({ url, setHeaders }) => {
  // Anything else is the plain list, the same as no filter at all.
  const filter = FILTERS.find((name) => name === url.searchParams.get('filter'));

  const res = await listCurhatan({ filter }).catch(() => null);
  // After the request: a list that could not be loaded must not be cached.
  setHeaders({ 'cache-control': res ? 'public, max-age=30, stale-while-revalidate=120' : 'no-store' });

  return {
    failed: !res,
    curhatan: res?.data ?? [],
    meta: res?.meta ?? { total: 0, hasMore: false, nextCursor: null },
    filter: filter ?? '',
  };
};
