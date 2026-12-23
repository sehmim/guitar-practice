import { describe, it, expect } from 'vitest';
import { stepTime, hits, bassBar, bassRoot, DRUMS, BASS, STRUMS, GROOVES } from './band';
import { chordFromRoman } from '../theory/chords';
import { makeKey } from '../theory/scales';
import { pickVoicing, voicingMatches } from '../guitar/voicings';

describe('band patterns', () => {
  it('places steps straight and swung', () => {
    expect(stepTime(2, 1, 0.5)).toBeCloseTo(0.5);
    expect(stepTime(2, 1, 0.67)).toBeCloseTo(0.67);
    expect(stepTime(4, 1, 0.67)).toBeCloseTo(1);
    expect(stepTime(16, 0.5)).toBeCloseTo(2);
    for (let k = 1; k < 16; k++) expect(stepTime(k, 1, 0.64)).toBeGreaterThan(stepTime(k - 1, 1, 0.64));
  });
  it('reads hits', () => {
    expect(hits('x.o.')).toEqual([{ step: 0, vel: 1, ch: 'x' }, { step: 2, vel: 0.35, ch: 'o' }]);
  });
  it('every pattern fits in one bar', () => {
    for (const kit of Object.values(DRUMS)) for (const [k, v] of Object.entries(kit)) if (typeof v === 'string') expect(v.length, k).toBe(16);
    for (const s of Object.values(STRUMS)) expect(s.length).toBe(16);
    for (const b of Object.values(BASS)) b.forEach(([step, , len]) => expect(step + len).toBeLessThanOrEqual(16));
  });
  it('walks the bass into the next chord', () => {
    const C = { rootPc: 0, quality: 'maj7' }, Dm = { rootPc: 2, quality: 'm7' };
    expect(bassRoot(4)).toBe(28);
    expect(bassBar('walk', C, Dm).map(n => n.midi)).toEqual([36, 40, 43, 37]);
    expect(bassBar('walk', Dm, Dm).map(n => n.midi)).toEqual([38, 41, 45, 45]);
    expect(bassBar('boogie', { rootPc: 9, quality: '7' }).map(n => n.midi)).toEqual([33, 33, 37, 37, 40, 40, 42, 42]);
  });
});

describe('grooves', () => {
  it('every groove has playable, correct chords in every key and every neck zone', () => {
    for (const g of GROOVES) {
      expect(DRUMS[g.drums] && BASS[g.bass] && STRUMS[g.strum]).toBeTruthy();
      for (let pc = 0; pc < 12; pc++) {
        const key = makeKey(pc, g.mode);
        for (const r of g.romans) {
          const c = chordFromRoman(key, r);
          for (const zone of ['open', 3, 5, 8, 10, 'close']) {
            const v = pickVoicing(c.rootPc, c.quality, { zone });
            expect(v, `${g.id} ${c.name} ${zone}`).toBeTruthy();
            expect(voicingMatches(v, c.rootPc, c.quality), `${c.name} ${v.id}`).toBe(true);
            expect(Math.max(...v.frets.filter(f => f !== null))).toBeLessThanOrEqual(17);
          }
        }
      }
    }
  });
});
