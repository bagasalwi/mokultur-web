import type { PageServerLoad } from './$types';
import { listWriters, type Writer } from '$lib/api';
import { error } from '@sveltejs/kit';
import { listingPage } from '$lib/pagination';

type WriterSort = 'active' | 'views';

const time = (d: string | null) => (d ? Date.parse(d.includes('T') ? d : `${d.replace(' ', 'T')}Z`) || 0 : 0);

export const load: PageServerLoad = async ({ url, setHeaders }) => {
  const page = listingPage(url);
  const sort: WriterSort = url.searchParams.get('sort') === 'views' ? 'views' : 'active';
  // The whole roster fits on one page; paging only kicks in past 50 writers.
  const res = await listWriters(page, 50).catch(() => null);
  if (!res) {
    // The page says the list could not load; a cached copy would keep saying it.
    setHeaders({ 'cache-control': 'no-store' });
    return { writers: [] as Writer[], meta: { total: 0, page, perPage: 50, totalPages: 0 }, page, sort };
  }
  if (page > 1 && page > res.meta.totalPages) error(404, 'Halaman tidak ditemukan');
  setHeaders({ 'cache-control': 'public, max-age=300, stale-while-revalidate=900' });
  const writers = [...res.data].sort((a, b) =>
    sort === 'views' ? b.totalViews - a.totalViews : time(b.latestPublishDate) - time(a.latestPublishDate),
  );
  return { writers, meta: res.meta, page, sort };
};
