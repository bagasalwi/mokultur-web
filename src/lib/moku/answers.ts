import type { MokuExpression } from '$lib/chat/expressions';
import type { MokuPose } from './renderer';

/**
 * Basic questions Moku-san answers herself, without the AI: same words every
 * time, so they can have her recorded voice (static/moku/suara/<voice>.mp3),
 * cost nothing and come back at once. sendChat() checks these first; the
 * question and answer still go into the conversation like any other.
 *
 * `text` is what the chat shows (links allowed); the recording reads the same
 * answer without the links (docs/moku-suara.md).
 */
export type LocalAnswer = {
  id: string;
  /** Questions that get this answer, compared after normalize(). */
  asks: string[];
  text: string;
  expression: MokuExpression;
  pose?: MokuPose;
  voice: string;
};

export const ANSWERS: LocalAnswer[] = [
  {
    id: 'siapa',
    asks: ['kamu siapa', 'siapa kamu', 'kamu siapa sih', 'moku san itu siapa', 'moku itu siapa', 'siapa moku san', 'siapa moku', 'kenalan dong'],
    text: 'Aku Monika Kuriru, asisten pribadi Mokultur. Panggil aja Moku-san. Aku bisa cariin artikel, cek jadwal event, sampai milihin tontonan buat kamu. B-bukan karena aku pengin akrab, ya. Itu memang tugasku.',
    expression: 'tsundere',
    voice: 'jawab-siapa',
  },
  {
    id: 'nonton',
    asks: ['kamu suka nonton apa', 'moku suka nonton apa', 'moku san suka nonton apa', 'kamu sukanya nonton apa'],
    text: 'Hmph, kok jadi nanya soal aku? …Ya sudah. Aku suka anime yang ceritanya rapi dan masuk akal, dari thriller sci-fi sampai slice of life yang pelan tapi nempel di kepala. Film juga, apalagi yang sutradaranya punya gaya kuat. Ini riset, ya, bukan karena aku wibu!',
    expression: 'berbinar',
    pose: 'Curious',
    voice: 'jawab-nonton',
  },
  {
    id: 'media-partner',
    asks: ['cara jadi media partner mokultur', 'gimana cara jadi media partner mokultur', 'cara jadi media partner', 'gimana cara jadi media partner', 'cara menjadi media partner mokultur'],
    text: 'Gampang. Buka halaman [Kolaborasi](/contact?type=event), pilih Liputan Event, lalu kirim lewat WhatsApp atau email. Pesannya sudah tersusun otomatis, tinggal kamu lengkapi. Daftar partner kami ada di [Media Partner](/media-partner).',
    expression: 'bangga',
    pose: 'PointViewer',
    voice: 'jawab-media-partner',
  },
  {
    id: 'kerja-sama',
    asks: ['gimana cara kerja sama dengan mokultur', 'cara kerja sama dengan mokultur', 'gimana cara kerja sama sama mokultur', 'cara kolaborasi dengan mokultur', 'gimana cara kolaborasi dengan mokultur'],
    text: 'Buka halaman [Kolaborasi](/contact), lalu pilih jenisnya: press release, liputan event, paid partnership, atau amplifikasi campaign. Kirim lewat WhatsApp atau email, pesannya sudah tersusun otomatis. Soal harga dan jadwal, tim Mokultur yang jawab langsung, ya.',
    expression: 'senang',
    pose: 'ThumbsUp',
    voice: 'jawab-kerja-sama',
  },
];

/** Lower case, no punctuation, single spaces: "Cara jadi media partner Mokultur?" → "cara jadi media partner mokultur". */
export const normalize = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9\s]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** The fixed answer for `question`, if it is one of the basic ones (asked as is, not inside a longer message). */
export function localAnswer(question: string): LocalAnswer | null {
  const asked = normalize(question);
  return ANSWERS.find((answer) => answer.asks.includes(asked)) ?? null;
}

/** The answer as read aloud and typed out in the dialogue box: links become their label. */
export const plainText = (text: string): string => text.replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');
