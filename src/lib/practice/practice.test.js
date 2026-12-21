import { describe, it, expect } from 'vitest';
import { review, gradeFor, pickItems, newItem } from './srs';
import { buildRoutine, encodeRoutine, decodeRoutine } from './routine';
import { offsetsToGrid, timingSummary } from '../audio/onset';
import { makeTapper } from '../audio/metronome';

describe('spaced repetition', () => {
  it('spaces correct answers out and brings misses back soon', () => {
    const now = 1_000_000;
    let it = review(newItem(), 5, now);
    expect(it.interval).toBe(1);
    it = review(it, 5, now);
    expect(it.interval).toBe(3);
    it = review(it, 5, now);
    expect(it.interval).toBeGreaterThan(3);
    const missed = review(it, 1, now);
    expect(missed.interval).toBe(0);
    expect(missed.due - now).toBe(10 * 60 * 1000);
    expect(missed.lapses).toBe(1);
  });

  it('grades by speed', () => {
    expect(gradeFor(false, 100)).toBe(1);
    expect(gradeFor(true, 1000)).toBe(5);
    expect(gradeFor(true, 4000)).toBe(4);
    expect(gradeFor(true, 9000)).toBe(3);
  });

  it('picks due items before new and known ones', () => {
    const now = 10 * 86400000;
    const items = {
      a: { ...newItem(), seen: 3, right: 3, due: now + 86400000 },
      b: { ...newItem(), seen: 3, right: 1, due: now - 1000 },
    };
    expect(pickItems(['a', 'b', 'c'], items, 3, { now })).toEqual(['b', 'c', 'a']);
  });
});

describe('routine', () => {
  it('fills the chosen time', () => {
    for (const m of [10, 20, 30]) {
      const total = buildRoutine(m).reduce((a, b) => a + b.minutes, 0);
      expect(total).toBe(m);
    }
  });
  it('round-trips through a share link', () => {
    const r = buildRoutine(20);
    const back = decodeRoutine(encodeRoutine({ name: 'Plan for Sam', blocks: r }));
    expect(back.name).toBe('Plan for Sam');
    expect(back.blocks.map(b => [b.id, b.minutes])).toEqual(r.map(b => [b.id, b.minutes]));
  });
  it('rejects junk links', () => {
    expect(decodeRoutine('nope')).toBe(null);
    expect(decodeRoutine(encodeRoutine({ blocks: [{ id: 'hack', minutes: 3 }] }))).toBe(null);
  });
});

describe('timing', () => {
  it('measures offsets from the click grid', () => {
    const grid = [1, 1.5, 2, 2.5];
    const offs = offsetsToGrid([1.02, 1.49, 2.03, 2.5], grid);
    expect(offs.map(Math.round)).toEqual([20, -10, 30, 0]);
    expect(timingSummary(offs)).toMatchObject({ mean: 10, count: 4 });
  });
  it('taps a tempo', () => {
    const tap = makeTapper();
    tap(0); tap(500); tap(1000);
    expect(tap(1500)).toBe(120);
  });
});
