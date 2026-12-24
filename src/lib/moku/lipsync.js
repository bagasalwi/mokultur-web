// @ts-nocheck -- from Mokultur Studio (engine/moku/lipsync.mjs), unchanged: the same lip-sync as the videos.
// Lip-sync for Moku: one mouth shape per video frame, from the voice over and (optionally) word timing.
//
// With word timing (Studio always passes it), the mouth follows the syllables that are actually heard:
//   * a fine loudness curve (10 ms steps, pre-emphasis so syllables stand out) finds the syllable peaks inside each word;
//     the vowels of the word (Indonesian spelling is phonetic: one vowel letter = one syllable) are given to those peaks in order;
//   * the mouth closes only on clear dips between syllables and at m/b/p (lips together at the start of their syllable);
//   * the picture leads the sound slightly (lead, default 40 ms), which is what looks "in sync" on screen;
//   * calm: an open shape lasts at least `hold` frames (default 3) and a closure at least 2; shorter bits are absorbed by
//     their longer neighbour instead of being held, so the calmness does not make the mouth late.
//     (27 Nov 2026: hold 2 + closing on every small dip looked like talking too fast; this is the calmer version.)
// Without timing: the older calm loudness-only mouth (each shape held >= hold frames, default 5).
//
// Returns { mouth: [shape|null per frame], speaking: [bool per frame] }. null = the expression's own mouth (silence).

const VOW = 'aiueo';

function plain(w) {
  return String(w || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]/g, '');
}

// syllables of a word: [{v: vowel, onset: consonants before it}]
export function syllables(word) {
  const out = []; let cons = '';
  for (const c of plain(word)) {
    if (VOW.includes(c)) { out.push({ v: c, onset: cons }); cons = ''; } else cons += c;
  }
  return out;
}

// fine loudness: 25 ms windows every 10 ms, pre-emphasised, lightly smoothed, normalised (1 = loud speech)
export function fineEnvelope(pcm, sr) {
  const hop = Math.round(sr / 100), win = Math.round(sr * 0.025);
  const n = Math.max(0, Math.floor((pcm.length - win) / hop) + 1);
  const e = new Float64Array(n);
  for (let j = 0; j < n; j++) {
    let a = 0; const i0 = j * hop;
    for (let i = i0; i < i0 + win; i++) { const p = pcm[i] - 0.95 * (i > 0 ? pcm[i - 1] : 0); a += p * p; }
    e[j] = Math.sqrt(a / win);
  }
  const K = [1, 2, 3, 2, 1]; const fe = new Float64Array(n);
  for (let j = 0; j < n; j++) { let a = 0, w = 0; for (let k = -2; k <= 2; k++) { const v = e[j + k]; if (v === undefined) continue; a += v * K[k + 2]; w += K[k + 2]; } fe[j] = w ? a / w : 0; }
  const sorted = [...fe].sort((x, y) => x - y);
  const loud = sorted.slice(Math.floor(sorted.length * 0.3));
  const ref = loud[Math.floor(loud.length * 0.95)] || 1;
  const t0 = win / 2 / sr, dt = hop / sr;
  for (let j = 0; j < n; j++) fe[j] /= ref;
  return { fe, t0, dt, at: (t) => { const x = (t - t0) / dt; if (x <= 0) return fe[0] || 0; if (x >= n - 1) return fe[n - 1] || 0; const i = Math.floor(x), f = x - i; return fe[i] * (1 - f) + fe[i + 1] * f; } };
}

// times of the n strongest syllable peaks inside [s, e] (at least 70 ms apart); even spacing if the voice gives fewer
function nuclei(E, s, e, n) {
  if (n <= 0) return [];
  const j0 = Math.max(1, Math.ceil((s - 0.02 - E.t0) / E.dt)), j1 = Math.min(E.fe.length - 1, Math.floor((e + 0.02 - E.t0) / E.dt));
  const pk = [];
  for (let j = j0; j < j1; j++) if (E.fe[j] >= E.fe[j - 1] && E.fe[j] > E.fe[j + 1] && E.fe[j] > 0.12) pk.push(j);
  pk.sort((a, b) => E.fe[b] - E.fe[a]);
  const chosen = [];
  for (const j of pk) { if (chosen.every((c) => Math.abs(c - j) >= 7)) chosen.push(j); if (chosen.length === n) break; }
  if (chosen.length < n) return Array.from({ length: n }, (_, k) => s + (e - s) * (k + 0.5) / n);
  return chosen.map((j) => E.t0 + j * E.dt).sort((a, b) => a - b);
}

