import type { AnimeDetail } from '$lib/api';
import { airingDayLabel } from '$lib/anime';

/** MyAnimeList's type and status codes in the words the site uses. */
const TYPES: Record<string, string> = {
  tv: 'TV',
  tv_special: 'TV spesial',
  movie: 'Film',
  ova: 'OVA',
  ona: 'ONA',
  special: 'Spesial',
  music: 'Video musik',
  cm: 'Iklan',
  pv: 'PV',
};

const STATUSES: Record<string, string> = {
  currently_airing: 'Sedang tayang',
  finished_airing: 'Sudah tamat',
  not_yet_aired: 'Belum tayang',
};

const WEEK = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'];

/** The official API writes "not_yet_aired", Jikan "Not yet aired"; the cache holds both. */
const code = (value: string) => value.trim().toLowerCase().replace(/[\s-]+/g, '_');

export function typeLabel(type: string | null | undefined): string | null {
  if (!type || code(type) === 'unknown') return null;
  return TYPES[code(type)] ?? type.replace(/_/g, ' ').toUpperCase();
}

/** Null for a status without a word of its own, so a raw code never reaches the page. */
export function statusLabel(status: string | null | undefined): string | null {
  return status ? (STATUSES[code(status)] ?? null) : null;
}

export function isMovie(type: string | null | undefined): boolean {
  return !!type && code(type) === 'movie';
}

/** The weekly slot in WIB. Japan is two hours ahead, so what airs there before 02:00 is on the evening before here. */
export function airingSlot({ broadcast, broadcastTimeWib }: Pick<AnimeDetail, 'broadcast' | 'broadcastTimeWib'>): string | null {
  const day = WEEK.indexOf(broadcast?.day ?? '');
  if (day < 0) return null;
  const late = Number(broadcast?.time?.split(':')[0]) < 2;
  const label = airingDayLabel(WEEK[late ? (day + 6) % 7 : day]);
  return broadcastTimeWib ? `${label}, ${broadcastTimeWib} WIB` : label;
}
