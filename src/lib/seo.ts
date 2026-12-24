import { PUBLIC_SITE_URL } from '$env/static/public';

const SITE = PUBLIC_SITE_URL.replace(/\/$/, '');

/**
 * Absolute site URL for canonical / og:url tags.
 *
 * Search engines pick which URL represents a page from the canonical tag, and
 * social scrapers need og:url absolute to resolve previews at all — a bare "/"
 * gives them nothing to work with. A URL that is already absolute (one built by
 * the API, say) passes through untouched.
 */
export function absoluteUrl(path = '/'): string {
  if (/^https?:\/\//.test(path)) return path;
  return `${SITE}${path.startsWith('/') ? path : `/${path}`}`;
}

/**
 * One step of a page's trail. Every trail starts at Beranda, so pages list only
 * what comes after it. The same array feeds the visible breadcrumb and its
 * structured data, which keeps the two saying the same thing.
 */
export interface Crumb {
  name: string;
  path: string;
}

/** BreadcrumbList JSON-LD, stating a page's place in the site hierarchy. */
export function buildBreadcrumb(trail: Crumb[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [{ name: 'Beranda', path: '/' }, ...trail].map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function buildPageTitle(title: string, siteName = 'Mokultur') {
  return title ? `${title} - ${siteName}` : siteName;
}

/**
 * Structured data as a <script> block for {@html}. `<` is written as \u003c so
 * the JSON stays valid inside HTML whatever text it carries.
 */
export function jsonLdScript(data: unknown): string {
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
}

/** schema.org ItemList of articles, in the order the page shows them. */
export function articleItemList(articles: { id: number | string; slug: string; title: string }[]) {
  return {
    '@type': 'ItemList',
    itemListElement: articles.map((a, i) => ({ '@type': 'ListItem', position: i + 1, url: absoluteUrl(`/article/${a.id}/${a.slug}`), name: a.title })),
  };
}
