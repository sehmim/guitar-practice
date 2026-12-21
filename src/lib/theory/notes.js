// Pitch classes are integers 0–11 (C = 0). Names exist only at render time.
// Spelling uses letter arithmetic so every key gets the right sharps or flats.

export const LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
export const NATURAL_PC = [0, 2, 4, 5, 7, 9, 11];
export const ACC_SYMBOL = { '-2': '𝄫', '-1': '♭', 0: '', 1: '♯', 2: '𝄪' };

export const mod12 = n => ((n % 12) + 12) % 12;

/** A spelled note: { letter: 0–6, acc: -2…2 }. */
export function noteFrom(letter, pc) {
  const l = ((letter % 7) + 7) % 7;
  const acc = mod12(pc - NATURAL_PC[l] + 6) - 6; // -6…5, normally -2…2
  return { letter: l, acc };
}

export function notePc(note) {
  return mod12(NATURAL_PC[note.letter] + note.acc);
}

export function noteName(note) {
  if (Math.abs(note.acc) > 2) return pcName(notePc(note));
  return LETTERS[note.letter] + ACC_SYMBOL[note.acc];
}

/** Accepts C, c#, Db, D♭, Bb, E𝄫, F##, Fx. */
export function parseNote(str) {
  if (!str) return null;
  const m = String(str).trim().match(/^([A-Ga-g])(𝄪|𝄫|##|bb|x|#|b|♯|♭)?$/);
  if (!m) return null;
  const letter = LETTERS.indexOf(m[1].toUpperCase());
  const accMap = { '#': 1, '♯': 1, b: -1, '♭': -1, '##': 2, x: 2, '𝄪': 2, bb: -2, '𝄫': -2 };
  return { letter, acc: m[2] ? accMap[m[2]] : 0 };
}

const SHARP_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const FLAT_NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];

/**
 * Name a pitch class with no key context.
 * pref: 'sharp' | 'flat' | 'both'. 'both' gives "A♯/B♭" for black keys.
 */
export function pcName(pc, pref = 'sharp') {
  const p = mod12(pc);
  if (pref === 'flat') return FLAT_NAMES[p];
  if (pref === 'both') return SHARP_NAMES[p] === FLAT_NAMES[p] ? SHARP_NAMES[p] : `${SHARP_NAMES[p]}/${FLAT_NAMES[p]}`;
  return SHARP_NAMES[p];
}

export const isBlackKey = pc => SHARP_NAMES[mod12(pc)].length > 1;

/** Interval names, by semitones, for ear training and the neck. */
export const INTERVALS = [
  { semis: 0, short: '1', name: 'Same note', kid: 'The same note' },
  { semis: 1, short: '♭2', name: 'Minor 2nd', kid: 'Tiny step (1 fret)' },
  { semis: 2, short: '2', name: 'Major 2nd', kid: 'Step (2 frets)' },
  { semis: 3, short: '♭3', name: 'Minor 3rd', kid: 'Sad jump (3 frets)' },
  { semis: 4, short: '3', name: 'Major 3rd', kid: 'Happy jump (4 frets)' },
  { semis: 5, short: '4', name: 'Perfect 4th', kid: 'Here comes the bride (5 frets)' },
  { semis: 6, short: '♭5', name: 'Tritone', kid: 'Spooky (6 frets)' },
  { semis: 7, short: '5', name: 'Perfect 5th', kid: 'Power chord (7 frets)' },
  { semis: 8, short: '♭6', name: 'Minor 6th', kid: '8 frets' },
  { semis: 9, short: '6', name: 'Major 6th', kid: '9 frets' },
  { semis: 10, short: '♭7', name: 'Minor 7th', kid: '10 frets' },
  { semis: 11, short: '7', name: 'Major 7th', kid: 'Almost home (11 frets)' },
  { semis: 12, short: '8', name: 'Octave', kid: 'Same note, higher (12 frets)' },
];

/** Interval label from a root, as a degree name relative to a major scale. */
export const DEGREE_FROM_SEMIS = ['1', '♭2', '2', '♭3', '3', '4', '♭5', '5', '♭6', '6', '♭7', '7'];

export const midiToFreq = m => 440 * Math.pow(2, (m - 69) / 12);
export const freqToMidi = f => 69 + 12 * Math.log2(f / 440);

/** { midi (rounded), pc, octave, cents } from a frequency. */
export function freqToNote(freq) {
  const exact = freqToMidi(freq);
  const midi = Math.round(exact);
  return { midi, pc: mod12(midi), octave: Math.floor(midi / 12) - 1, cents: Math.round((exact - midi) * 100) };
}