// shapes: {a,i,u,e,o -> mouth node name, closed -> name}
export function planMouth({ pcm, sr, fps, total, words = null, shapes, hold, lead = 0.04 }) {
  const V = shapes, CLOSED = shapes.closed;
  const mouth = new Array(total).fill(null);
  if (!pcm) return { mouth, speaking: mouth.map(() => false) };
  const E = fineEnvelope(pcm, sr);

  if (words && words.length) {
    const MIN = Number.isFinite(hold) ? Math.max(1, hold) : 3;   // minimum frames per open shape (3 = calm)
    const regs = [];   // one region per syllable: {a, b, shape, lips, first}
    for (const w of words) {
      const sy = syllables(w.w); if (!sy.length || !(w.e > w.s)) continue;
      const nt = nuclei(E, w.s, w.e, sy.length);
      sy.forEach((x, k) => {
        const a = k === 0 ? w.s : (nt[k - 1] + nt[k]) / 2, b = k === sy.length - 1 ? w.e : (nt[k] + nt[k + 1]) / 2;
        const pk = E.at(nt[k]);   // loudness of the syllable peak: a soft "a" is only half open
        const shape = x.v === 'a' && pk < 0.42 ? V.e : x.v === 'o' && pk < 0.38 ? V.u : V[x.v];
        regs.push({ a, b, shape, lips: /[mbp]$/.test(x.onset), first: k === 0 });
      });
    }
    regs.sort((x, y) => x.a - y.a);
    let ri = 0; const raw = [];
    for (let i = 0; i < total; i++) {
      const t = i / fps + lead, e = E.at(t);
      while (ri < regs.length && regs[ri].b <= t) ri++;
      const r = ri < regs.length && regs[ri].a <= t ? regs[ri] : null;
      let want;
      if (!r) want = e < 0.10 ? null : CLOSED;
      else if (r.lips && t < r.a + 0.05) want = CLOSED;              // m / b / p: lips together at the start of the syllable
      else if (r.first && e < 0.10 && t < r.a + 0.08) want = CLOSED;  // word has not started sounding yet
      else if (e < 0.20) want = CLOSED;                              // clear dip between syllables
      else want = r.shape;
      raw.push(want);
    }
    // segments; a segment shorter than its minimum is absorbed by its longer neighbour (no delay, unlike holding)
    let segs = [];
    for (const x of raw) { const l = segs[segs.length - 1]; if (l && l[0] === x) l[1]++; else segs.push([x, 1]); }
    for (let guard = 0; guard < 100000; guard++) {
      const k = segs.findIndex(([x, n]) => x !== null && n < (x === CLOSED ? 2 : MIN));
      if (k < 0 || segs.length < 2) break;
      const need = segs[k][0] === CLOSED ? 2 : MIN;
      // at the edge of a silence: lengthen into the silence (keeps the first/last syllable and the m/b/p closure)
      const nb = [k - 1, k + 1].find((q) => segs[q] && segs[q][0] === null && segs[q][1] >= need - segs[k][1] + 2);
      if (nb !== undefined) { const d = need - segs[k][1]; segs[nb][1] -= d; segs[k][1] += d; continue; }
      const j = k === 0 ? 1 : k === segs.length - 1 ? k - 1 : (segs[k - 1][1] >= segs[k + 1][1] ? k - 1 : k + 1);
      segs[j][1] += segs[k][1]; segs.splice(k, 1);
      const m = []; for (const sg of segs) { const l = m[m.length - 1]; if (l && l[0] === sg[0]) l[1] += sg[1]; else m.push(sg); } segs = m;
    }
    let i0 = 0; for (const [x, n] of segs) { for (let k = 0; k < n && i0 < total; k++) mouth[i0++] = x; }
    // short pauses inside a sentence: keep the lips closed instead of jumping back to the expression's mouth
    for (let i = 1; i < total; i++) if (mouth[i] === null && mouth[i - 1]) { let j = i; while (j < total && mouth[j] === null) j++; if (j < total && j - i < 8) for (let k = i; k < j; k++) mouth[k] = CLOSED; i = j; }
  } else {
    // loudness only (no timing): calm mouth, per-frame envelope, each shape held >= hold frames
    const HOLD = Number.isFinite(hold) ? hold : 5;
    const env = Array.from({ length: total }, (_, i) => E.at((i + 0.5) / fps));
    const sm = env.map((_, i) => { let a = 0, w = 0; for (let k = -2; k <= 2; k++) { const v = env[i + k]; if (v === undefined) continue; const q = 3 - Math.abs(k); a += v * q; w += q; } return w ? a / w : 0; });
    let cur = null, held = HOLD, openIx = 0;
    for (let i = 0; i < total; i++) {
      const e = sm[i] ?? 0;
      let want = e < 0.13 ? null : e > 0.58 ? V.a : e > 0.30 ? (openIx % 2 ? V.o : V.e) : CLOSED;
      if (want !== cur && held < HOLD) want = cur;
      else if (want !== cur) { held = 0; openIx++; }
      held++; cur = want; mouth[i] = want;
    }
    for (let i = 1; i < total; i++) if (mouth[i] === null && mouth[i - 1]) { let j = i; while (j < total && mouth[j] === null) j++; if (j < total && j - i < 4) for (let k = i; k < j; k++) mouth[k] = CLOSED; i = j; }
  }
  const speaking = mouth.map((m, i) => mouth.slice(Math.max(0, i - 6), i + 6).some(Boolean));
  return { mouth, speaking };
}
