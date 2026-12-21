import { noteFrom, noteName, notePc, mod12 } from './notes';
import { spellScale } from './scales';

// Chord tones as [degree number, semitones from root].
export const QUALITIES = {
  maj:  { symbol: '',     name: 'Major',      kid: 'Happy',          tones: [[1, 0], [3, 4], [5, 7]] },
  min:  { symbol: 'm',    name: 'Minor',      kid: 'Sad',            tones: [[1, 0], [3, 3], [5, 7]] },
  7:    { symbol: '7',    name: 'Seven',      kid: 'Bluesy',         tones: [[1, 0], [3, 4], [5, 7], [7, 10]] },
  maj7: { symbol: 'maj7', name: 'Major 7',    kid: 'Dreamy',         tones: [[1, 0], [3, 4], [5, 7], [7, 11]] },
  m7:   { symbol: 'm7',   name: 'Minor 7',    kid: 'Smooth',         tones: [[1, 0], [3, 3], [5, 7], [7, 10]] },
  dim:  { symbol: '°',    name: 'Diminished', kid: 'Spooky',         tones: [[1, 0], [3, 3], [5, 6]] },
  dim7: { symbol: '°7',   name: 'Diminished 7', kid: 'Very spooky',  tones: [[1, 0], [3, 3], [5, 6], [7, 9]] },
  m7b5: { symbol: 'm7♭5', name: 'Half-diminished', kid: 'Moody',     tones: [[1, 0], [3, 3], [5, 6], [7, 10]] },
  sus2: { symbol: 'sus2', name: 'Sus 2',      kid: 'Open, floaty',   tones: [[1, 0], [2, 2], [5, 7]] },
  sus4: { symbol: 'sus4', name: 'Sus 4',      kid: 'Wants to move',  tones: [[1, 0], [4, 5], [5, 7]] },
  add9: { symbol: 'add9', name: 'Add 9',      kid: 'Sparkly',        tones: [[1, 0], [3, 4], [5, 7], [2, 2]] },
  aug:  { symbol: '+',    name: 'Augmented',  kid: 'Strange, rising', tones: [[1, 0], [3, 4], [5, 8]] },
};

export const QUALITY_ORDER = ['maj', 'min', '7', 'maj7', 'm7', 'dim', 'dim7', 'm7b5', 'sus2', 'sus4', 'add9'];

export function chordPcs(rootPc, quality) {
  return QUALITIES[quality].tones.map(([, s]) => mod12(rootPc + s));
}

/** A chord from a spelled root note. */
export function makeChord(root, quality) {
  const q = QUALITIES[quality];
  const rootPc = notePc(root);
  const tones = q.tones.map(([deg, semi]) => noteFrom(root.letter + deg - 1, rootPc + semi));
  return {
    root, rootPc, quality,
    name: noteName(root) + q.symbol,
    rootName: noteName(root),
    symbol: q.symbol,
    pcs: tones.map(notePc),
    toneNames: tones.map(noteName),
  };
}

// ---------- diatonic harmony ----------

const TRIADS = {
  major: ['maj', 'min', 'min', 'maj', 'maj', 'min', 'dim'],
  minor: ['min', 'dim', 'maj', 'min', 'min', 'maj', 'maj'],
};
const SEVENTHS = {
  major: ['maj7', 'm7', 'm7', 'maj7', '7', 'm7', 'm7b5'],
  minor: ['m7', 'm7b5', 'maj7', 'm7', 'm7', 'maj7', '7'],
};

/**
 * Chord sets for the "play by number" drill.
 *  triads:   plain three-note chords.
 *  classic:  triads, but the chord that leads home is a 7 (V7 in major, VII7 in minor).
 *  sevenths: every chord has four notes.
 * strongFive: in minor, use a major V (harmonic minor) instead of a minor v.
 */
export const CHORD_SETS = {
  triads: { name: 'Simple chords', kid: '3 notes each' },
  classic: { name: 'Simple + one 7', kid: 'The 5 (or 7 in minor) gets a 7' },
  sevenths: { name: 'Sevenths', kid: '4 notes each' },
};

