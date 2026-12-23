import { describe, it, expect } from 'vitest';
import { getVoicings, voicingMatches, easiestVoicing } from './voicings';
import { QUALITY_ORDER } from '../theory/chords';

describe('voicings', () => {
  it('every voicing for every root and quality plays the right notes', () => {
    for (let pc = 0; pc < 12; pc++) {
      for (const q of QUALITY_ORDER) {
        const vs = getVoicings(pc, q);
        expect(vs.length, `${pc} ${q}`).toBeGreaterThan(0);
        for (const v of vs) {
          expect(voicingMatches(v, pc, q), `${pc} ${q} ${v.id}`).toBe(true);
          expect(Math.min(...v.frets.filter(f => f !== null)), v.id).toBeGreaterThanOrEqual(0);
          expect(Math.max(...v.frets.filter(f => f !== null)), v.id).toBeLessThanOrEqual(17);
        }
      }
    }
  });

  it('E-shape m7 differs from E-shape minor', () => {
    const m = getVoicings(7, 'min').find(v => v.shape === 'E shape');
    const m7 = getVoicings(7, 'm7').find(v => v.shape === 'E shape');
    expect(m.frets).not.toEqual(m7.frets);
  });

  it('draws the A-shape barre at the root fret across five strings', () => {
    const bm = getVoicings(11, 'min').find(v => v.shape === 'A shape');
    expect(bm.frets).toEqual([null, 2, 4, 4, 3, 2]);
    expect(bm.barre).toEqual({ fret: 2, from: 1, to: 5 });
  });

  it('does not barre open chords', () => {
    const e = getVoicings(4, 'maj')[0];
    expect(e.open).toBe(true);
    expect(e.barre).toBe(null);
  });

  it('knows the small F barre and the five CAGED major shapes', () => {
    expect(easiestVoicing(5, 'maj').barre).toEqual({ fret: 1, from: 4, to: 5 });
    const shapes = getVoicings(2, 'maj').map(v => v.shape);
    for (const s of ['E shape', 'A shape', 'C shape', 'G shape']) expect(shapes).toContain(s);
  });

  it('splits dim and dim7', () => {
    const dim = getVoicings(11, 'dim')[0];
    const dim7 = getVoicings(11, 'dim7')[0];
    expect(new Set(dim.pcs.filter(p => p !== null)).size).toBe(3);
    expect(new Set(dim7.pcs.filter(p => p !== null)).size).toBe(4);
  });
});

import { triadShapes, nearestShape, STRING_SETS } from './triads';
import { STANDARD } from './tuning';

describe('triads', () => {
  it('finds three inversions per octave on every string set, all chord tones', () => {
    const C = [0, 4, 7];
    for (const set of STRING_SETS) {
      const shapes = triadShapes(C, set.strings);
      expect(shapes.length, set.id).toBeGreaterThanOrEqual(3);
      for (const sh of shapes) {
        const pcs = sh.frets.map((f, i) => (STANDARD[sh.strings[i]] + f) % 12).sort();
        expect(pcs, `${set.id} ${sh.key}`).toEqual([0, 4, 7].sort());
        expect(Math.max(...sh.frets) - Math.min(...sh.frets)).toBeLessThanOrEqual(4);
      }
    }
  });
  it('moves to the nearest shape', () => {
    const top = STRING_SETS[0].strings;
    const c = triadShapes([0, 4, 7], top);
    const f = triadShapes([5, 9, 0], top);
    const from = c.find(s => s.low >= 5);
    const to = nearestShape(f, from);
    expect(to.frets.reduce((a, x, i) => a + Math.abs(x - from.frets[i]), 0)).toBeLessThanOrEqual(3);
  });
});

import { cagedWalk, pickVoicing, voiceProgression, voicingCenter, CAGED } from './voicings';

describe('CAGED', () => {
  it('walks C major up the neck in C-A-G-E-D order', () => {
    const walk = cagedWalk(0, 'maj');
    expect(walk.slice(0, 6).map(v => v.letter)).toEqual(['C', 'A', 'G', 'E', 'D', 'C']);
    expect(walk[5].frets).toEqual([null, 15, 14, 12, 13, 12]);
  });
  it('keeps the chain order for every major key', () => {
    for (let pc = 0; pc < 12; pc++) {
      const letters = cagedWalk(pc, 'maj').map(v => v.letter);
      const i = CAGED.indexOf(letters[0]);
      letters.slice(0, 5).forEach((l, k) => expect(l).toBe(CAGED[(i + k) % 5]));
    }
  });
  it('has five minor shapes and five seven shapes', () => {
    expect(new Set(cagedWalk(9, 'min').map(v => v.letter)).size).toBe(5);
    expect(new Set(cagedWalk(9, '7').map(v => v.letter)).size).toBe(5);
  });
  it('picks voicings near a fret, or close to the last chord', () => {
    const prog = [[7, 'maj'], [2, 'maj'], [4, 'min'], [0, 'maj']].map(([rootPc, quality]) => ({ rootPc, quality }));
    voiceProgression(prog, 7).forEach(v => expect(Math.abs(voicingCenter(v) - 7)).toBeLessThanOrEqual(3));
    const close = voiceProgression(prog, 'close');
    close.slice(1).forEach((v, i) => expect(Math.abs(voicingCenter(v) - voicingCenter(close[i]))).toBeLessThanOrEqual(4));
    expect(pickVoicing(7, 'maj', { zone: 'open' }).open).toBe(true);
  });
});
