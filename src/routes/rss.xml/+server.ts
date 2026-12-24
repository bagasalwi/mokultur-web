import type { RequestHandler } from './$types';
import { INTERNAL_API_URL, SITE_NOINDEX } from '$lib/server/site';

/** Served from this origin so the feed URL matches the site's own domain. */
export const GET: RequestHandler = async () => {
  // No feed for a site kept out of search: aggregators would publish it anyway.
  if (SITE_NOINDEX) return new Response('Not found', { status: 404 });
  try {
    const res = await fetch(`${INTERNAL_API_URL}/rss.xml`, { signal: AbortSignal.timeout(10000) });
    const xml = await res.text();
    if (!res.ok || !/<rss\b/.test(xml)) throw new Error('Feed unavailable');
    return new Response(xml, {
      headers: {
        'content-type': 'application/rss+xml; charset=utf-8',
        'cache-control': 'public, max-age=300, stale-while-revalidate=600',
      },
    });
  } catch {
    // An error body sent as a cached 200 would read as an empty or broken feed.
    return new Response('Feed sementara tidak tersedia.', {
      status: 503,
      headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', 'retry-after': '60' },
    });
  }
};
