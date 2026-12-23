// Finger exercises: scale shapes, scale patterns, legato, picking.
// An exercise is a list of notes: { s (string index, 0 = low E), f (fret), midi, tech, label }.
// tech: 'pick' | 'h' (hammer-on) | 'p' (pull-off) | 'su' (slide up) | 'sd' (slide down) | 'd' (down pick) | 'u' (up pick)

import { SCALES, degreeLabel } from '../theory/scales';
import { mod12 } from '../theory/notes';

export const TECH = {
  pick: { mark: '', name: 'Pick', kid: 'Pick the string.' },
  h: { mark: 'h', name: 'Hammer-on', kid: 'Don’t pick! Tap a finger down hard, like a little hammer.' },
  p: { mark: 'p', name: 'Pull-off', kid: 'Don’t pick! Flick your finger off the string. The lower note rings.' },
  su: { mark: '/', name: 'Slide up', kid: 'Don’t pick! Keep pressing and slide up to the next fret.' },
  sd: { mark: '\\', name: 'Slide down', kid: 'Don’t pick! Keep pressing and slide back down.' },
  d: { mark: '⊓', name: 'Down', kid: 'Pick down, toward the floor.' },
  u: { mark: 'V', name: 'Up', kid: 'Pick up, toward the ceiling.' },
};

const note = (tuning, s, f, tech = 'pick', label = null) => ({ s, f, midi: tuning[s] + f, tech, label });

// ---------- scale shapes ----------

/** The degree labels of a scale, by semitone. */
function labelsFor(scaleId) {
  const sc = SCALES[scaleId];
  const degs = sc.degrees || sc.semis.map((_, i) => i + 1);
  const out = {};
  sc.semis.forEach((semi, i) => { out[semi] = degreeLabel(scaleId === 'blues' && semi === 6 ? 5 : degs[i], semi); });
  return out;
}

/** How many shapes a scale has (one starting on each scale note). */
export const shapeCount = scaleId => (scaleId === 'blues' ? 5 : SCALES[scaleId].semis.length);

/**
 * One shape of a scale, low to high. `position` 0 starts on the root on the low string,
 * 1 on the next scale note, and so on. 7-note scales use 3 notes per string; 5-note ones use 2.
 * The blues scale is the minor pentatonic shape plus its blue note.
 */
export function scaleShape(tonicPc, scaleId, tuning, { position = 0, maxFret = 17 } = {}) {
  const blues = scaleId === 'blues';
  const semis = blues ? SCALES.minorPentatonic.semis : SCALES[scaleId].semis;
  const n = semis.length;
  const per = n >= 7 ? 3 : 2;
  const labels = labelsFor(scaleId);
  const ladder = [];
  for (let m = tuning[0]; m <= tuning[0] + 48; m++) if (semis.includes(mod12(m - tonicPc))) ladder.push(m);
  const want = semis[((position % n) + n) % n];
  let start = ladder.findIndex(m => mod12(m - tonicPc) === want);

  const build = i0 => {
    const out = [];
    let i = i0;
    for (let s = 0; s < 6; s++) {
      for (let k = 0; k < per; k++, i++) {
        const m = ladder[i];
        out.push({ s, f: m - tuning[s], midi: m, tech: 'pick', label: labels[mod12(m - tonicPc)] });
      }
    }
    return out;
  };
  let shape = build(start);
  if (Math.min(...shape.map(x => x.f)) < 0) shape = build(start += n);
  if (Math.max(...shape.map(x => x.f)) > maxFret && start - n >= 0) {
    const lower = build(start - n);
    if (Math.min(...lower.map(x => x.f)) >= 0) shape = lower;
  }

  if (blues) {
    // Add the ♭5 wherever it falls between two shape notes, on the lower note's string.
    const out = [];
    shape.forEach((x, i) => {
      out.push(x);
      const nx = shape[i + 1];
      if (!nx) return;
      for (let m = x.midi + 1; m < nx.midi; m++) {
        if (mod12(m - tonicPc) === 6) out.push({ s: x.s, f: m - tuning[x.s], midi: m, tech: 'pick', label: labels[6] });
      }
    });
    shape = out;
  }
  return shape;
}

