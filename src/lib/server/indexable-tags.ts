import { INTERNAL_API_URL } from '$lib/server/site';

/*
 * Which tag pages are worth a crawler's visit.
 *
 * A tag page is indexable, and in the sitemap, once the tag has three
 * published articles; every other tag page is noindex. An article links to all
 * of its tags, and most are used once, so each new article handed Google a few
 * more thin pages to fetch, out of a crawl allowance too small to reach the
 * articles themselves. The article page marks links to those rel="nofollow".
 *
 * The sitemap is the list, so the two can never disagree about a tag.
 */

// Same loopback address src/lib/server/sitemap.ts uses.
const SITEMAP = `${INTERNAL_API_URL}/sitemaps/pages.xml`;
const FRESH_FOR = 10 * 60 * 1000;
const RETRY_AFTER = 60 * 1000;

let slugs: Set<string> | null = null;
let checkedAt = 0;
let refreshing: Promise<void> | null = null;

export function tagSlugsIn(xml: string): Set<string> {
  const found = new Set<string>();
  for (const [, slug] of xml.matchAll(/<loc>[^<]*\/tag\/([^<\/?#]+)<\/loc>/g)) {
    try {
      found.add(decodeURIComponent(slug));
    } catch {
      found.add(slug);
    }
  }
  return found;
}

async function refresh(): Promise<void> {
  try {
    const res = await fetch(SITEMAP, { signal: AbortSignal.timeout(3000) });
    if (!res.ok) throw new Error(`sitemap answered ${res.status}`);
    const found = tagSlugsIn(await res.text());
    // A sitemap with no tags at all means it changed shape, not that every tag
    // went thin. Keep what we had rather than nofollow the whole site's tags.
    if (found.size > 0) slugs = found;
  } catch {
    // Keep the last good list; with none, links stay followable.
  } finally {
    checkedAt = Date.now();
    refreshing = null;
  }
}

/**
 * Slugs of the indexable tags, or null while that is unknown (the caller then
 * leaves every link followable). A stale list is returned at once and renewed
 * in the background; only the very first call waits for the API.
 */
export async function indexableTagSlugs(): Promise<Set<string> | null> {
  if (Date.now() - checkedAt >= (slugs ? FRESH_FOR : RETRY_AFTER)) {
    refreshing ??= refresh();
    if (!slugs) await refreshing;
  }
  return slugs;
}
