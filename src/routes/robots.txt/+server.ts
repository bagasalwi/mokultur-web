import type { RequestHandler } from './$types';
import { PUBLIC_SITE_URL } from '$env/static/public';
import { SITE_NOINDEX } from '$lib/server/site';

export const GET: RequestHandler = async () => {
  if (SITE_NOINDEX) {
    // Not crawled at all, and no sitemap to point at.
    return new Response('User-agent: *\nDisallow: /\n', {
      headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600' },
    });
  }
  const body = [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    // Login URLs carry a ?redirect= for every article, so crawlers were pulling
    // hundreds of them. They are noindex already, but that only stops indexing
    // — this stops the crawl.
    'Disallow: /auth/',
    // Signed-in only, and every URL under it is per-user. Nothing here belongs
    // in an index.
    'Disallow: /dashboard',
    'Disallow: /artikel-tersimpan',
    'Disallow: /untuk-kamu',
    // Same-origin endpoints the pages call after they load (like counts, the
    // reader's saved state, chat). None of it is content, but Googlebot's
    // renderer fetched /api/articles/N/interactions for every article it
    // rendered, close to a quarter of all its requests here, out of a crawl
    // allowance that never reached the newest articles. The pages treat a
    // failed call as "no likes yet".
    'Disallow: /api/',
    // Cloudflare rewrites email addresses into /cdn-cgi/l/email-protection
    // links, which crawlers follow into a 404.
    'Disallow: /cdn-cgi/',
    // Confirm/unsubscribe links carry a personal token.
    'Disallow: /newsletter/',
    '',
    `Sitemap: ${PUBLIC_SITE_URL}/sitemap.xml`,
    // Declared separately: Google reads the news sitemap on its own cadence and
    // only takes the last two days from it.
    `Sitemap: ${PUBLIC_SITE_URL}/news-sitemap.xml`,
  ].join('\n');

  return new Response(body, {
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      // An hour, not a day: robots.txt is edited rarely but when it is, a
      // 24-hour cached copy means crawlers keep reading the old one all day.
      'cache-control': 'public, max-age=3600',
    },
  });
};
