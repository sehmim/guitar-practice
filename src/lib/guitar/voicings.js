import { mod12 } from '../theory/notes';
import { chordPcs } from '../theory/chords';
import { STANDARD } from './tuning';

// Frets are listed low string to high string (6 → 1). null = do not play.
// Movable shapes are offsets from the root's fret on the root string.

const MOVABLE = {
  maj: [
    { shape: 'E', root: 0, offsets: [0, 2, 2, 1, 0, 0], barre: true },
    { shape: 'A', root: 1, offsets: [null, 0, 2, 2, 2, 0], barre: true },
    { shape: 'D', root: 2, offsets: [null, null, 0, 2, 3, 2], barre: false },
    { shape: 'C', root: 1, offsets: [null, 0, -1, -3, -2, -3], barre: true },
    { shape: 'G', root: 0, offsets: [0, -1, -3, -3, -3, 0], barre: true },
  ],
  min: [
    { shape: 'E', root: 0, offsets: [0, 2, 2, 0, 0, 0], barre: true },
    { shape: 'A', root: 1, offsets: [null, 0, 2, 2, 1, 0], barre: true },
    { shape: 'D', root: 2, offsets: [null, null, 0, 2, 3, 1], barre: false },
    { shape: 'C', root: 1, offsets: [null, 0, -2, -3, -2, null], barre: false },
    { shape: 'G', root: 0, offsets: [0, -2, -3, -3, null, null], barre: false },
  ],
  7: [
    { shape: 'E', root: 0, offsets: [0, 2, 0, 1, 0, 0], barre: true },
    { shape: 'A', root: 1, offsets: [null, 0, 2, 0, 2, 0], barre: true },
    { shape: 'D', root: 2, offsets: [null, null, 0, 2, 1, 2], barre: false },
    { shape: 'C', root: 1, offsets: [null, 0, -1, 0, -2, null], barre: false },
    { shape: 'G', root: 0, offsets: [0, -1, -3, -3, -3, -2], barre: true },
  ],
  maj7: [
    { shape: 'E', root: 0, offsets: [0, null, 1, 1, 0, null], barre: false },
    { shape: 'A', root: 1, offsets: [null, 0, 2, 1, 2, 0], barre: true },
    { shape: 'D', root: 2, offsets: [null, null, 0, 2, 2, 2], barre: false },
  ],
  m7: [
    { shape: 'E', root: 0, offsets: [0, 2, 0, 0, 0, 0], barre: true },
    { shape: 'A', root: 1, offsets: [null, 0, 2, 0, 1, 0], barre: true },
    { shape: 'D', root: 2, offsets: [null, null, 0, 2, 1, 1], barre: false },
  ],
  dim: [
    { shape: 'E', root: 0, offsets: [0, 1, 2, 0, null, null], barre: false },
    { shape: 'A', root: 1, offsets: [null, 0, 1, 2, 1, null], barre: false },
    { shape: 'D', root: 2, offsets: [null, null, 0, 1, 3, 1], barre: false },
  ],
  dim7: [
    { shape: 'E', root: 0, offsets: [0, null, -1, 0, -1, null], barre: false },
    { shape: 'A', root: 1, offsets: [null, 0, 1, -1, 1, null], barre: false },
    { shape: 'D', root: 2, offsets: [null, null, 0, 1, 0, 1], barre: false },
  ],
  m7b5: [
    { shape: 'E', root: 0, offsets: [0, null, 0, 0, -1, null], barre: false },
    { shape: 'A', root: 1, offsets: [null, 0, 1, 0, 1, null], barre: false },
    { shape: 'D', root: 2, offsets: [null, null, 0, 1, 1, 1], barre: false },
  ],
  sus2: [
    { shape: 'A', root: 1, offsets: [null, 0, 2, 2, 0, 0], barre: true },
    { shape: 'D', root: 2, offsets: [null, null, 0, 2, 3, 0], barre: false },
  ],
  sus4: [
    { shape: 'E', root: 0, offsets: [0, 2, 2, 2, 0, 0], barre: true },
    { shape: 'A', root: 1, offsets: [null, 0, 2, 2, 3, 0], barre: true },
    { shape: 'D', root: 2, offsets: [null, null, 0, 2, 3, 3], barre: false },
  ],
  add9: [
    { shape: 'A', root: 1, offsets: [null, 0, 2, 4, 2, 0], barre: true },
  ],
};

