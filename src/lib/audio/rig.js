// A practice rig: a sound source (demo riff or your guitar) → pedals → amp → speakers.

import { getCtx, getOut, resumeCtx, openMic, closeMic } from './engine';
import { pluck, strum } from './synth';
import { makePedal, makeAmp } from './fx';

// Demo riffs, in beats. Each event plucks one note or strums a chord.
export const RIFFS = {
  chug: {
    name: 'Rock chords', kid: 'Big power chords', bpm: 120,
    events: [
      ...[0, 0.5, 1, 1.5].map(t => ({ t, midis: [40, 47, 52], dur: 0.4 })),
      ...[2, 2.5].map(t => ({ t, midis: [43, 50, 55], dur: 0.4 })),
      ...[3, 3.5].map(t => ({ t, midis: [45, 52, 57], dur: 0.4 })),
    ],
    beats: 4,
  },
  strum: {
    name: 'Strumming', kid: 'Open chords', bpm: 96,
    events: [
      { t: 0, midis: [43, 47, 50, 55, 59, 67], dur: 1.9 }, { t: 2, midis: [48, 52, 55, 60, 64], dur: 1.9 },
      { t: 4, midis: [50, 57, 62, 66], dur: 1.9 }, { t: 6, midis: [40, 47, 52, 55, 59, 64], dur: 1.9 },
    ],
    beats: 8,
  },
  arp: {
    name: 'Picking', kid: 'One note at a time', bpm: 100,
    events: [45, 52, 57, 60, 64, 60, 57, 52, 41, 48, 53, 57, 60, 57, 53, 48].map((m, i) => ({ t: i * 0.5, midi: m, dur: 1.5 })),
    beats: 8,
  },
  lead: {
    name: 'Solo', kid: 'A little blues tune', bpm: 92,
    events: [
      { t: 0, midi: 69, dur: 0.5 }, { t: 0.5, midi: 72, dur: 0.5 }, { t: 1, midi: 74, dur: 0.5 }, { t: 1.5, midi: 76, dur: 1.4 },
      { t: 3, midi: 74, dur: 0.5 }, { t: 3.5, midi: 72, dur: 0.5 }, { t: 4, midi: 69, dur: 0.9 }, { t: 5, midi: 67, dur: 0.5 },
      { t: 5.5, midi: 69, dur: 2.4 },
    ],
    beats: 8,
  },
  slow: {
    name: 'Long notes', kid: 'Easy to hear changes', bpm: 70,
    events: [{ t: 0, midi: 57, dur: 1.9 }, { t: 2, midi: 64, dur: 1.9 }],
    beats: 4,
  },
};

export class Rig {
  constructor() {
    const ctx = getCtx();
    this.ctx = ctx;
    this.input = ctx.createGain();
    this.amp = makeAmp(ctx);
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 2048;
    this.out = ctx.createGain();
    this.out.gain.value = 0.9;
    this.amp.output.connect(this.analyser);
    this.analyser.connect(this.out);
    this.out.connect(getOut());
    this.pedals = {};   // id → node
    this.order = [];
    this.on = {};
    this.timer = null;
    this.micSource = null;
    this.rewire();
  }

  ensurePedal(id, values) {
    if (!this.pedals[id]) this.pedals[id] = makePedal(this.ctx, id, values);
    return this.pedals[id];
  }

  setPedal(id, param, value) { this.ensurePedal(id).set(param, value); }

  /** order: pedal ids from guitar to amp; on: { id: true } for pedals that are switched on. */
  setBoard(order, on, values = {}) {
    order.forEach(id => this.ensurePedal(id, values[id]));
    this.order = order;
    this.on = on;
    this.rewire();
  }

  rewire() {
    try { this.input.disconnect(); } catch { /* none */ }
    Object.values(this.pedals).forEach(p => { try { p.output.disconnect(); } catch { /* none */ } });
    let node = this.input;
    for (const id of this.order) {
      if (!this.on[id]) continue;
      node.connect(this.pedals[id].input);
      node = this.pedals[id].output;
    }
    node.connect(this.amp.input);
  }

  async playRiff(id, { bpm } = {}) {
    await resumeCtx();
    this.stopRiff();
    const riff = RIFFS[id];
    const spb = 60 / (bpm || riff.bpm);
    const loopLen = riff.beats * spb;
    let loopStart = this.ctx.currentTime + 0.08;
    let i = 0;
    const tick = () => {
      const horizon = this.ctx.currentTime + 0.2;
      while (true) {
        const e = riff.events[i];
        const t = loopStart + e.t * spb;
        if (t > horizon) break;
        if (e.midis) strum(e.midis, { when: t, dest: this.input, dur: e.dur * spb, gain: 0.3, gap: 0.012 });
        else pluck(e.midi, { when: t, dest: this.input, dur: e.dur * spb, gain: 0.55 });
        i++;
        if (i >= riff.events.length) { i = 0; loopStart += loopLen; }
      }
    };
    tick();
    this.timer = setInterval(tick, 50);
    this.playing = id;
  }

  stopRiff() {
    clearInterval(this.timer);
    this.timer = null;
    this.playing = null;
  }

  /** Route your own guitar (through the mic or an audio interface) into the rig. */
  async useGuitar(onOff) {
    if (onOff && !this.micSource) {
      const m = await openMic();
      this.micSource = this.ctx.createMediaStreamSource(m.stream);
      this.micSource.connect(this.input);
    } else if (!onOff && this.micSource) {
      this.micSource.disconnect();
      this.micSource = null;
      closeMic();
    }
  }

  dispose() {
    this.stopRiff();
    this.useGuitar(false);
    // Let the last notes ring out quietly, then cut.
    const t = this.ctx.currentTime;
    this.out.gain.setTargetAtTime(0, t, 0.05);
    setTimeout(() => {
      try { this.out.disconnect(); } catch { /* gone */ }
      Object.values(this.pedals).forEach(p => p.dispose && p.dispose());
    }, 400);
  }
}
