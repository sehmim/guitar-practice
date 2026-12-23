// A small backing band: drums, bass and a strummed guitar, all made from Web Audio nodes.
// Scheduled on AudioContext.currentTime with look-ahead, like the metronome.
// Grooves are 16 steps a bar (16th notes). Swing moves the off-beat 8ths later.

import { getCtx, getOut, resumeCtx } from './engine';
import { strum } from './synth';
import { mod12, midiToFreq } from '../theory/notes';

// ---------- patterns (pure, tested) ----------

/** Drum parts as 16-step strings: x = hit, o = soft hit, . = rest. */
export const DRUMS = {
  pop:     { kick: 'x.....x.x.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' },
  rock:    { kick: 'x.......x.x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.', crash: true },
  ballad:  { kick: 'x.........x.....', rim: '........x.......', hat: 'x.x.x.x.x.x.x.x.' },
  shuffle: { kick: 'x.......x.......', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' },
  funk:    { kick: 'x..x......x..x..', snare: '....x..o.o..x..o', hat: 'xxxxxxxxxxxxxxxx' },
  jazz:    { kick: 'o.......o.......', ride: 'x...x.x.x...x.x.', pedal: '....x.......x...' },
};

/** Bass parts: [step, note, length in steps]. Notes: R root, 3 5 6 b7 of the chord, 8 octave, A lead-in to the next root. */
export const BASS = {
  eights:  [[0, 'R', 2], [2, 'R', 2], [4, 'R', 2], [6, 'R', 2], [8, 'R', 2], [10, 'R', 2], [12, 'R', 2], [14, 'R', 2]],
  pop:     [[0, 'R', 5], [6, 'R', 2], [8, '5', 4], [12, '8', 2], [14, 'A', 2]],
  ballad:  [[0, 'R', 10], [10, 'R', 2], [12, '5', 4]],
  boogie:  [[0, 'R', 2], [2, 'R', 2], [4, '3', 2], [6, '3', 2], [8, '5', 2], [10, '5', 2], [12, '6', 2], [14, '6', 2]],
  funk:    [[0, 'R', 2], [3, '8', 1], [6, 'R', 1], [7, 'b7', 2], [10, 'R', 2], [13, '5', 1], [14, '8', 1]],
  walk:    [[0, 'R', 4], [4, '3', 4], [8, '5', 4], [12, 'A', 4]],
};

/** Guitar strums, 16 steps: D down, U up, d short down (a chop), . rest. */
export const STRUMS = {
  pop:     'D...D.U...U.D.U.',
  rock:    'D.D.D.D.D.D.D.D.',
  ballad:  'D.......D...U...',
  shuffle: 'D.D.D.D.D.D.D.D.',
  funk:    'd..d..d.d..d.d..',
  jazz:    'd...d...d...d...',
};

/** Seconds from the start of the bar to step k (0–15). swing = share of the beat the first 8th gets (0.5 = straight). */
export function stepTime(k, spb, swing = 0.5) {
  const beat = Math.floor(k / 4), pos = k % 4;
  const first = spb * swing, second = spb - first;
  const inBeat = pos === 0 ? 0 : pos === 1 ? first / 2 : pos === 2 ? first : first + second / 2;
  return beat * spb + inBeat;
}

/** Steps where a pattern string has a hit: [{ step, vel }]. */
export function hits(pattern) {
  const out = [];
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i];
    if (c === 'x' || c === 'D' || c === 'U' || c === 'd') out.push({ step: i, vel: 1, ch: c });
    else if (c === 'o') out.push({ step: i, vel: 0.35, ch: c });
  }
  return out;
}

const THIRD = q => (['min', 'm7', 'dim', 'dim7', 'm7b5'].includes(q) ? 3 : q === 'sus4' ? 5 : q === 'sus2' ? 2 : 4);
const FIFTH = q => (['dim', 'dim7', 'm7b5'].includes(q) ? 6 : q === 'aug' ? 8 : 7);
const SEVENTH = q => (q === 'maj7' ? 11 : q === 'dim7' ? 9 : 10);

/** The bass root for a chord, between E1 (28) and D♯2 (39). */
export const bassRoot = rootPc => 28 + mod12(rootPc - 4);

