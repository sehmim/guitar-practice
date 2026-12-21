import { describe, it, expect } from 'vitest';
import { PEDALS, PEDAL_ORDER, BOARDS, RECIPES, FIXES, AMP_KNOB_INFO, orderTip, sortBoard, defaultKnobs } from './catalog';
import { AMP_KNOBS } from '../audio/fx';

describe('gear catalog', () => {
  it('every pedal has kid words and knobs in range', () => {
    for (const id of PEDAL_ORDER) {
      const p = PEDALS[id];
      expect(p.kid.length).toBeGreaterThan(5);
      expect(p.what.length).toBeGreaterThan(0);
      p.knobs.forEach(k => { expect(k.value).toBeGreaterThanOrEqual(0); expect(k.value).toBeLessThanOrEqual(10); });
    }
    expect(defaultKnobs('delay')).toEqual({ time: 4, repeats: 4, mix: 4 });
  });

  it('boards and recipes only name real pedals and amp knobs', () => {
    BOARDS.forEach(b => { b.pedals.forEach(id => expect(PEDALS[id]).toBeTruthy()); b.on.forEach(id => expect(b.pedals).toContain(id)); });
    RECIPES.forEach(r => {
      expect(Object.keys(r.amp).sort()).toEqual([...AMP_KNOBS].sort());
      Object.keys(r.pedals).forEach(id => expect(PEDALS[id]).toBeTruthy());
    });
    FIXES.forEach(f => Object.keys(f.change).forEach(k => expect(AMP_KNOB_INFO[k]).toBeTruthy()));
  });

  it('order check', () => {
    expect(orderTip(['tuner', 'compressor', 'overdrive', 'delay', 'reverb']).ok).toBe(true);
    expect(orderTip(['overdrive', 'boost']).ok).toBe(true); // boost either side of dirt
    expect(orderTip(['chorus', 'phaser']).ok).toBe(true);
    const bad = orderTip(['reverb', 'delay', 'distortion']);
    expect(bad.ok).toBe(false);
    expect(bad.text).toMatch(/Reverb is before Distortion/);
    expect(orderTip(['tuner', 'reverb', 'delay']).text).toMatch(/after Delay/);
    expect(orderTip(['delay', 'distortion']).text).toMatch(/crunchy/);
    expect(orderTip(['compressor', 'tuner']).text).toMatch(/tuner/i);
    BOARDS.filter(b => !b.wrong).forEach(b => expect(orderTip(b.pedals).ok).toBe(true));
    expect(orderTip(sortBoard(['reverb', 'fuzz', 'wah', 'tuner', 'chorus'])).ok).toBe(true);
  });
});
