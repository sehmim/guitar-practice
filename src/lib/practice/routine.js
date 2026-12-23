// Daily routine: short blocks from every part of the app, mixed together
// (mixing skills helps them stick better than doing one thing for a long time).

import { accuracy } from './srs';

export const BLOCKS = {
  tune:      { area: 'gear',   color: 'yellow', title: 'Tune up',            what: 'Get every string in tune.',            to: '/gear/tuner',    minutes: 1 },
  notes:     { area: 'neck',   color: 'sky',    title: 'Find the notes',     what: 'Play the note the app asks for.',      to: '/neck/find',     minutes: 3, prefix: 'note:' },
  homeNote:  { area: 'ears',   color: 'pink',   title: 'Hear the numbers',   what: 'Listen. Which number is it?',          to: '/ears/home',     minutes: 3, prefix: 'deg:' },
  numbers:   { area: 'chords', color: 'lilac',  title: 'Play by number',     what: 'See a number. Play its chord.',        to: '/chords/play',   minutes: 3, prefix: 'num:' },
  changes:   { area: 'chords', color: 'lilac',  title: 'Quick changes',      what: 'Switch between two chords for 1 minute.', to: '/chords/switch', minutes: 2 },
  beat:      { area: 'beat',   color: 'orange', title: 'Keep the beat',      what: 'Play with the click. It goes quiet. Keep going!', to: '/beat/click?gap=1', minutes: 3 },
  jumps:     { area: 'ears',   color: 'pink',   title: 'Note jumps',         what: 'Hear two notes. How far apart?',       to: '/ears/jumps',    minutes: 2, prefix: 'int:' },
  triads:    { area: 'neck',   color: 'sky',    title: 'Little chords',      what: 'Play 3-note chords up the neck.',      to: '/neck/triads',   minutes: 3 },
  timing:    { area: 'beat',   color: 'orange', title: 'On time?',           what: 'Play with the click. See how close you are.', to: '/beat/timing', minutes: 2 },
  colors:    { area: 'ears',   color: 'pink',   title: 'Chord colors',       what: 'Happy, sad, or spooky?',               to: '/ears/colors',   minutes: 2, prefix: 'qual:' },
  song:      { area: 'chords', color: 'lilac',  title: 'Song chords',        what: 'Play a famous chord pattern.',         to: '/chords/songs',  minutes: 3 },
  tone:      { area: 'gear',   color: 'yellow', title: 'Make a sound',       what: 'Turn the amp knobs. Find a sound you love.', to: '/gear/tone', minutes: 2 },
  scales:    { area: 'skills', color: 'coral',  title: 'Scale shapes',       what: 'Play a scale shape up and down. Slow and clean.', to: '/skills/scales', minutes: 2 },
  legato:    { area: 'skills', color: 'coral',  title: 'Hammer and pull',    what: 'Many notes, few picks. Smooth like water.', to: '/skills/legato', minutes: 2 },
  jam:       { area: 'chords', color: 'lilac',  title: 'Play with the band', what: 'Drums and bass play. You play the chords.', to: '/chords/jam', minutes: 3 },
};

const PLANS = {
  10: ['tune', 'notes', 'homeNote', 'numbers'],
  20: ['tune', 'notes', 'homeNote', 'numbers', 'changes', 'beat', 'scales', 'jumps'],
  30: ['tune', 'notes', 'homeNote', 'numbers', 'changes', 'scales', 'beat', 'legato', 'triads', 'jumps', 'timing', 'jam'],
};

function areaAccuracy(items, prefix) {
  const list = Object.entries(items).filter(([k, v]) => k.startsWith(prefix) && v.seen);
  if (list.length < 3) return null;
  const seen = list.reduce((a, [, v]) => a + v.seen, 0);
  const right = list.reduce((a, [, v]) => a + v.right, 0);
  return right / seen;
}

/** A plan for today. The weakest area gets one extra minute and a "focus" tag. */
export function buildRoutine(minutes = 10, items = {}) {
  const ids = PLANS[minutes] || PLANS[10];
  const blocks = ids.map(id => ({ id, ...BLOCKS[id] }));
  let weakest = null;
  for (const b of blocks) {
    if (!b.prefix) continue;
    const acc = areaAccuracy(items, b.prefix);
    if (acc !== null && (weakest === null || acc < weakest.acc)) weakest = { id: b.id, acc };
  }
  const total = blocks.reduce((a, b) => a + b.minutes, 0);
  const extra = minutes - total;
  return blocks.map(b => ({
    ...b,
    focus: weakest?.id === b.id,
    minutes: b.minutes + (weakest?.id === b.id ? Math.max(1, extra) : (!weakest && b.id === 'numbers' ? Math.max(0, extra) : 0)),
  }));
}

// ---------- sharing ----------

function b64url(str) {
  return btoa(unescape(encodeURIComponent(str))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function unb64url(s) {
  const pad = s.length % 4 ? '='.repeat(4 - (s.length % 4)) : '';
  return decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/') + pad)));
}

/** A routine as a link fragment, so a teacher can send it with no server. */
export function encodeRoutine({ name = 'My plan', blocks }) {
  return b64url(JSON.stringify({ n: name.slice(0, 60), b: blocks.map(b => [b.id, b.minutes]) }));
}

export function decodeRoutine(code) {
  try {
    const { n, b } = JSON.parse(unb64url(code));
    if (!Array.isArray(b)) return null;
    const blocks = b
      .filter(([id, m]) => BLOCKS[id] && Number.isFinite(m) && m > 0 && m <= 30)
      .slice(0, 20)
      .map(([id, m]) => ({ id, ...BLOCKS[id], minutes: m }));
    if (!blocks.length) return null;
    return { name: typeof n === 'string' ? n.slice(0, 60) : 'Shared plan', blocks };
  } catch {
    return null;
  }
}

export { accuracy };
