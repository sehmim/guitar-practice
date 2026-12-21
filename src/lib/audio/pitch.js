// YIN pitch detection for single notes (tuner, note finder, ear drills).
// de Cheveigné & Kawahara (2002): difference function, cumulative mean normalisation,
// absolute threshold, parabolic interpolation.

export function yin(buf, sampleRate, { threshold = 0.12, minFreq = 60, maxFreq = 1400 } = {}) {
  const half = Math.floor(buf.length / 2);
  const tauMin = Math.max(2, Math.floor(sampleRate / maxFreq));
  const tauMax = Math.min(half - 1, Math.ceil(sampleRate / minFreq));
  if (tauMax <= tauMin) return null;

  const d = new Float32Array(tauMax + 1);
  for (let tau = 1; tau <= tauMax; tau++) {
    let sum = 0;
    for (let i = 0; i < half; i++) {
      const delta = buf[i] - buf[i + tau];
      sum += delta * delta;
    }
    d[tau] = sum;
  }
  // Cumulative mean normalised difference.
  const cmnd = new Float32Array(tauMax + 1);
  cmnd[0] = 1;
  let running = 0;
  for (let tau = 1; tau <= tauMax; tau++) {
    running += d[tau];
    cmnd[tau] = running > 0 ? (d[tau] * tau) / running : 1;
  }

  let tau = -1;
  for (let t = tauMin; t <= tauMax; t++) {
    if (cmnd[t] < threshold) {
      while (t + 1 <= tauMax && cmnd[t + 1] < cmnd[t]) t++;
      tau = t;
      break;
    }
  }
  if (tau < 0) return null;

  // Parabolic interpolation around the dip.
  let better = tau;
  if (tau > 1 && tau < tauMax) {
    const a = cmnd[tau - 1], b = cmnd[tau], c = cmnd[tau + 1];
    const denom = a + c - 2 * b;
    if (denom !== 0) better = tau + (a - c) / (2 * denom);
  }
  return { freq: sampleRate / better, clarity: 1 - cmnd[tau] };
}

/**
 * Follows a stream of pitch readings and reports a note only once it has been steady.
 * Feed it { midi, at } readings (or null for silence); it returns a held note or null.
 */
export class NoteTracker {
  constructor({ holdMs = 90 } = {}) {
    this.holdMs = holdMs;
    this.candidate = null;
    this.since = 0;
    this.current = null;
  }
  /** Returns { midi, fresh } while a note is held (fresh on its first report), else null. */
  push(midi, at) {
    if (midi == null) {
      this.candidate = null;
      this.current = null;
      return null;
    }
    if (this.candidate !== midi) {
      this.candidate = midi;
      this.since = at;
    } else if (at - this.since >= this.holdMs && this.current !== midi) {
      this.current = midi;
      return { midi, fresh: true };
    }
    return this.current == null ? null : { midi: this.current, fresh: false };
  }
}
