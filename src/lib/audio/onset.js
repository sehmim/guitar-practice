// Onset detection in an AudioWorklet: 128-sample blocks (≈3 ms) on the audio clock,
// so hit times line up with the metronome's AudioContext times.

import { getCtx } from './engine';

const WORKLET = `
class OnsetProc extends AudioWorkletProcessor {
  constructor() {
    super();
    this.avg = 0; this.prev = 0; this.lastOnset = -1; this.ratio = 5; this.floor = 2e-5;
    this.port.onmessage = e => { if (e.data.ratio) this.ratio = e.data.ratio; if (e.data.floor) this.floor = e.data.floor; };
  }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (!ch) return true;
    let e = 0, prev = this.prev;
    for (let i = 0; i < ch.length; i++) { const d = ch[i] - 0.97 * prev; prev = ch[i]; e += d * d; }
    this.prev = prev;
    e /= ch.length;
    if (e > this.avg * this.ratio && e > this.floor && currentTime - this.lastOnset > 0.08) {
      // Find the first sample in the block above half the block peak, for finer timing.
      let peak = 0; for (let i = 0; i < ch.length; i++) peak = Math.max(peak, Math.abs(ch[i]));
      let k = 0; for (; k < ch.length; k++) if (Math.abs(ch[k]) > peak * 0.5) break;
      const t = currentTime + k / sampleRate;
      this.port.postMessage({ t, e });
      this.lastOnset = currentTime;
    }
    this.avg = this.avg * 0.95 + e * 0.05;
    return true;
  }
}
registerProcessor('onset-proc', OnsetProc);
`;

let loaded = null;

export async function makeOnsetDetector(source, onOnset, { ratio = 5 } = {}) {
  const ctx = getCtx();
  if (!loaded) {
    const url = URL.createObjectURL(new Blob([WORKLET], { type: 'application/javascript' }));
    loaded = ctx.audioWorklet.addModule(url);
  }
  await loaded;
  const node = new AudioWorkletNode(ctx, 'onset-proc');
  node.port.postMessage({ ratio });
  node.port.onmessage = e => onOnset(e.data.t);
  const sink = ctx.createGain();
  sink.gain.value = 0;
  source.connect(node);
  node.connect(sink);
  sink.connect(ctx.destination);
  return {
    setRatio(r) { node.port.postMessage({ ratio: r }); },
    dispose() { try { source.disconnect(node); } catch { /* gone */ } node.disconnect(); sink.disconnect(); },
  };
}

/**
 * Compare hit times with the grid. grid: sorted click times. Returns offsets in ms
 * for every hit within half a grid step of a click.
 */
export function offsetsToGrid(hits, grid, latencyMs = 0) {
  if (grid.length < 2) return [];
  const step = grid[1] - grid[0];
  const out = [];
  for (const h of hits) {
    const t = h - latencyMs / 1000;
    let best = null;
    for (const g of grid) { if (best === null || Math.abs(t - g) < Math.abs(t - best)) best = g; }
    if (best !== null && Math.abs(t - best) <= step / 2) out.push((t - best) * 1000);
  }
  return out;
}

export function timingSummary(offsets) {
  if (!offsets.length) return null;
  const mean = offsets.reduce((a, b) => a + b, 0) / offsets.length;
  const sd = Math.sqrt(offsets.reduce((a, b) => a + (b - mean) ** 2, 0) / offsets.length);
  const tight = offsets.filter(o => Math.abs(o - mean) <= 25).length / offsets.length;
  return { mean: Math.round(mean), spread: Math.round(sd), tight: Math.round(tight * 100), count: offsets.length };
}
