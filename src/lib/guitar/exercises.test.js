import { describe, it, expect } from 'vitest';
import { scaleShape, applyPattern, applyTechnique, buildExercise, EXERCISE_IDS, EXERCISES, countTrill, vibratoStats, fretWindow, shapeCount } from './exercises';
import { STANDARD } from './tuning';

const frets = shape => [0, 1, 2, 3, 4, 5].map(s => shape.filter(x => x.s === s).map(x => x.f));

describe('scale shapes', () => {
  it('A minor pentatonic box 1 and box 2', () => {
    expect(frets(scaleShape(9, 'minorPentatonic', STANDARD))).toEqual([[5, 8], [5, 7], [5, 7], [5, 7], [5, 8], [5, 8]]);
    expect(frets(scaleShape(9, 'minorPentatonic', STANDARD, { position: 1 }))).toEqual([[8, 10], [7, 10], [7, 10], [7, 9], [8, 10], [8, 10]]);
  });

  it('G major 3 notes per string', () => {
    const g = scaleShape(7, 'major', STANDARD);
    expect(frets(g)).toEqual([[3, 5, 7], [3, 5, 7], [4, 5, 7], [4, 5, 7], [5, 7, 8], [5, 7, 8]]);
    expect(g.map(x => x.label).slice(0, 7)).toEqual(['1', '2', '3', '4', '5', '6', '7']);
  });

  it('A blues adds the blue note in box 1', () => {
    const b = scaleShape(9, 'blues', STANDARD);
    expect(frets(b)).toEqual([[5, 8], [5, 6, 7], [5, 7], [5, 7, 8], [5, 8], [5, 8]]);
    expect(b.filter(x => x.label === '♭5').length).toBe(2);
  });

  it('every shape of every scale stays on the neck and climbs', () => {
    for (const id of ['major', 'minor', 'majorPentatonic', 'minorPentatonic', 'blues', 'dorian', 'mixolydian', 'harmonicMinor']) {
      for (let pc = 0; pc < 12; pc++) {
        for (let pos = 0; pos < shapeCount(id); pos++) {
          const sh = scaleShape(pc, id, STANDARD, { position: pos });
          expect(Math.min(...sh.map(x => x.f))).toBeGreaterThanOrEqual(0);
          expect(Math.max(...sh.map(x => x.f))).toBeLessThanOrEqual(20);
          sh.slice(1).forEach((x, i) => expect(x.midi).toBeGreaterThan(sh[i].midi));
        }
      }
    }
  });
});

describe('patterns and technique', () => {
  const four = [1, 2, 3, 4].map(m => ({ s: 0, f: m, midi: m }));
  it('patterns', () => {
    expect(applyPattern(four, 'straight').map(x => x.midi)).toEqual([1, 2, 3, 4, 3, 2, 1]);
    expect(applyPattern(four, 'threes').map(x => x.midi)).toEqual([1, 2, 3, 2, 3, 4, 4, 3, 2, 3, 2, 1]);
    expect(applyPattern(four, 'thirds').map(x => x.midi)).toEqual([1, 3, 2, 4, 4, 2, 3, 1]);
  });
  it('legato marks hammer-ons going up and pull-offs coming down', () => {
    const run = applyTechnique(applyPattern(scaleShape(7, 'major', STANDARD)), 'legato');
    expect(run.slice(0, 4).map(x => x.tech)).toEqual(['pick', 'h', 'h', 'pick']);
    const down = run.slice(18);
    expect(down.slice(0, 3).map(x => x.tech)).toEqual(['p', 'p', 'pick']);
  });
});

describe('exercises', () => {
  it('build and stay on the neck', () => {
    for (const id of EXERCISE_IDS) {
      for (const pos of [1, 5, 9]) {
        const notes = buildExercise(id, { pos, tuning: STANDARD });
        expect(notes.length).toBeGreaterThan(5);
        notes.forEach(x => { expect(x.f).toBeGreaterThanOrEqual(0); expect(x.f).toBeLessThanOrEqual(20); expect(x.midi).toBe(STANDARD[x.s] + x.f); });
        // Legato notes never follow a string change.
        notes.forEach((x, i) => { if (['h', 'p', 'su', 'sd'].includes(x.tech)) expect(notes[i - 1].s).toBe(x.s); });
        if (!EXERCISES[id].repeats) notes.forEach((x, i) => i && expect(x.midi).not.toBe(notes[i - 1].midi));
      }
    }
  });
  it('spider has finger numbers and alternate picking', () => {
    const sp = buildExercise('spider', { pos: 5, tuning: STANDARD });
    expect(sp.slice(0, 4).map(x => x.label)).toEqual(['1', '2', '3', '4']);
    expect(sp.slice(0, 4).map(x => x.tech)).toEqual(['d', 'u', 'd', 'u']);
  });
  it('fret window', () => {
    expect(fretWindow([{ f: 5 }, { f: 8 }])).toEqual({ from: 4, frets: 9 });
    expect(fretWindow([{ f: 0 }, { f: 2 }])).toEqual({ from: 0, frets: 5 });
  });
});

describe('trill and vibrato maths', () => {
  it('counts even trills', () => {
    const frames = [];
    for (let t = 0; t < 2000; t += 16) frames.push({ t, midi: Math.floor(t / 100) % 2 ? 57 : 55 });
    const r = countTrill(frames, 55, 57);
    expect(r.notes).toBe(20);
    expect(r.evenness).toBeGreaterThan(0.85);
  });
  it('measures vibrato', () => {
    const pts = [];
    for (let t = 0; t <= 2000; t += 16) pts.push({ t, c: 20 * Math.sin((2 * Math.PI * 5 * t) / 1000) });
    const v = vibratoStats(pts);
    expect(v.rate).toBeGreaterThan(4.5);
    expect(v.rate).toBeLessThan(5.5);
    expect(v.width).toBeGreaterThan(25);
  });
});
