// Karplus–Strong plucked string, rendered once per note into an AudioBuffer.
// The loop length N gives f0 = sr / (N + 0.5); playbackRate corrects the rest.

import { getCtx, getOut, resumeCtx } from './engine';
import { midiToFreq } from '../theory/notes';

const cache = new Map();

function renderPluck(ctx, midi, { seconds = 2.4, bright = 0.55 } = {}) {
  const key = `${midi}:${bright}`;
  if (cache.has(key)) return cache.get(key);
  const sr = ctx.sampleRate;
  const f = midiToFreq(midi);
  const N = Math.max(2, Math.floor(sr / f - 0.5));
  const f0 = sr / (N + 0.5);
  const len = Math.floor(sr * seconds);
  const buf = ctx.createBuffer(1, len, sr);
  const out = buf.getChannelData(0);
  const ring = new Float32Array(N);
  // Excitation: noise, low-passed by the "bright" amount (pick vs finger).
  let prev = 0;
  for (let i = 0; i < N; i++) {
    const n = Math.random() * 2 - 1;
    prev = prev + bright * (n - prev);
    ring[i] = prev;
  }
  // Higher notes decay faster, like a real string.
  const decay = Math.min(0.9985, 0.996 + (0.0035 * 110) / f);
  let idx = 0;
  let last = ring[N - 1];
  for (let i = 0; i < len; i++) {
    const cur = ring[idx];
    const next = decay * 0.5 * (cur + last);
    last = cur;
    ring[idx] = next;
    out[i] = cur;
    idx = (idx + 1) % N;
  }
  // Short fade in to remove the click, fade out at the end.
  const fadeIn = Math.floor(sr * 0.002);
  for (let i = 0; i < fadeIn; i++) out[i] *= i / fadeIn;
  const fadeOut = Math.floor(sr * 0.08);
  for (let i = 0; i < fadeOut; i++) out[len - 1 - i] *= i / fadeOut;
  const entry = { buffer: buf, rate: f / f0 };
  cache.set(key, entry);
  return entry;
}

/** Play one plucked note. Returns the source node (so it can be stopped). */
export function pluck(midi, { when = 0, gain = 0.5, dest = null, dur = null, bright } = {}) {
  const ctx = getCtx();
  const { buffer, rate } = renderPluck(ctx, midi, { bright });
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.playbackRate.value = rate;
  const g = ctx.createGain();
  const t = Math.max(when, ctx.currentTime);
  g.gain.setValueAtTime(gain, t);
  if (dur) {
    g.gain.setValueAtTime(gain, t + dur);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.12);
  }
  src.connect(g);
  g.connect(dest || getOut());
  src.start(t);
  src.stop(t + (dur ? dur + 0.15 : buffer.duration));
  return src;
}

/** Strum notes low to high with a small delay between strings. */
export function strum(midis, { when = 0, gap = 0.022, gain = 0.32, dest = null, dur = null, up = false } = {}) {
  const ctx = getCtx();
  const t0 = Math.max(when, ctx.currentTime);
  const list = up ? [...midis].reverse() : midis;
  list.forEach((m, i) => pluck(m, { when: t0 + i * gap, gain, dest, dur }));
}

/** Close-position chord near middle C from pitch classes, with a bass note an octave below. */
export function voiceChord(pcs, { low = 52 } = {}) {
  const [rootPc, ...rest] = pcs;
  let bass = low - 12 + ((rootPc - (low - 12)) % 12 + 12) % 12;
  if (bass < 40) bass += 12;
  let root = bass + 12;
  const notes = [bass, root];
  rest.forEach(pc => {
    let m = root + ((pc - root) % 12 + 12) % 12;
    if (m <= root) m += 12;
    notes.push(m);
  });
  return notes.sort((a, b) => a - b);
}

export async function playChordPcs(pcs, opts = {}) {
  await resumeCtx();
  strum(voiceChord(pcs), opts);
}

/** Play a list of { midi | midis, beats } events at a tempo. Returns total seconds. */
export async function playSequence(events, { bpm = 90, when = 0, dest = null } = {}) {
  const ctx = await resumeCtx();
  const spb = 60 / bpm;
  let t = Math.max(when, ctx.currentTime + 0.05);
  const start = t;
  for (const e of events) {
    if (e.midis) strum(e.midis, { when: t, dest, dur: e.beats * spb * 0.95 });
    else if (e.midi != null) pluck(e.midi, { when: t, dest, dur: e.beats * spb * 0.95, gain: 0.55 });
    t += e.beats * spb;
  }
  return t - start;
}

/** The cadence that sets the key: I–IV–V–I (minor: i–iv–V–i). */
export function cadenceEvents(keyPc, mode = 'major') {
  const third = mode === 'minor' ? 3 : 4;
  const sixth = mode === 'minor' ? 8 : 9;
  const I = [keyPc, keyPc + third, keyPc + 7];
  const IV = [keyPc + 5, keyPc + sixth, keyPc];
  const V = [keyPc + 7, keyPc + 11, keyPc + 2];
  return [I, IV, V, I].map(pcs => ({ midis: voiceChord(pcs.map(p => ((p % 12) + 12) % 12)), beats: 1 }));
}

/** A short noise click outside the pitch analysis band (high-passed at 3 kHz). */
let noiseBuf = null;
export function click(when, { accent = false, gain = 0.6, dest = null } = {}) {
  const ctx = getCtx();
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.03), ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
  }
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 3000;
  const bp = ctx.createBiquadFilter();
  bp.type = 'peaking';
  bp.frequency.value = accent ? 5200 : 4000;
  bp.gain.value = 10;
  const g = ctx.createGain();
  g.gain.value = accent ? gain * 1.6 : gain;
  src.connect(hp); hp.connect(bp); bp.connect(g); g.connect(dest || getOut());
  src.start(when);
}