// ---------- patterns ----------

export const PATTERNS = {
  straight: { name: 'Up and down', kid: 'Every note, up the stairs and back down.' },
  threes: { name: 'Groups of 3', kid: '1 2 3, 2 3 4, 3 4 5… like climbing stairs two steps forward, one back.' },
  fours: { name: 'Groups of 4', kid: '1 2 3 4, 2 3 4 5… longer steps.' },
  thirds: { name: 'Skip a note', kid: '1 3, 2 4, 3 5… jump over one note each time.' },
};

function groups(list, size) {
  const out = [];
  for (let i = 0; i + size <= list.length; i++) out.push(...list.slice(i, i + size));
  return out;
}

/** Play a shape in a pattern, up then down. */
export function applyPattern(shape, pattern = 'straight') {
  const up = shape, down = [...shape].reverse();
  if (pattern === 'straight') return [...up, ...down.slice(1)];
  if (pattern === 'threes') return [...groups(up, 3), ...groups(down, 3)];
  if (pattern === 'fours') return [...groups(up, 4), ...groups(down, 4)];
  if (pattern === 'thirds') {
    const skip = l => { const out = []; for (let i = 0; i + 2 < l.length; i++) out.push(l[i], l[i + 2]); return out; };
    return [...skip(up), ...skip(down)];
  }
  return up;
}

/** How to play each note: 'pick' every note, 'legato' (pick only when you change string), or 'alternate' (down-up). */
export function applyTechnique(notes, how = 'pick') {
  return notes.map((x, i) => {
    const prev = notes[i - 1];
    let tech = 'pick';
    if (how === 'alternate') tech = i % 2 === 0 ? 'd' : 'u';
    else if (how === 'legato' && prev && prev.s === x.s && prev.f !== x.f) tech = x.f > prev.f ? 'h' : 'p';
    return { ...x, tech };
  });
}

// ---------- technique exercises ----------

const finger = (f, pos) => (f === 0 ? '0' : String(Math.max(1, Math.min(4, f - pos + 1))));
const UP = [0, 1, 2, 3, 4, 5];
const DOWN = [5, 4, 3, 2, 1, 0];

/**
 * Exercises: build({ pos, tuning }) gives the notes. pos = the fret your first finger sits on.
 * repeats: true when a note is played twice in a row (the mic can't follow those at your own pace).
 */
