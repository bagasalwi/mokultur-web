import type { PageServerLoad } from './$types';
import { type ArticleListItem, listArticles, getPopularTags, getPopularArticles, listWriters, getAd, listCurhatan, listReels, getCurrentSeasonTop, getAiringToday, listEvents } from '$lib/api';
import { fetchTopThreads } from '$lib/threads';
import { LOUNGE_ENABLED } from '$lib/features';
import { loadReader } from '$lib/server/reader';
import type { ReaderFeed } from '$lib/reader';
import { COOKIE_NAME } from '$lib/auth';
import { SITE_THEME } from '$lib/server/site';

export const load: PageServerLoad = async ({ setHeaders, url, fetch, parent, locals, cookies }) => {
  const preview = url.searchParams.get('preview_ads') === 'true';
  // Settings already came down with the layout load, so this costs no request.
  const { settings } = await parent();
  const animeOn = settings?.anime_enabled !== false;
  const eventOn = settings?.event_enabled !== false;
  const [headlinesRes, latestRes, moreRes, tagsRes, popularRes, eventRes, writersRes, techRes, ad0Res, ad1Res, ad2Res, ad3Res, curhatanRes, threadsRes, reelsRes, seasonAnimeRes, airingRes, upcomingEventsRes, readerRes] = await Promise.allSettled([
    listArticles({ page: 1, perPage: 6 }),
    // 22, not 15: the hero takes the first few, and the desktop feed shows 15
    // rows so it runs as long as the sidebar beside it. Seputar Otaku lists
    // 18 after a hero of up to 6, so it asks for two more.
    listArticles({ page: 1, perPage: SITE_THEME === 'seputarotaku' ? 24 : 22 }),
    listArticles({ page: 2, perPage: 28 }),
    getPopularTags(15),
    // One list per tab on the popular card. Each range fails on its own, so
    // a slow "today" never blanks the whole card.
    Promise.all(
      (['today', 'week', 'month'] as const).map((range) =>
        getPopularArticles(5, range).then((r) => r.data).catch(() => [] as ArticleListItem[]),
      ),
    ),
    listArticles({ page: 1, perPage: 14, category: 'event' }),
    listWriters(1, 3),
    listArticles({ page: 1, perPage: 12, category: 'tech' }),
    getAd('ad_0', preview),
    getAd('ad_1', preview),
    getAd('ad_2', preview),
    getAd('ad_3', preview),
    listCurhatan({ perPage: 6 }),
    LOUNGE_ENABLED ? fetchTopThreads(fetch, 4) : Promise.resolve([]),
    listReels(),
    animeOn ? getCurrentSeasonTop(8) : Promise.resolve(null),
    animeOn ? getAiringToday() : Promise.resolve(null),
    eventOn ? listEvents('upcoming', 8) : Promise.resolve(null),
    locals.user ? loadReader<ReaderFeed>(fetch, cookies.get(COOKIE_NAME) ?? '', 'feed') : Promise.resolve(null),
  ]);

  const headlines = headlinesRes.status === 'fulfilled' ? headlinesRes.value.data : [];
  const latest = latestRes.status === 'fulfilled' ? latestRes.value.data : [];
  // After the requests: a home page without stories means the API was down, and must not be cached.
  if (!preview) {
    const cacheControl = locals.user ? 'private, no-store' : headlines.length || latest.length ? 'public, max-age=60, stale-while-revalidate=300' : 'no-store';
    setHeaders({ 'cache-control': cacheControl });
  }
  const seenIds = new Set([...headlines, ...latest].map((a) => a.id));
  const moreArticles = (moreRes.status === 'fulfilled' ? moreRes.value.data : [])
    .filter((a) => !seenIds.has(a.id))
    .slice(0, 24);

  return {
    headlines,
    latest,
    personalFeed: readerRes.status === 'fulfilled' ? readerRes.value : null,
    moreArticles,
    popularTags: tagsRes.status === 'fulfilled' ? tagsRes.value.data : [],
    popular: popularRes.status === 'fulfilled'
      ? { today: popularRes.value[0], week: popularRes.value[1], month: popularRes.value[2] }
      : { today: [] as ArticleListItem[], week: [] as ArticleListItem[], month: [] as ArticleListItem[] },
    eventArticles: eventRes.status === 'fulfilled' ? eventRes.value.data : [],
    writers: writersRes.status === 'fulfilled' ? writersRes.value.data : [],
    techArticles: techRes.status === 'fulfilled' ? techRes.value.data : [],
    adTop: ad0Res.status === 'fulfilled' ? (ad0Res.value?.data ?? null) : null,
    adMid: ad1Res.status === 'fulfilled' ? (ad1Res.value?.data ?? null) : null,
    adSidebar: ad2Res.status === 'fulfilled' ? (ad2Res.value?.data ?? null) : null,
    adBottom: ad3Res.status === 'fulfilled' ? (ad3Res.value?.data ?? null) : null,
    homeCurhatan: curhatanRes.status === 'fulfilled' ? curhatanRes.value.data : [],
    trendingThreads: threadsRes.status === 'fulfilled' ? threadsRes.value : [],
    reels: reelsRes.status === 'fulfilled' ? reelsRes.value.data : [],
    igProfile: reelsRes.status === 'fulfilled' ? reelsRes.value.profile : null,
    seasonAnime: seasonAnimeRes.status === 'fulfilled' ? (seasonAnimeRes.value?.data ?? []) : [],
    animeSeason: seasonAnimeRes.status === 'fulfilled' ? (seasonAnimeRes.value?.season ?? null) : null,
    animeSeasonYear: seasonAnimeRes.status === 'fulfilled' ? (seasonAnimeRes.value?.year ?? null) : null,
    airingToday: airingRes.status === 'fulfilled' ? (airingRes.value?.data ?? []) : [],
    airingDay: airingRes.status === 'fulfilled' ? (airingRes.value?.day ?? null) : null,
    upcomingEvents: upcomingEventsRes.status === 'fulfilled' ? (upcomingEventsRes.value?.data ?? []) : [],
  };
};