/** MIDI notes for one bar of a bass pattern over a chord, leading to the next chord. */
export function bassBar(pattern, chord, next = chord) {
  const R = bassRoot(chord.rootPc);
  const N = bassRoot(next.rootPc);
  return BASS[pattern].map(([step, tok, len]) => {
    let midi;
    switch (tok) {
      case 'R': midi = R; break;
      case '3': midi = R + THIRD(chord.quality); break;
      case '5': midi = R + FIFTH(chord.quality); break;
      case '6': midi = R + 9; break;
      case 'b7': midi = R + SEVENTH(chord.quality); break;
      case '8': midi = R + 12; break;
      case 'A': {
        // A half step into the next root, from whichever side is closer to where we are.
        if (next.rootPc === chord.rootPc) { midi = R + FIFTH(chord.quality); break; }
        const below = N - 1, above = N + 1;
        midi = Math.abs(below - R) <= Math.abs(above - R) ? below : above;
        break;
      }
      default: midi = R;
    }
    return { step, midi, len };
  });
}

// ---------- sounds ----------

let noise = null;
function noiseBuffer(ctx) {
  if (!noise) {
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noise;
}

function env(ctx, dest, t, peak, decay) {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + 0.003);
  g.gain.exponentialRampToValueAtTime(0.0001, t + decay);
  g.connect(dest);
  return g;
}

function noiseHit(ctx, dest, t, { type = 'highpass', freq = 7000, q = 0.7, peak = 0.3, decay = 0.05 }) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx);
  const f = ctx.createBiquadFilter();
  f.type = type; f.frequency.value = freq; f.Q.value = q;
  src.connect(f);
  f.connect(env(ctx, dest, t, peak, decay));
  src.start(t, Math.random() * 0.5, decay + 0.05);
}

export const DRUM_SOUNDS = {
  kick(ctx, dest, t, vel = 1) {
    const o = ctx.createOscillator();
    o.frequency.setValueAtTime(150, t);
    o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    o.connect(env(ctx, dest, t, 0.9 * vel, 0.35));
    o.start(t); o.stop(t + 0.4);
  },
  snare(ctx, dest, t, vel = 1) {
    noiseHit(ctx, dest, t, { type: 'highpass', freq: 1400, peak: 0.45 * vel, decay: 0.17 });
    const o = ctx.createOscillator();
    o.type = 'triangle';
    o.frequency.setValueAtTime(200, t);
    o.frequency.exponentialRampToValueAtTime(160, t + 0.08);
    o.connect(env(ctx, dest, t, 0.35 * vel, 0.1));
    o.start(t); o.stop(t + 0.12);
  },
  rim(ctx, dest, t, vel = 1) {
    noiseHit(ctx, dest, t, { type: 'bandpass', freq: 2000, q: 4, peak: 0.5 * vel, decay: 0.04 });
  },
  hat(ctx, dest, t, vel = 1) { noiseHit(ctx, dest, t, { freq: 7500, peak: 0.16 * vel, decay: 0.045 }); },
  pedal(ctx, dest, t, vel = 1) { noiseHit(ctx, dest, t, { freq: 6000, peak: 0.1 * vel, decay: 0.06 }); },
  ride(ctx, dest, t, vel = 1) { noiseHit(ctx, dest, t, { type: 'bandpass', freq: 5200, q: 1.2, peak: 0.13 * vel, decay: 0.5 }); },
  crash(ctx, dest, t, vel = 1) { noiseHit(ctx, dest, t, { freq: 4500, peak: 0.22 * vel, decay: 1.2 }); },
  sticks(ctx, dest, t, vel = 1) { noiseHit(ctx, dest, t, { type: 'bandpass', freq: 3200, q: 6, peak: 0.55 * vel, decay: 0.03 }); },
};