// Open chords, keyed "<root pc>:<quality>".
const OPEN = {
  '0:maj': [null, 3, 2, 0, 1, 0],
  '9:maj': [null, 0, 2, 2, 2, 0],
  '7:maj': [3, 2, 0, 0, 0, 3],
  '4:maj': [0, 2, 2, 1, 0, 0],
  '2:maj': [null, null, 0, 2, 3, 2],
  '5:maj': [null, null, 3, 2, 1, 1],
  '9:min': [null, 0, 2, 2, 1, 0],
  '4:min': [0, 2, 2, 0, 0, 0],
  '2:min': [null, null, 0, 2, 3, 1],
  '9:7': [null, 0, 2, 0, 2, 0],
  '11:7': [null, 2, 1, 2, 0, 2],
  '0:7': [null, 3, 2, 3, 1, 0],
  '2:7': [null, null, 0, 2, 1, 2],
  '4:7': [0, 2, 0, 1, 0, 0],
  '7:7': [3, 2, 0, 0, 0, 1],
  '9:m7': [null, 0, 2, 0, 1, 0],
  '4:m7': [0, 2, 0, 0, 0, 0],
  '2:m7': [null, null, 0, 2, 1, 1],
  '0:maj7': [null, 3, 2, 0, 0, 0],
  '5:maj7': [null, null, 3, 2, 1, 0],
  '9:maj7': [null, 0, 2, 1, 2, 0],
  '2:maj7': [null, null, 0, 2, 2, 2],
  '7:maj7': [3, 2, 0, 0, 0, 2],
  '9:sus2': [null, 0, 2, 2, 0, 0],
  '2:sus2': [null, null, 0, 2, 3, 0],
  '9:sus4': [null, 0, 2, 2, 3, 0],
  '2:sus4': [null, null, 0, 2, 3, 3],
  '4:sus4': [0, 2, 2, 2, 0, 0],
  '0:add9': [null, 3, 2, 0, 3, 0],
};
const OPEN_BARRE = { '5:maj': true };

function describe(frets, rootPc, { shape, barre, open }) {
  const played = frets.map((f, i) => (f === null ? null : { i, f }));
  const fretted = played.filter(p => p && p.f > 0);
  const minF = fretted.length ? Math.min(...fretted.map(p => p.f)) : 0;
  const maxF = fretted.length ? Math.max(...fretted.map(p => p.f)) : 0;
  const baseFret = maxF <= 4 ? 1 : minF;
  let barreSpan = null;
  if (barre && minF > 0) {
    const atMin = fretted.filter(p => p.f === minF).map(p => p.i);
    if (atMin.length >= 2) barreSpan = { fret: minF, from: Math.min(...atMin), to: Math.max(...atMin) };
  }
  const pcs = frets.map((f, i) => (f === null ? null : mod12(STANDARD[i] + f)));
  const bassIdx = pcs.findIndex(p => p !== null);
  return {
    id: `${shape}:${frets.map(f => (f === null ? 'x' : f)).join('-')}`,
    shape, open: !!open, frets, baseFret, barre: barreSpan,
    pcs, rootPc, isRoot: pcs.map(p => p === rootPc), bassIsRoot: pcs[bassIdx] === rootPc,
  };
}

/** Every voicing for a chord: open chords first, then movable shapes low to high on the neck. */
export function getVoicings(rootPc, quality) {
  const out = [];
  const seen = new Set();
  const add = v => { const k = v.frets.join(','); if (!seen.has(k)) { seen.add(k); out.push(v); } };

  const open = OPEN[`${mod12(rootPc)}:${quality}`];
  if (open) add(describe(open, mod12(rootPc), { shape: 'Open', barre: !!OPEN_BARRE[`${mod12(rootPc)}:${quality}`], open: true }));

  const movable = (MOVABLE[quality] || []).map(t => {
    let r = mod12(rootPc - STANDARD[t.root]);
    const offs = t.offsets.filter(o => o !== null);
    if (r + Math.min(...offs) < 0) r += 12;
    const frets = t.offsets.map(o => (o === null ? null : r + o));
    const isOpen = frets.every(f => f === null || f <= 3) && frets.some(f => f === 0);
    return describe(frets, mod12(rootPc), { shape: `${t.shape} shape`, barre: t.barre && r > 0, open: isOpen });
  });
  movable.sort((a, b) => a.baseFret - b.baseFret).forEach(add);
  return out;
}

