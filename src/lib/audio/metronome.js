// Look-ahead metronome on the AudioContext clock (never setInterval timing).
// Supports meters, subdivisions, swing, accents, gap click, random mutes and a speed trainer.

import { getCtx, resumeCtx } from './engine';
import { click } from './synth';

export const METERS = {
  '4/4': { beats: 4, sub: 1, label: '4/4', kid: '4 beats' },
  '3/4': { beats: 3, sub: 1, label: '3/4', kid: '3 beats (waltz)' },
  '2/4': { beats: 2, sub: 1, label: '2/4', kid: '2 beats (march)' },
  '6/8': { beats: 2, sub: 3, label: '6/8', kid: '2 big beats, 3 small' },
  '5/4': { beats: 5, sub: 1, label: '5/4', kid: '5 beats' },
};

export class Metronome {
  constructor() {
    this.bpm = 80;
    this.meter = '4/4';
    this.subdiv = 1;          // clicks per beat (1, 2, 3, 4); 6/8 always clicks the 3 eighths
    this.swing = 0;           // 0…0.5, delays the off-beat of 2-subdivisions
    this.accentOne = true;
    this.sound = true;
    this.gap = null;          // { play: bars, mute: bars }
    this.randomMute = 0;      // 0…1 chance a bar is silent
    this.trainer = null;      // { step, everyBars, max }
    this.onTick = null;       // ({ beat, sub, bar, time, muted, bpm }) => void, called on time
    this.onBar = null;
    this.running = false;
    this.lookahead = 0.12;
    this.timer = null;
  }

  get beatsPerBar() { return METERS[this.meter].beats; }
  get subsPerBeat() { return this.meter === '6/8' ? 3 : this.subdiv; }
  /** Seconds per beat. In 6/8 the beat is a dotted quarter, and bpm counts eighth notes ÷ 3. */
  get spb() { return 60 / this.bpm; }

  async start(at = null) {
    const ctx = await resumeCtx();
    this.running = true;
    this.bar = 0;
    this.beat = 0;
    this.sub = 0;
    this.barMuted = this.isMuted(0);
    this.next = at ?? ctx.currentTime + 0.08;
    this.startTime = this.next;
    clearInterval(this.timer);
    this.timer = setInterval(() => this.schedule(), 25);
    this.schedule();
    return this.next;
  }

  stop() {
    this.running = false;
    clearInterval(this.timer);
    this.timer = null;
  }

  isMuted(bar) {
    if (this.gap) {
      const cycle = this.gap.play + this.gap.mute;
      if (bar % cycle >= this.gap.play) return true;
    }
    if (this.randomMute > 0 && bar > 0 && Math.random() < this.randomMute) return true;
    return false;
  }

  /** Time of the grid point (beat, sub) in the current bar. Used by timing analysis. */
  subDuration(sub) {
    const n = this.subsPerBeat;
    const base = this.spb / n;
    if (n === 2 && this.swing > 0) return sub === 0 ? base * (1 + this.swing) : base * (1 - this.swing);
    return base;
  }

  schedule() {
    const ctx = getCtx();
    if (!this.running) return;
    if (this.next < ctx.currentTime - 0.2) this.next = ctx.currentTime + 0.05; // tab was asleep
    while (this.next < ctx.currentTime + this.lookahead) {
      const { beat, sub, bar } = this;
      const muted = this.barMuted;
      const isOne = beat === 0 && sub === 0;
      if (this.sound && !muted) {
        if (sub === 0) click(this.next, { accent: this.accentOne && isOne, gain: 0.55 });
        else click(this.next, { gain: 0.25 });
      }
      const time = this.next;
      const info = { beat, sub, bar, time, muted, bpm: this.bpm };
      if (this.onTick) {
        const delay = Math.max(0, (time - ctx.currentTime) * 1000);
        setTimeout(() => this.running && this.onTick && this.onTick(info), delay);
      }
      this.next += this.subDuration(sub);
      // Advance the grid.
      this.sub++;
      if (this.sub >= this.subsPerBeat) {
        this.sub = 0;
        this.beat++;
        if (this.beat >= this.beatsPerBar) {
          this.beat = 0;
          this.bar++;
          this.barMuted = this.isMuted(this.bar);
          if (this.trainer && this.bar % this.trainer.everyBars === 0 && this.bpm < this.trainer.max) {
            this.bpm = Math.min(this.trainer.max, this.bpm + this.trainer.step);
          }
          if (this.onBar) {
            const b = this.bar, bpm = this.bpm, t = this.next;
            const delay = Math.max(0, (t - ctx.currentTime) * 1000);
            setTimeout(() => this.running && this.onBar && this.onBar({ bar: b, bpm, time: t }), delay);
          }
        }
      }
    }
  }
}

/** Tap tempo: average of the last taps, reset after a 2 s pause. */
export function makeTapper() {
  let taps = [];
  return function tap(now = performance.now()) {
    if (taps.length && now - taps[taps.length - 1] > 2000) taps = [];
    taps.push(now);
    if (taps.length > 6) taps.shift();
    if (taps.length < 2) return null;
    const gaps = taps.slice(1).map((t, i) => t - taps[i]);
    const avg = gaps.reduce((a, b) => a + b, 0) / gaps.length;
    return Math.max(30, Math.min(260, Math.round(60000 / avg)));
  };
}