/** A round synth bass: saw + sine through a closing low-pass filter. */
export function bassNote(ctx, dest, midi, t, dur, vel = 1) {
  const f = midiToFreq(midi);
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.Q.value = 2;
  lp.frequency.setValueAtTime(1000, t);
  lp.frequency.exponentialRampToValueAtTime(260, t + 0.18);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.2 * vel, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.11 * vel, t + 0.2);
  g.gain.setValueAtTime(0.11 * vel, t + Math.max(0.02, dur - 0.04));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.05);
  const saw = ctx.createOscillator(); saw.type = 'sawtooth'; saw.frequency.value = f;
  const sub = ctx.createOscillator(); sub.type = 'sine'; sub.frequency.value = f;
  const sg = ctx.createGain(); sg.gain.value = 0.8;
  saw.connect(lp); sub.connect(sg); sg.connect(g); lp.connect(g); g.connect(dest);
  [saw, sub].forEach(o => { o.start(t); o.stop(t + dur + 0.1); });
}

// ---------- the band ----------

export class Band {
  /**
   * song: { bars: [{ rootPc, quality }], drums, bass, strum, swing }
   * voicing(bar, loop) → MIDI notes for the guitar (only needed when the guitar plays).
   */
  constructor() {
    this.bpm = 90;
    this.song = null;
    this.voicing = null;
    this.parts = { drums: true, bass: true, guitar: true };
    this.volume = { drums: 0.8, bass: 0.8, guitar: 0.7 };
    this.countIn = true;
    this.onBar = null;   // ({ bar, loop, time }) on time; bar -1 is the count-in
    this.onBeat = null;  // ({ bar, loop, beat, time }) on time
    this.running = false;
    this.timer = null;
    this.buses = null;
  }

  get spb() { return 60 / this.bpm; }

  setPart(part, on) {
    this.parts[part] = on;
    this.applyVolume(part);
  }

  setVolume(part, v) {
    this.volume[part] = v;
    this.applyVolume(part);
  }

  applyVolume(part) {
    if (!this.buses) return;
    const g = this.buses[part].gain;
    g.setTargetAtTime(this.parts[part] ? this.volume[part] : 0, getCtx().currentTime, 0.03);
  }

  async start() {
    const ctx = await resumeCtx();
    if (!this.buses) {
      this.buses = {};
      for (const p of ['drums', 'bass', 'guitar']) {
        this.buses[p] = ctx.createGain();
        this.buses[p].connect(getOut());
      }
    }
    ['drums', 'bass', 'guitar'].forEach(p => this.applyVolume(p));
    this.running = true;
    this.bar = this.countIn ? -1 : 0;
    this.loop = 0;
    this.step = 0;
    this.barStart = ctx.currentTime + 0.1;
    clearInterval(this.timer);
    this.timer = setInterval(() => this.schedule(), 25);
    this.schedule();
  }

  stop() {
    this.running = false;
    clearInterval(this.timer);
    this.timer = null;
    if (this.buses) {
      const now = getCtx().currentTime;
      // Fade out what is already scheduled, then restore the levels for next time.
      for (const p of Object.keys(this.buses)) {
        const g = this.buses[p].gain;
        g.cancelScheduledValues(now);
        g.setTargetAtTime(0, now, 0.02);
      }
    }
  }

  later(fn, time) {
    const delay = Math.max(0, (time - getCtx().currentTime) * 1000);
    setTimeout(() => this.running && fn(), delay);
  }

  schedule() {
    const ctx = getCtx();
    if (!this.running || !this.song) return;
    if (this.barStart + stepTime(this.step, this.spb, this.song.swing) < ctx.currentTime - 0.2) {
      this.barStart = ctx.currentTime + 0.05 - stepTime(this.step, this.spb, this.song.swing); // tab was asleep
    }
    for (;;) {
      const t = this.barStart + stepTime(this.step, this.spb, this.song.swing);
      if (t >= ctx.currentTime + 0.12) break;
      this.play(this.bar, this.loop, this.step, t);
      this.step++;
      if (this.step >= 16) {
        this.step = 0;
        this.barStart += 4 * this.spb;
        this.bar++;
        if (this.bar >= this.song.bars.length) { this.bar = 0; this.loop++; }
      }
    }
  }

