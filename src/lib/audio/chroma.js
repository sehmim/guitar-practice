// Chord detection v2: windowed chroma, scored against every chord template.
// A chord passes only when it is the clear winner, not merely "loud enough".

import { chordPcs } from '../theory/chords';
import { mod12 } from '../theory/notes';

export const DETECT_QUALITIES = ['maj', 'min', '7', 'maj7', 'm7', 'dim', 'sus2', 'sus4'];

/** 12-bin chroma from analyser dB data, using spectral peaks only. */
export function computeChroma(freqDb, sampleRate, fftSize, { minFreq = 75, maxFreq = 1800 } = {}) {
  const chroma = new Float32Array(12);
  const binHz = sampleRate / fftSize;
  const lo = Math.max(2, Math.floor(minFreq / binHz));
  const hi = Math.min(freqDb.length - 2, Math.ceil(maxFreq / binHz));
  let maxDb = -Infinity;
  for (let i = lo; i <= hi; i++) if (freqDb[i] > maxDb) maxDb = freqDb[i];
  const floor = Math.max(maxDb - 45, -90);
  for (let i = lo; i <= hi; i++) {
    const db = freqDb[i];
    if (db < floor || db < freqDb[i - 1] || db < freqDb[i + 1]) continue;
    // Refine the peak position with a parabola through the three bins.
    const a = freqDb[i - 1], b = db, c = freqDb[i + 1];
    const denom = a - 2 * b + c;
    const shift = denom !== 0 ? (0.5 * (a - c)) / denom : 0;
    const freq = (i + shift) * binHz;
    const midi = 69 + 12 * Math.log2(freq / 440);
    const nearest = Math.round(midi);
    const off = Math.abs(midi - nearest); // 0…0.5 semitones
    const weight = Math.sqrt(Math.pow(10, db / 20)) * (1 - off);
    chroma[mod12(nearest)] += weight;
  }
  return normalise(chroma);
}

export function normalise(v) {
  let s = 0;
  for (let i = 0; i < v.length; i++) s += v[i] * v[i];
  const n = Math.sqrt(s);
  if (n > 0) for (let i = 0; i < v.length; i++) v[i] /= n;
  return v;
}

/** Averages the last few frames (about 300 ms) so one noisy frame cannot pass or fail a chord. */
export class ChromaWindow {
  constructor(size = 6) { this.size = size; this.frames = []; }
  push(chroma) {
    this.frames.push(chroma);
    if (this.frames.length > this.size) this.frames.shift();
  }
  clear() { this.frames = []; }
  get full() { return this.frames.length >= this.size; }
  mean() {
    const out = new Float32Array(12);
    for (const f of this.frames) for (let i = 0; i < 12; i++) out[i] += f[i];
    return normalise(out);
  }
}

const templateCache = new Map();
function template(rootPc, quality) {
  const k = `${rootPc}:${quality}`;
  if (!templateCache.has(k)) {
    const t = new Float32Array(12);
    chordPcs(rootPc, quality).forEach(pc => { t[pc] = 1; });
    t[rootPc] = 1.15; // the root is usually loudest on guitar
    templateCache.set(k, normalise(t));
  }
  return templateCache.get(k);
}

function cosine(a, b) {
  let s = 0;
  for (let i = 0; i < 12; i++) s += a[i] * b[i];
  return s;
}

/** Every candidate chord, best first. */
export function rankChords(chroma, qualities = DETECT_QUALITIES) {
  const out = [];
  for (let r = 0; r < 12; r++) for (const q of qualities) out.push({ rootPc: r, quality: q, score: cosine(chroma, template(r, q)) });
  return out.sort((a, b) => b.score - a.score);
}

function related(a, b) {
  const pa = chordPcs(a.rootPc, a.quality), pb = chordPcs(b.rootPc, b.quality);
  const aInB = pa.every(p => pb.includes(p));
  const bInA = pb.every(p => pa.includes(p));
  return aInB || bInA;
}

/**
 * Judge a chord against the expected one.
 * ok: the expected chord wins (or ties a chord that contains it / it contains).
 * rootOk: the strongest chord has the right root (so "right root, wrong type" can be shown).
 */
export function judgeChord(chroma, expected, { minScore = 0.72, margin = 0.025, qualities = DETECT_QUALITIES } = {}) {
  const qs = qualities.includes(expected.quality) ? qualities : [...qualities, expected.quality];
  const ranked = rankChords(chroma, qs);
  const top = ranked[0];
  const exp = ranked.find(c => c.rootPc === expected.rootPc && c.quality === expected.quality);
  const rivals = ranked.filter(c => c !== exp && !related(c, exp));
  const bestRival = rivals[0];
  const closeToTop = exp === top || (related(top, exp) && top.score - exp.score <= 0.05);
  const ok = exp.score >= minScore && closeToTop && (!bestRival || exp.score - bestRival.score >= margin);
  return { ok, rootOk: top.rootPc === expected.rootPc, top, score: exp.score, rival: bestRival };
}

/** Synthetic chroma for tests and the demo: chord tones plus their first harmonics. */
export function fakeChroma(pcs, { noise = 0 } = {}) {
  const c = new Float32Array(12);
  pcs.forEach((pc, i) => {
    c[pc] += i === 0 ? 1.2 : 1;
    c[mod12(pc + 7)] += 0.3; // 3rd harmonic
    c[mod12(pc + 4)] += 0.12; // 5th harmonic
  });
  for (let i = 0; i < 12; i++) c[i] += noise * Math.random();
  return normalise(c);
}