export const EXERCISES = {
  // Legato
  openHammer: {
    part: 'legato', level: 1, name: 'Hammer from open', kid: 'Pick an open string. Hammer a finger onto fret 2.', fixedPos: true, sub: 2,
    build: ({ tuning }) => UP.flatMap(s => [note(tuning, s, 0, 'pick', '0'), note(tuning, s, 2, 'h', '2')]),
  },
  openPull: {
    part: 'legato', level: 1, name: 'Pull to open', kid: 'Pick fret 2. Flick your finger off. The open string rings.', fixedPos: true, sub: 2,
    build: ({ tuning }) => DOWN.flatMap(s => [note(tuning, s, 2, 'pick', '2'), note(tuning, s, 0, 'p', '0')]),
  },
  hammerPull: {
    part: 'legato', level: 2, name: 'Hammer and pull back', kid: 'Pick, hammer up two frets, pull back down. One pick, three notes!', sub: 3,
    build: ({ pos, tuning }) => UP.flatMap(s => [note(tuning, s, pos, 'pick', '1'), note(tuning, s, pos + 2, 'h', '3'), note(tuning, s, pos, 'p', '1')]),
  },
  slides: {
    part: 'legato', level: 2, name: 'Slide up and back', kid: 'Pick, slide up two frets, slide back. Keep pressing the whole time.', sub: 3,
    build: ({ pos, tuning }) => [3, 2, 1].flatMap(s => [note(tuning, s, pos, 'pick', '3'), note(tuning, s, pos + 2, 'su', '3'), note(tuning, s, pos, 'sd', '3')]),
  },
  threeUp: {
    part: 'legato', level: 3, name: 'Three-note stairs', kid: 'Fingers 1, 3, 4. Pick once, hammer twice on each string going up. Pick once, pull twice coming down.', sub: 3,
    build: ({ pos, tuning }) => [
      ...UP.flatMap(s => [note(tuning, s, pos, 'pick', '1'), note(tuning, s, pos + 2, 'h', '3'), note(tuning, s, pos + 3, 'h', '4')]),
      // At the top, pull straight down (the top note was just played).
      note(tuning, 5, pos + 2, 'p', '3'), note(tuning, 5, pos, 'p', '1'),
      ...DOWN.slice(1).flatMap(s => [note(tuning, s, pos + 3, 'pick', '4'), note(tuning, s, pos + 2, 'p', '3'), note(tuning, s, pos, 'p', '1')]),
    ],
  },
  pentLegato: {
    part: 'legato', level: 3, name: 'Pentatonic legato', kid: 'The rock scale shape. Pick only the first note on each string.', sub: 2,
    build: ({ pos, tuning }) => applyTechnique(applyPattern(scaleShape(mod12(tuning[0] + pos), 'minorPentatonic', tuning)), 'legato'),
  },
  scaleLegato: {
    part: 'legato', level: 4, name: 'Scale legato', kid: 'Three notes on every string. Pick only the first one. Smooth and even!', sub: 3,
    build: ({ pos, tuning }) => applyTechnique(applyPattern(scaleShape(mod12(tuning[0] + pos), 'major', tuning)), 'legato'),
  },

  // Picking
  allDown: {
    part: 'picking', level: 1, name: 'All down', kid: 'Pick each open string 4 times. Every pick goes down.', fixedPos: true, sub: 1, repeats: true,
    build: ({ tuning }) => DOWN.flatMap(s => Array.from({ length: 4 }, () => note(tuning, s, 0, 'd', '0'))),
  },
  downUp: {
    part: 'picking', level: 1, name: 'Down, up', kid: 'Pick each open string 8 times: down, up, down, up.', fixedPos: true, sub: 2, repeats: true,
    build: ({ tuning }) => DOWN.flatMap(s => Array.from({ length: 8 }, (_, i) => note(tuning, s, 0, i % 2 ? 'u' : 'd', '0'))),
  },
  spider: {
    part: 'picking', level: 2, name: 'Finger spider', kid: 'One finger for each fret: 1 2 3 4 on every string, up and back down. Pick down-up.', sub: 2,
    build: ({ pos, tuning }) => {
      const up = UP.flatMap(s => [0, 1, 2, 3].map(k => note(tuning, s, pos + k, 'pick', String(k + 1))));
      const down = DOWN.flatMap(s => [3, 2, 1, 0].map(k => note(tuning, s, pos + k, 'pick', String(k + 1)))).slice(1);
      return applyTechnique([...up, ...down], 'alternate');
    },
  },
  spiderMix: {
    part: 'picking', level: 3, name: 'Mixed-up spider', kid: 'Fingers 1 3 2 4 on every string. Harder for your brain!', sub: 2,
    build: ({ pos, tuning }) => {
      const order = [0, 2, 1, 3];
      const list = [...UP.flatMap(s => order.map(k => note(tuning, s, pos + k, 'pick', String(k + 1)))),
        ...DOWN.flatMap(s => [3, 1, 2, 0].map(k => note(tuning, s, pos + k, 'pick', String(k + 1)))).slice(1)];
      return applyTechnique(list, 'alternate');
    },
  },
  crossing: {
    part: 'picking', level: 3, name: 'String crossing', kid: 'The rock scale shape, picking down-up the whole way.', sub: 2,
    build: ({ pos, tuning }) => applyTechnique(applyPattern(scaleShape(mod12(tuning[0] + pos), 'minorPentatonic', tuning)), 'alternate'),
  },
  skipping: {
    part: 'picking', level: 4, name: 'String skipping', kid: 'Jump over a string each time. Your pick has to fly!', sub: 2,
    build: ({ pos, tuning }) => {
      const box = scaleShape(mod12(tuning[0] + pos), 'minorPentatonic', tuning);
      const on = s => box.filter(x => x.s === s);
      const up = [0, 1, 2, 3].flatMap(s => [...on(s), ...on(s + 2)]);
      return applyTechnique([...up, ...[...up].reverse().slice(1)], 'alternate');
    },
  },
};