export function diatonicQuality(mode, degree, set = 'classic', strongFive = false) {
  const i = degree - 1;
  let q;
  if (set === 'sevenths') q = SEVENTHS[mode][i];
  else {
    q = TRIADS[mode][i];
    if (set === 'classic' && ((mode === 'major' && degree === 5) || (mode === 'minor' && degree === 7))) q = '7';
  }
  if (strongFive && mode === 'minor' && degree === 5) q = set === 'triads' ? 'maj' : '7';
  return q;
}

/** The chord on a scale degree (1–8; 8 is the tonic an octave up). */
export function chordAtDegree(key, degree, set = 'classic', strongFive = false) {
  const d = ((degree - 1) % 7) + 1;
  const scale = spellScale(key.tonic, key.mode === 'minor' ? 'minor' : 'major');
  const root = scale[d - 1].note;
  const quality = diatonicQuality(key.mode, d, set, strongFive);
  return { ...makeChord(root, quality), degree: d, roman: romanFor(d, quality) };
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const LOWER = new Set(['min', 'm7', 'dim', 'dim7', 'm7b5']);
const ROMAN_SUFFIX = { maj: '', min: '', 7: '7', maj7: 'maj7', m7: '7', dim: '°', dim7: '°7', m7b5: 'ø7', sus2: 'sus2', sus4: 'sus4', add9: 'add9', aug: '+' };

export function romanFor(degree, quality, accidental = 0) {
  const r = ROMAN[degree - 1];
  const acc = accidental < 0 ? '♭' : accidental > 0 ? '♯' : '';
  return acc + (LOWER.has(quality) ? r.toLowerCase() : r) + ROMAN_SUFFIX[quality];
}

// ---------- roman numeral parsing ----------

const ROMAN_RE = /^(♭|♯|b|#)?(VII|VI|V|IV|III|II|I|vii|vi|v|iv|iii|ii|i)(maj7|°7|ø7|o7|ø|°|o|7|sus2|sus4|add9|\+)?$/;

/**
 * Parse "♭VII", "V7", "ii°", "iiø7", "IVmaj7" into { degree, accidental, quality }.
 * Degrees are read against the key's own scale (natural minor in minor keys),
 * so "V7" in a minor key is the major V of harmonic minor.
 */
export function parseRoman(token) {
  const m = token.trim().match(ROMAN_RE);
  if (!m) throw new Error(`Bad roman numeral: ${token}`);
  const [, accStr, numeral, suffix = ''] = m;
  const degree = ROMAN.indexOf(numeral.toUpperCase()) + 1;
  const upper = numeral === numeral.toUpperCase();
  const accidental = accStr === '♭' || accStr === 'b' ? -1 : accStr ? 1 : 0;
  let quality;
  switch (suffix) {
    case '7': quality = upper ? '7' : 'm7'; break;
    case 'maj7': quality = 'maj7'; break;
    case '°': case 'o': quality = 'dim'; break;
    case '°7': case 'o7': quality = 'dim7'; break;
    case 'ø': case 'ø7': quality = 'm7b5'; break;
    case 'sus2': quality = 'sus2'; break;
    case 'sus4': quality = 'sus4'; break;
    case 'add9': quality = 'add9'; break;
    case '+': quality = 'aug'; break;
    default: quality = upper ? 'maj' : 'min';
  }
  return { degree, accidental, quality, token };
}

/** Resolve a roman numeral in a key into a spelled chord. */
export function chordFromRoman(key, token) {
  const { degree, accidental, quality } = parseRoman(token);
  const scale = spellScale(key.tonic, key.mode === 'minor' ? 'minor' : 'major');
  const base = scale[degree - 1].note;
  const root = { letter: base.letter, acc: base.acc + accidental };
  return { ...makeChord(root, quality), degree, roman: token };
}

export function progressionChords(key, romans) {
  return romans.map(r => chordFromRoman(key, r));
}
