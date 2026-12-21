import { describe, it, expect } from 'vitest';
import { yin } from './pitch';
import { judgeChord, fakeChroma, computeChroma, rankChords } from './chroma';
import { chordPcs } from '../theory/chords';

function tone(freq, sr = 48000, n = 2048, harmonics = [1, 0.5, 0.3, 0.2]) {
  const b = new Float32Array(n);
  for (let i = 0; i < n; i++) harmonics.forEach((a, h) => { b[i] += a * Math.sin(2 * Math.PI * freq * (h + 1) * i / sr); });
  return b;
}

describe('yin', () => {
  it('finds guitar string pitches', () => {
    for (const f of [82.41, 110, 146.83, 196, 246.94, 329.63, 659.25]) {
      const r = yin(tone(f), 48000);
      expect(r, String(f)).not.toBe(null);
      expect(Math.abs(1200 * Math.log2(r.freq / f)), String(f)).toBeLessThan(5);
    }
  });
  it('returns null for noise-free silence', () => {
    expect(yin(new Float32Array(2048), 48000)).toBe(null);
  });
});

describe('chord judge', () => {
  const C = { rootPc: 0, quality: 'maj' };
  it('accepts the played chord', () => {
    expect(judgeChord(fakeChroma(chordPcs(0, 'maj')), C).ok).toBe(true);
    expect(judgeChord(fakeChroma(chordPcs(7, '7')), { rootPc: 7, quality: '7' }).ok).toBe(true);
    expect(judgeChord(fakeChroma(chordPcs(9, 'min')), { rootPc: 9, quality: 'min' }).ok).toBe(true);
  });
  it('rejects chords that only share notes (the old scorer passed these)', () => {
    expect(judgeChord(fakeChroma(chordPcs(9, 'min')), C).ok).toBe(false); // Am for C
    expect(judgeChord(fakeChroma(chordPcs(4, 'min')), C).ok).toBe(false); // Em for C
    expect(judgeChord(fakeChroma(chordPcs(0, 'min')), C).ok).toBe(false); // Cm for C
    expect(judgeChord(fakeChroma(chordPcs(11, 'dim')), { rootPc: 7, quality: '7' }).ok).toBe(false); // B° for G7
  });
  it('reports right root, wrong type', () => {
    const r = judgeChord(fakeChroma(chordPcs(0, 'min')), C);
    expect(r.ok).toBe(false);
    expect(r.rootOk).toBe(true);
  });
  it('builds chroma from a spectrum', () => {
    const sr = 48000, fft = 8192;
    const db = new Float32Array(fft / 2).fill(-120);
    for (const f of [261.63, 329.63, 392.0]) db[Math.round(f / (sr / fft))] = -20;
    const top = rankChords(computeChroma(db, sr, fft))[0];
    expect(top).toMatchObject({ rootPc: 0, quality: 'maj' });
  });
});