export const EXERCISE_IDS = Object.keys(EXERCISES);

/** Build an exercise's notes, with finger numbers where the exercise didn't set labels. */
export function buildExercise(id, { pos = 5, tuning }) {
  const ex = EXERCISES[id];
  const p = ex.fixedPos ? 0 : pos;
  return ex.build({ pos: p, tuning }).map(x => ({ ...x, label: x.label ?? finger(x.f, p) }));
}

/** The fret window to show for some notes. */
export function fretWindow(notes, min = 5) {
  const fs = notes.map(x => x.f);
  const lo = Math.min(...fs), hi = Math.max(...fs);
  const from = lo <= 1 ? 0 : lo - 1;
  return { from, frets: Math.max(hi + 1, from + min) };
}

// ---------- trills ----------

export const TRILLS = [
  { id: '12', fingers: '1 and 2', gap: 1 },
  { id: '13', fingers: '1 and 3', gap: 2 },
  { id: '14', fingers: '1 and 4', gap: 3 },
  { id: '23', fingers: '2 and 3', gap: 1, offset: 1 },
  { id: '34', fingers: '3 and 4', gap: 1, offset: 2 },
];

/**
 * Count trill notes from a stream of pitch frames. Frames: [{ t (ms), midi|null }].
 * A note counts when the pitch flips between the two targets. Returns { notes, evenness 0–1 }.
 */
export function countTrill(frames, lowMidi, highMidi, { minMs = 25 } = {}) {
  let cur = null, since = 0;
  const flips = [];
  for (const fr of frames) {
    const which = fr.midi === lowMidi ? 'L' : fr.midi === highMidi ? 'H' : null;
    if (!which) continue;
    if (which !== cur) {
      if (cur === null || fr.t - since >= minMs) { flips.push(fr.t); cur = which; }
      since = fr.t;
    }
  }
  const gaps = flips.slice(1).map((t, i) => t - flips[i]);
  let evenness = null;
  if (gaps.length >= 4) {
    const mean = gaps.reduce((a, b) => a + b, 0) / gaps.length;
    const sd = Math.sqrt(gaps.reduce((a, b) => a + (b - mean) ** 2, 0) / gaps.length);
    evenness = Math.max(0, Math.min(1, 1 - sd / mean));
  }
  return { notes: flips.length, evenness };
}

/** Vibrato from cents over time: { rate (waves a second), width (cents, peak to peak) }. */
export function vibratoStats(points) {
  if (points.length < 10) return null;
  const mean = points.reduce((a, p) => a + p.c, 0) / points.length;
  const ups = [];
  for (let i = 1; i < points.length; i++) if (points[i - 1].c < mean && points[i].c >= mean) ups.push(points[i].t);
  const span = (points[points.length - 1].t - points[0].t) / 1000;
  if (ups.length < 2 || span <= 0) return { rate: 0, width: 0 };
  const rate = (ups.length - 1) / ((ups[ups.length - 1] - ups[0]) / 1000);
  const sorted = points.map(p => p.c).sort((a, b) => a - b);
  const q = k => sorted[Math.floor((sorted.length - 1) * k)];
  return { rate: Math.round(rate * 10) / 10, width: Math.round(q(0.9) - q(0.1)) };
}
