import { get, writable } from 'svelte/store';
import { browser } from '$app/environment';
import { MOKU_VOICES } from '$lib/generated/moku-voice';
import type { MokuMouth } from './renderer';
import { planMouth } from './lipsync';

/**
 * Moku-san's recorded voice for her fixed lines and basic answers: mp3s in
 * static/moku/suara/, listed at build time in $lib/generated/moku-voice
 * (scripts/build-moku.mjs). The AI's own replies have no voice.
 *
 * Played through Web Audio so her mouth can follow it: the clip is decoded
 * once and given a mouth shape per frame by the same lip-sync as the videos
 * (Studio engine/moku/lipsync.mjs, loudness-only mode). Browsers allow sound
 * only after the visitor has clicked or tapped something, so unlockVoice()
 * runs on the first one; a line before that is shown without sound.
 */

const STORAGE_KEY = 'mokultur_moku_voice';
const FPS = 30;
const SHAPES = { a: 'talk_a', i: 'talk_i', u: 'talk_u', e: 'talk_e', o: 'talk_o', closed: 'closed' };

type Clip = { buffer: AudioBuffer; mouth: MokuMouth[] };

let ctx: AudioContext | null = null;
const clips = new Map<string, Promise<Clip | null>>();
let playing: { source: AudioBufferSourceNode; raf: number; done: () => void } | null = null;

/** Whether any recording is on the site yet; the sound switch only shows then. */
export const hasVoices = Object.keys(MOKU_VOICES).length > 0;
export const hasVoice = (id: string | undefined): id is string => Boolean(id && MOKU_VOICES[id]);

function initial(): boolean {
  if (!browser) return true;
  try {
    return localStorage.getItem(STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

/** The visitor's sound switch, remembered across visits. On by default. */
export const voiceOn = writable(initial());
voiceOn.subscribe((on) => {
  if (!browser) return;
  try {
    localStorage.setItem(STORAGE_KEY, on ? 'on' : 'off');
  } catch {
    /* storage blocked */
  }
  if (!on) stopVoice();
});

/** True once the browser lets the page make sound (after the visitor's first click or tap). */
export const voiceReady = writable(false);

/** Call from a click or tap: makes sound possible for the rest of the visit. */
export function unlockVoice() {
  if (!browser || !hasVoices) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'running') voiceReady.set(true);
    else void ctx.resume().then(() => voiceReady.set(ctx?.state === 'running'));
  } catch {
    ctx = null;
  }
}

const canPlay = () => Boolean(ctx && ctx.state === 'running' && get(voiceOn));

function load(id: string): Promise<Clip | null> {
  let clip = clips.get(id);
  if (!clip) {
    clip = (async () => {
      try {
        const res = await fetch(`/moku/suara/${id}.mp3?v=${MOKU_VOICES[id]}`);
        if (!res.ok || !ctx) return null;
        const buffer = await ctx.decodeAudioData(await res.arrayBuffer());
        const total = Math.ceil(buffer.duration * FPS) + 1;
        const { mouth } = planMouth({ pcm: buffer.getChannelData(0), sr: buffer.sampleRate, fps: FPS, total, shapes: SHAPES, hold: 5 });
        return { buffer, mouth } as Clip;
      } catch {
        return null;
      }
    })();
    clips.set(id, clip);
  }
  return clip;
}

/** Fetches and decodes a recording ahead of time, so it starts without a gap. */
export function preloadVoice(id: string | undefined) {
  if (hasVoice(id) && ctx) void load(id);
}

/** Stops the current line, mouth back to the expression's. */
export function stopVoice() {
  if (!playing) return;
  const current = playing;
  playing = null;
  cancelAnimationFrame(current.raf);
  try {
    current.source.stop();
  } catch {
    /* already stopped */
  }
  current.done();
}

/**
 * Plays line `id`, calling `onMouth` with her mouth shape every frame and
 * null at the end. Resolves with the clip's length in seconds once it has
 * started, or null when it will not play (sound off or not yet allowed, no
 * recording, or it failed to load).
 */
export async function playVoice(id: string | undefined, onMouth: (shape: MokuMouth) => void): Promise<number | null> {
  if (!hasVoice(id) || !ctx || !get(voiceOn)) return null;
  // Just unlocked by this same tap: give resume() a moment (never long: without a tap it may never settle).
  if (ctx.state === 'suspended') {
    await Promise.race([ctx.resume().catch(() => {}), new Promise((ok) => setTimeout(ok, 150))]);
    voiceReady.set((ctx.state as AudioContextState) === 'running');
  }
  if (!canPlay()) return null;
  const clip = await load(id);
  if (!clip || !ctx || !canPlay()) return null;
  stopVoice();

  const audio = ctx;
  const source = audio.createBufferSource();
  source.buffer = clip.buffer;
  source.connect(audio.destination);
  const startAt = audio.currentTime + 0.03;
  source.start(startAt);

  const entry = {
    source,
    raf: 0,
    done: () => onMouth(null),
  };
  // Mouth by the audio clock, less the output delay, so it stays on the sound even when frames drop.
  const tick = () => {
    if (playing !== entry) return;
    const latency = (audio as AudioContext & { outputLatency?: number }).outputLatency ?? 0;
    const frame = Math.floor((audio.currentTime - startAt - latency) * FPS);
    onMouth(frame >= 0 ? clip.mouth[frame] ?? null : null);
    entry.raf = requestAnimationFrame(tick);
  };
  source.onended = () => {
    if (playing !== entry) return;
    playing = null;
    cancelAnimationFrame(entry.raf);
    onMouth(null);
  };
  playing = entry;
  entry.raf = requestAnimationFrame(tick);
  return clip.buffer.duration;
}