  play(bar, loop, step, t) {
    const ctx = getCtx();
    const { drums, bass, guitar } = this.buses;
    if (step % 4 === 0 && this.onBeat) { const info = { bar, loop, beat: step / 4, time: t }; this.later(() => this.onBeat(info), t); }
    if (step === 0 && this.onBar) { const info = { bar, loop, time: t }; this.later(() => this.onBar(info), t); }

    if (bar < 0) { // count-in: four sticks
      if (step % 4 === 0) DRUM_SOUNDS.sticks(ctx, getOut(), t, step === 0 ? 0.8 : 0.55); // heard even with the drums off
      return;
    }
    const s = this.song;
    const chord = s.bars[bar];
    const next = s.bars[(bar + 1) % s.bars.length];

    const kit = DRUMS[s.drums];
    for (const part of ['kick', 'snare', 'rim', 'hat', 'ride', 'pedal']) {
      const pat = kit[part];
      if (!pat) continue;
      const c = pat[step];
      if (c === 'x') DRUM_SOUNDS[part](ctx, drums, t, 1);
      else if (c === 'o') DRUM_SOUNDS[part](ctx, drums, t, 0.35);
    }
    if (kit.crash && step === 0 && bar === 0) DRUM_SOUNDS.crash(ctx, drums, t, 1);

    for (const n of bassBar(s.bass, chord, next)) {
      if (n.step !== step) continue;
      const end = this.barStart + stepTime(Math.min(16, n.step + n.len), this.spb, s.swing);
      bassNote(ctx, bass, n.midi, t, Math.max(0.08, end - t - 0.02));
    }

    const c = STRUMS[s.strum][step];
    if (c !== '.' && this.voicing) {
      const midis = this.voicing(bar, loop);
      if (midis?.length) {
        const short = c === 'd';
        strum(midis, { when: t, dest: guitar, gain: short ? 0.2 : c === 'U' ? 0.16 : 0.22, up: c === 'U', gap: c === 'U' ? 0.012 : 0.016, dur: short ? 0.12 : this.spb * 1.6 });
      }
    }
  }
}

// ---------- grooves ----------

/**
 * Play-alongs: an original groove over a common chord pattern. romans are one chord a bar.
 * zone: where the chords sit on the neck by default.
 */
export const GROOVES = [
  { id: 'sunny', name: 'Sunny pop', kid: 'Bright and bouncy. The four most famous pop chords.', mode: 'major', key: 7, bpm: 92,
    romans: ['I', 'V', 'vi', 'IV'], drums: 'pop', bass: 'pop', strum: 'pop', swing: 0.5, level: 1 },
  { id: 'slow', name: 'Slow dance', kid: 'Gentle and sweet, like an old song on the radio.', mode: 'major', key: 0, bpm: 72,
    romans: ['I', 'vi', 'IV', 'V'], drums: 'ballad', bass: 'ballad', strum: 'ballad', swing: 0.5, level: 1 },
  { id: 'rock', name: 'Big rock', kid: 'Loud and strong. Down-strums all the way.', mode: 'major', key: 2, bpm: 116,
    romans: ['I', '♭VII', 'IV', 'I'], drums: 'rock', bass: 'eights', strum: 'rock', swing: 0.5, level: 2 },
  { id: 'shuffle', name: 'Shuffle blues', kid: 'A 12-bar blues with a bouncy swing. Three chords, all 7s.', mode: 'major', key: 9, bpm: 104,
    romans: ['I7', 'I7', 'I7', 'I7', 'IV7', 'IV7', 'I7', 'I7', 'V7', 'IV7', 'I7', 'V7'], drums: 'shuffle', bass: 'boogie', strum: 'shuffle', swing: 0.67, level: 2 },
  { id: 'funk', name: 'Funky friday', kid: 'Short, choppy strums. Stay on the beat!', mode: 'minor', key: 4, bpm: 98,
    romans: ['i7', 'i7', 'IV7', 'IV7'], drums: 'funk', bass: 'funk', strum: 'funk', swing: 0.5, level: 3 },
  { id: 'jazz', name: 'Jazz cafe', kid: 'Smooth seventh chords and a walking bass. Change chords every bar.', mode: 'major', key: 0, bpm: 112,
    romans: ['ii7', 'V7', 'Imaj7', 'Imaj7'], drums: 'jazz', bass: 'walk', strum: 'jazz', swing: 0.64, level: 3 },
];

export const grooveById = id => GROOVES.find(g => g.id === id);
