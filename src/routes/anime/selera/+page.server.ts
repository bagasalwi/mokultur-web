import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { getAnimeTaste, type TasteAnswers } from '$lib/api';

const AXES = ['mood', 'pace', 'world', 'heart', 'stakes', 'humor', 'fame', 'length', 'era'] as const;

function readAnswer(value: string | null): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return 0;
  return Math.max(-1, Math.min(1, Math.round(n)));
}

export const load: PageServerLoad = async ({ url, setHeaders, parent }) => {
  // Disabled features are gone, not merely hidden: the route 404s.
  const { settings } = await parent();
  if (settings?.anime_enabled === false || settings?.quiz_enabled === false) throw error(404, 'Kuis tidak tersedia.');

  // A result is a function of its query string and nothing else, so it is safe
  // to cache, and sharing a result link is the point of the feature.
  const CACHED = { 'cache-control': 'public, max-age=600, stale-while-revalidate=3600' };

  const answered = AXES.some((a) => url.searchParams.has(a));

  if (!answered) {
    setHeaders(CACHED);
    return { answered: false, result: null };
  }

  const answers = Object.fromEntries(
    AXES.map((a) => [a, readAnswer(url.searchParams.get(a))])
  ) as TasteAnswers;

  const res = await getAnimeTaste(answers).catch(() => null);

  // Said on the page instead of starting the quiz over, and never cached.
  if (!res) return { answered: true, result: null };

  setHeaders(CACHED);
  return {
    answered: true,
    result: { profile: res.profile, anime: res.data, answers: res.answers },
  };
};
