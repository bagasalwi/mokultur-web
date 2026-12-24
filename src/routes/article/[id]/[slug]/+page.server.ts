import type { PageServerLoad } from './$types';
import { getArticle, getPopularTags, getAd, listCurhatan, listEvents } from '$lib/api';
import { error, redirect, fail } from '@sveltejs/kit';
import { PUBLIC_API_URL } from '$env/static/public';
import type { Actions } from './$types';
import { loadReader } from '$lib/server/reader';
import type { ReaderArticleState } from '$lib/reader';
import { indexableTagSlugs } from '$lib/server/indexable-tags';

const COOKIE = 'mokultur_token';

/*
 * /api/articles/:id/:slug shares its path with the API's other article routes,
 * so a slug of "comments" (an old Laravel URL Google still crawls by the
 * hundred) came back as a comment list, the page rendered an article with no
 * title, and answered 500. These slugs are looked up under "-", which no route
 * uses: the API 301s it to the article, and the slug check sends the reader to
 * the real URL.
 */
const API_SUBROUTES = new Set(['comments', 'related', 'view', 'story.png', 'like', 'interactions']);

export const load: PageServerLoad = async ({ params, request, setHeaders, url, locals, cookies, fetch }) => {
  const id = Number(params.id);
  if (!Number.isFinite(id) || id <= 0) throw error(404, 'Artikel tidak ditemukan');

  const preview = url.searchParams.get('preview_ads') === 'true';

  // Signed token minted by the dashboard so editors can open an unpublished
  // article. Never cache such a response: it holds draft content.
  const previewToken = url.searchParams.get('preview') ?? undefined;

  if (previewToken) {
    // The API marks the JSON noindex; the rendered page needs saying too, or a
    // shared preview link is indexable even though the article is unpublished.
    setHeaders({ 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex, nofollow' });
  }

  // The browser's If-None-Match is not forwarded: a 304 from the API would make apiFetch throw and the page 500.
  const ifNoneMatch = undefined;

  let res;
  try {
    const [articleRes, tagsRes, articleAd1Res, articleAd2Res, articleAd3Res, curhatanRes, eventsRes, indexableTagsRes] = await Promise.allSettled([
      getArticle(id, API_SUBROUTES.has(params.slug) ? '-' : params.slug, ifNoneMatch, previewToken),
      getPopularTags(15),
      getAd('article_ad_1', preview),
      getAd('article_ad_2', preview),
      getAd('article_ad_3', preview),
      listCurhatan({ perPage: 5 }),
      listEvents('upcoming', 6),
      indexableTagSlugs(),
    ]);

    if (articleRes.status === 'rejected') {
      const e = articleRes.reason;
      if (e.status === 404) throw error(404, 'Artikel tidak ditemukan');
      throw e;
    }

    res = articleRes.value;

    // A route added to the API later would collide the same way; same answer.
    if (typeof (res.data as { id?: unknown } | undefined)?.id !== 'number') {
      res = await getArticle(id, '-', ifNoneMatch, previewToken);
    }

    // Set once the API has answered: before that, it would also be sent with an error page.
    if (!preview && !previewToken) setHeaders({ 'cache-control': 'public, max-age=120, stale-while-revalidate=600' });

    // fetch() follows the API's own 301, so a stale slug shows up as a slug mismatch, not as `redirect`.
    if ((res as any).redirect || (res.data?.slug && res.data.slug !== params.slug)) {
      const suffix = previewToken ? `?preview=${encodeURIComponent(previewToken)}` : '';
      throw redirect(301, `/article/${id}/${res.data?.slug ?? params.slug}${suffix}`);
    }

    const readerState = locals.user && !previewToken
      ? await loadReader<{ data: ReaderArticleState }>(fetch, cookies.get(COOKIE) ?? '', `articles/${id}`).then((r) => r.data).catch(() => null)
      : null;

    // Links to tag pages that are noindex (fewer than three articles) are
    // marked nofollow; see $lib/server/indexable-tags. Unknown means followable.
    const indexableTags = indexableTagsRes.status === 'fulfilled' ? indexableTagsRes.value : null;
    const article = indexableTags && res.data.tags?.length
      ? { ...res.data, tags: res.data.tags.map((tag) => ({ ...tag, nofollow: !indexableTags.has(tag.slug) })) }
      : res.data;

    return {
      readerState,
      article,
      related: res.related,
      seo: res.seo,
      jsonLd: res.jsonLd,
      popularTags: tagsRes.status === 'fulfilled' ? tagsRes.value.data : [],
      adHero: articleAd1Res.status === 'fulfilled' ? (articleAd1Res.value?.data ?? null) : null,
      adSidebar: articleAd2Res.status === 'fulfilled' ? (articleAd2Res.value?.data ?? null) : null,
      adAfterContent: articleAd3Res.status === 'fulfilled' ? (articleAd3Res.value?.data ?? null) : null,
      promoCurhatan: curhatanRes.status === 'fulfilled' ? curhatanRes.value.data : [],
      upcomingEvents: eventsRes.status === 'fulfilled' ? eventsRes.value.data : [],
      isPreview: Boolean(previewToken),
    };
  } catch (e: any) {
    if (e.status === 301 || e.status === 302) throw e;
    if (e.status === 404) throw error(404, 'Artikel tidak ditemukan');
    throw error(503, 'Artikel ini belum bisa dimuat. Coba lagi sebentar lagi.');
  }
};

export const actions: Actions = {
  comment: async ({ request, cookies, fetch, locals, params }) => {
    if (!locals.user) return fail(401, { error: 'Masuk dulu untuk berkomentar.' });

    const fd = await request.formData();
    const body = String(fd.get('body') ?? '').trim();
    if (!body) return fail(400, { error: 'Komentar tidak boleh kosong.' });

    const token = cookies.get(COOKIE) ?? '';
    const res = await fetch(`${PUBLIC_API_URL}/api/articles/${params.id}/comments`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        cookie: `${COOKIE}=${token}`,
      },
      body: JSON.stringify({ body }),
    });

    if (res.status === 429) return fail(429, { error: 'Terlalu banyak komentar. Coba lagi nanti.' });
    if (!res.ok) return fail(res.status, { error: 'Gagal mengirim komentar.' });
    return await res.json();
  },
};
