import { describe, it, expect } from 'vitest';
import { parseNote, noteName, pcName, freqToNote } from './notes';
import { makeKey, keyFromName, spellScale, keySignature, SCALES } from './scales';
import { chordAtDegree, chordFromRoman, parseRoman, makeChord, QUALITIES } from './chords';
import { PROGRESSIONS } from './progressions';

const names = (key, set = 'classic', strong = false) =>
  [1, 2, 3, 4, 5, 6, 7].map(d => chordAtDegree(key, d, set, strong).name).join(' ');

describe('spelling', () => {
  it('parses ASCII and Unicode accidentals', () => {
    expect(noteName(parseNote('Bb'))).toBe('B♭');
    expect(noteName(parseNote('c#'))).toBe('C♯');
    expect(noteName(parseNote('F##'))).toBe('F𝄪');
    expect(noteName(parseNote('E♭'))).toBe('E♭');
  });

  it('spells F major with B♭, not A♯', () => {
    expect(names(keyFromName('F'))).toBe('F Gm Am B♭ C7 Dm E°');
  });

  it('spells E♭ major with flats', () => {
    expect(names(keyFromName('Eb'))).toBe('E♭ Fm Gm A♭ B♭7 Cm D°');
  });

  it('spells every conventional key without mixing sharps and flats', () => {
    const keys = ['C', 'G', 'D', 'A', 'E', 'B', 'F#', 'C#', 'F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Cb',
      'Am', 'Em', 'Bm', 'F#m', 'C#m', 'G#m', 'D#m', 'A#m', 'Dm', 'Gm', 'Cm', 'Fm', 'Bbm', 'Ebm', 'Abm'];
    for (const k of keys) {
      const key = keyFromName(k);
      const scale = spellScale(key.tonic, key.mode);
      const letters = scale.map(s => s.name[0]);
      expect(new Set(letters).size, k).toBe(7);
      const hasSharp = scale.some(s => s.note.acc > 0);
      const hasFlat = scale.some(s => s.note.acc < 0);
      expect(hasSharp && hasFlat, k).toBe(false);
    }
  });

  it('spells theoretical keys with double sharps', () => {
    const scale = spellScale(parseNote('G#'), 'major').map(s => s.name);
    expect(scale).toEqual(['G♯', 'A♯', 'B♯', 'C♯', 'D♯', 'E♯', 'F𝄪']);
  });

  it('counts key signatures', () => {
    expect(keySignature(makeKey(3, 'major'))).toMatchObject({ count: 3, type: '♭', notes: ['B♭', 'E♭', 'A♭'] });
    expect(keySignature(makeKey(4, 'major'))).toMatchObject({ count: 4, type: '♯', notes: ['F♯', 'C♯', 'G♯', 'D♯'] });
    expect(keySignature(makeKey(9, 'minor')).count).toBe(0);
    expect(makeKey(6, 'major').short).toBe('F♯');
    expect(makeKey(6, 'major', true).short).toBe('G♭');
    expect(makeKey(3, 'minor').short).toBe('E♭m');
  });

  it('names pitch classes by preference', () => {
    expect(pcName(10, 'sharp')).toBe('A♯');
    expect(pcName(10, 'flat')).toBe('B♭');
    expect(pcName(10, 'both')).toBe('A♯/B♭');
    expect(pcName(4, 'both')).toBe('E');
  });

  it('turns a frequency into a note', () => {
    expect(freqToNote(440)).toMatchObject({ pc: 9, octave: 4, cents: 0 });
    expect(freqToNote(82.41)).toMatchObject({ pc: 4, octave: 2 });
  });

  it('spells modes and pentatonics', () => {
    expect(spellScale(parseNote('A'), 'minorPentatonic').map(s => s.name)).toEqual(['A', 'C', 'D', 'E', 'G']);
    expect(spellScale(parseNote('A'), 'blues').map(s => s.name)).toEqual(['A', 'C', 'D', 'E♭', 'E', 'G']);
    expect(spellScale(parseNote('D'), 'dorian').map(s => s.label)).toEqual(['1', '2', '♭3', '4', '5', '6', '♭7']);
    expect(Object.keys(SCALES)).toContain('harmonicMinor');
  });
});

describe('harmony', () => {
  it('keeps the classic chord set from CLAUDE.md', () => {
    expect(names(keyFromName('C'))).toBe('C Dm Em F G7 Am B°');
    expect(names(keyFromName('Am'))).toBe('Am B° C Dm Em F G7');
  });

  it('offers a strong V in minor', () => {
    expect(chordAtDegree(keyFromName('Am'), 5, 'classic', true).name).toBe('E7');
    expect(chordAtDegree(keyFromName('Am'), 5, 'triads', true).name).toBe('E');
  });

  it('builds diatonic sevenths', () => {
    expect(names(keyFromName('C'), 'sevenths')).toBe('Cmaj7 Dm7 Em7 Fmaj7 G7 Am7 Bm7♭5');
  });

  it('spells chord tones by letter', () => {
    expect(makeChord(parseNote('Ab'), 'maj7').toneNames).toEqual(['A♭', 'C', 'E♭', 'G']);
    expect(makeChord(parseNote('B'), 'dim7').toneNames).toEqual(['B', 'D', 'F', 'A♭']);
  });

  it('parses roman numerals', () => {
    expect(parseRoman('♭VII')).toMatchObject({ degree: 7, accidental: -1, quality: 'maj' });
    expect(parseRoman('iiø7')).toMatchObject({ degree: 2, quality: 'm7b5' });
    expect(parseRoman('V7')).toMatchObject({ degree: 5, quality: '7' });
    expect(chordFromRoman(keyFromName('C'), '♭VII').name).toBe('B♭');
    expect(chordFromRoman(keyFromName('Am'), 'V7').name).toBe('E7');
    expect(chordFromRoman(keyFromName('G'), 'iv').name).toBe('Cm');
  });

  it('parses every stored progression and keeps the 12-bar at 12 bars', () => {
    for (const p of PROGRESSIONS) {
      const key = makeKey(0, p.mode);
      for (const r of p.romans) expect(() => chordFromRoman(key, r), `${p.id} ${r}`).not.toThrow();
    }
    const blues = PROGRESSIONS.find(p => p.id === 'blues12');
    expect(blues.romans).toHaveLength(12);
    expect(blues.romans.map(r => chordFromRoman(makeKey(9, 'major'), r).name).join(' '))
      .toBe('A7 A7 A7 A7 D7 D7 A7 A7 E7 D7 A7 E7');
  });

  it('has a symbol for every quality', () => {
    for (const q of Object.values(QUALITIES)) expect(typeof q.symbol).toBe('string');
  });
});
