import { noteFrom, noteName, notePc, mod12, parseNote, LETTERS } from './notes';

// Each scale: semitones from the root, and the letter step of each note
// (7-note scales step one letter per note; pentatonics skip letters).
export const SCALES = {
  major:            { name: 'Major', kid: 'Happy and bright', semis: [0, 2, 4, 5, 7, 9, 11] },
  minor:            { name: 'Minor', kid: 'Sad and dark', semis: [0, 2, 3, 5, 7, 8, 10] },
  majorPentatonic:  { name: 'Major pentatonic', kid: '5 happy notes', semis: [0, 2, 4, 7, 9], degrees: [1, 2, 3, 5, 6] },
  minorPentatonic:  { name: 'Minor pentatonic', kid: '5 rock and blues notes', semis: [0, 3, 5, 7, 10], degrees: [1, 3, 4, 5, 7] },
  blues:            { name: 'Blues', kid: 'Minor pentatonic + one spicy note', semis: [0, 3, 5, 6, 7, 10], degrees: [1, 3, 4, 5, 5, 7] },
  dorian:           { name: 'Dorian', kid: 'Minor, but a bit hopeful', semis: [0, 2, 3, 5, 7, 9, 10] },
  phrygian:         { name: 'Phrygian', kid: 'Dark and Spanish', semis: [0, 1, 3, 5, 7, 8, 10] },
  lydian:           { name: 'Lydian', kid: 'Dreamy and floating', semis: [0, 2, 4, 6, 7, 9, 11] },
  mixolydian:       { name: 'Mixolydian', kid: 'Happy, rock and roll', semis: [0, 2, 4, 5, 7, 9, 10] },
  locrian:          { name: 'Locrian', kid: 'Very spooky', semis: [0, 1, 3, 5, 6, 8, 10] },
  harmonicMinor:    { name: 'Harmonic minor', kid: 'Minor with a strong pull home', semis: [0, 2, 3, 5, 7, 8, 11] },
  melodicMinor:     { name: 'Melodic minor', kid: 'Minor going up, smooth', semis: [0, 2, 3, 5, 7, 9, 11] },
};

export const SCALE_ORDER = Object.keys(SCALES);

function scaleDegrees(scale) {
  return scale.degrees || scale.semis.map((_, i) => i + 1);
}

/** Spell every note of a scale from a spelled tonic. Returns [{ note, name, pc, degree, label }]. */
export function spellScale(tonic, scaleId) {
  const scale = SCALES[scaleId];
  const degs = scaleDegrees(scale);
  const tonicPc = notePc(tonic);
  return scale.semis.map((semi, i) => {
    let deg = degs[i];
    // The blues "blue note" is a ♭5, spelled on the 5th letter's neighbour (♯4 reads worse in most keys).
    if (scaleId === 'blues' && semi === 6) deg = 5;
    const note = noteFrom(tonic.letter + deg - 1, tonicPc + semi);
    return { note, name: noteName(note), pc: mod12(tonicPc + semi), degree: deg, label: degreeLabel(deg, semi) };
  });
}

const MAJOR_SEMIS = [0, 2, 4, 5, 7, 9, 11];
/** "♭3", "5", "♯4" — a degree number with its alteration against the major scale. */
export function degreeLabel(deg, semi) {
  const diff = mod12(semi - MAJOR_SEMIS[(deg - 1) % 7] + 6) - 6;
  return (diff < 0 ? '♭'.repeat(-diff) : '♯'.repeat(diff)) + deg;
}

// ---------- keys ----------

// Default tonic spelling per pitch class, with the fewest accidentals.
const MAJOR_TONICS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
const MAJOR_ALT = { 1: 'C♯', 6: 'G♭', 11: 'C♭' };
const MINOR_TONICS = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B'];
const MINOR_ALT = { 3: 'D♯', 8: 'A♭', 10: 'A♯' };

export function hasEnharmonic(pc, mode) {
  return mode === 'minor' ? pc in MINOR_ALT : pc in MAJOR_ALT;
}

/** A key: { tonic (spelled note), pc, mode: 'major' | 'minor', name }. */
export function makeKey(pc, mode = 'major', alt = false) {
  const p = mod12(pc);
  const table = mode === 'minor' ? MINOR_TONICS : MAJOR_TONICS;
  const alts = mode === 'minor' ? MINOR_ALT : MAJOR_ALT;
  const tonicName = alt && alts[p] ? alts[p] : table[p];
  const tonic = parseNote(tonicName);
  return { tonic, pc: p, mode, name: `${noteName(tonic)} ${mode}`, short: noteName(tonic) + (mode === 'minor' ? 'm' : '') };
}

export function keyFromName(name) {
  const m = String(name).trim().match(/^([A-Ga-g](?:#|b|♯|♭)?)\s*(m|min|minor|maj|major)?$/);
  if (!m) return null;
  const tonic = parseNote(m[1]);
  if (!tonic) return null;
  const mode = m[2] && m[2].startsWith('m') && !m[2].startsWith('maj') ? 'minor' : 'major';
  return { tonic, pc: notePc(tonic), mode, name: `${noteName(tonic)} ${mode}`, short: noteName(tonic) + (mode === 'minor' ? 'm' : '') };
}

/** Key signature: count and list of accidentals, e.g. { count: 3, type: '♭', notes: ['B♭','E♭','A♭'] }. */
export function keySignature(key) {
  const scale = spellScale(key.tonic, key.mode === 'minor' ? 'minor' : 'major');
  const sharps = scale.filter(s => s.note.acc > 0);
  const flats = scale.filter(s => s.note.acc < 0);
  const ORDER_SHARP = ['F', 'C', 'G', 'D', 'A', 'E', 'B'];
  const ORDER_FLAT = ['B', 'E', 'A', 'D', 'G', 'C', 'F'];
  if (sharps.length) {
    const notes = [...sharps].sort((a, b) => ORDER_SHARP.indexOf(LETTERS[a.note.letter]) - ORDER_SHARP.indexOf(LETTERS[b.note.letter])).map(s => s.name);
    return { count: sharps.reduce((n, s) => n + s.note.acc, 0), type: '♯', notes };
  }
  if (flats.length) {
    const notes = [...flats].sort((a, b) => ORDER_FLAT.indexOf(LETTERS[a.note.letter]) - ORDER_FLAT.indexOf(LETTERS[b.note.letter])).map(s => s.name);
    return { count: flats.reduce((n, s) => n - s.note.acc, 0), type: '♭', notes };
  }
  return { count: 0, type: '', notes: [] };
}

export function keySignatureText(key) {
  const sig = keySignature(key);
  if (!sig.count) return 'No sharps or flats';
  return `${sig.count}${sig.type} · ${sig.notes.join(' ')}`;
}

export const ALL_KEY_PCS = [0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5]; // circle of fifths order

export function randomKey(mode) {
  const m = mode || (Math.random() < 0.5 ? 'major' : 'minor');
  return makeKey(Math.floor(Math.random() * 12), m);
}
