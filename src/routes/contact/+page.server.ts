import type { PageServerLoad } from './$types';
import { getBioLinks, listArticles } from '$lib/api';

export const load: PageServerLoad = async ({ setHeaders }) => {
  const [bioLinksRes, articlesRes] = await Promise.allSettled([
    getBioLinks(),
    listArticles({ page: 1, perPage: 3 }),
  ]);

  // An hour is too long to keep a page that lost its contact links.
  setHeaders({
    'cache-control': bioLinksRes.status === 'fulfilled' ? 'public, max-age=3600, stale-while-revalidate=86400' : 'no-store',
  });

  return {
    bioLinks: bioLinksRes.status === 'fulfilled' ? bioLinksRes.value.data : [],
    recentArticles: articlesRes.status === 'fulfilled' ? articlesRes.value.data : [],
  };
};