/** True when the voicing plays only chord tones and every essential tone (root, 3rd/sus, 7th) is there. */
export function voicingMatches(voicing, rootPc, quality) {
  const want = chordPcs(rootPc, quality);
  const played = new Set(voicing.pcs.filter(p => p !== null));
  for (const p of played) if (!want.includes(p)) return false;
  // The 5th may be left out of 4-note chords; every other tone is required.
  const fifth = mod12(rootPc + 7);
  const optional = want.length >= 4 ? [fifth] : [];
  return want.every(p => played.has(p) || optional.includes(p));
}

/** The easiest voicing: an open chord if there is one, otherwise the lowest shape. */
export function easiestVoicing(rootPc, quality) {
  const all = getVoicings(rootPc, quality);
  return all.find(v => v.open) || all[0] || null;
}

// ---------- CAGED ----------

export const CAGED = ['C', 'A', 'G', 'E', 'D'];

/** Where a voicing sits: the middle of its fretted notes (open strings count as fret 0). */
export function voicingCenter(v) {
  const played = v.frets.filter(f => f !== null);
  const fretted = played.filter(f => f > 0);
  if (!fretted.length) return 0;
  return fretted.reduce((a, b) => a + b, 0) / fretted.length - (played.length - fretted.length) * 0.25;
}

/** The lowest and highest fret a voicing uses. */
export function voicingSpan(v) {
  const played = v.frets.filter(f => f !== null);
  return { lo: Math.min(...played), hi: Math.max(...played) };
}

/**
 * The CAGED shapes of a chord, low to high on the neck, each with its letter.
 * A shape can show up twice, 12 frets apart, while it fits under maxFret.
 */
export function cagedWalk(rootPc, quality, { maxFret = 17 } = {}) {
  const out = [];
  for (const t of MOVABLE[quality] || []) {
    let r = mod12(rootPc - STANDARD[t.root]);
    const offs = t.offsets.filter(o => o !== null);
    if (r + Math.min(...offs) < 0) r += 12;
    for (const at of [r, r + 12]) {
      const frets = t.offsets.map(o => (o === null ? null : at + o));
      if (Math.max(...frets.filter(f => f !== null)) > maxFret) continue;
      const isOpen = frets.every(f => f === null || f <= 3) && frets.some(f => f === 0);
      const v = describe(frets, mod12(rootPc), { shape: `${t.shape} shape`, barre: t.barre && at > 0, open: isOpen });
      out.push({ ...v, letter: t.shape, rootString: t.root, rootFret: at });
    }
  }
  return out.sort((a, b) => voicingSpan(a).lo - voicingSpan(b).lo || voicingCenter(a) - voicingCenter(b));
}

/**
 * Pick a voicing for a chord.
 *  zone 'open'  — an open chord if there is one, else the lowest shape.
 *  zone <fret>  — the shape that sits closest to that fret.
 *  zone 'close' — the shape closest to the last chord (smallest move), starting low.
 */
export function pickVoicing(rootPc, quality, { zone = 'open', prev = null } = {}) {
  const all = getVoicings(rootPc, quality);
  if (!all.length) return null;
  if (zone === 'open') return all.find(v => v.open) || all[0];
  const target = zone === 'close' ? (prev ? voicingCenter(prev) : 3) : Number(zone);
  let best = null, bestCost = Infinity;
  for (const v of all) {
    let cost = Math.abs(voicingCenter(v) - target);
    if (zone !== 'close' && v.open && target >= 4) cost += 3;
    if (zone === 'close' && prev && v.frets.filter(f => f !== null).length < 4) cost += 0.5;
    if (cost < bestCost) { best = v; bestCost = cost; }
  }
  return best;
}

/** Voicings for a list of chords ({ rootPc, quality }). */
export function voiceProgression(chords, zone = 'open') {
  let prev = null;
  return chords.map(c => (prev = pickVoicing(c.rootPc, c.quality, { zone, prev })));
}

/** MIDI notes of a voicing, low to high. */
export function voicingMidis(v, tuning = STANDARD) {
  return v.frets.map((f, i) => (f === null ? null : tuning[i] + f)).filter(m => m !== null);
}
