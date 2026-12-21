// Guitar pedals and an amp, built from plain Web Audio nodes.
// Every knob runs 0–10, and 5 is "12 o'clock" (the middle).

const lerp = (a, b, t) => a + (b - a) * t;
const db = d => Math.pow(10, d / 20);

export function shaperCurve(amount, kind = 'soft') {
  const n = 2048;
  const curve = new Float32Array(n);
  const k = Math.max(0.01, amount);
  const norm = Math.tanh(k);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / (n - 1) - 1;
    let y;
    if (kind === 'hard') y = Math.max(-1, Math.min(1, x * k * 0.5)) * 0.9 + 0.1 * Math.tanh(x * k) ;
    else if (kind === 'fuzz') {
      const a = x * k;
      y = a > 0 ? Math.min(1, a) : Math.max(-0.6, a * 0.8); // lopsided, buzzy
    } else y = Math.tanh(k * x) / norm;
    curve[i] = y;
  }
  return curve;
}

export function impulse(ctx, seconds = 2, decay = 3) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
  }
  return buf;
}

function lfo(ctx, rate, depth, target) {
  const o = ctx.createOscillator();
  o.frequency.value = rate;
  const g = ctx.createGain();
  g.gain.value = depth;
  o.connect(g);
  g.connect(target);
  o.start();
  return { osc: o, depth: g };
}

/** Wet/dry mixer: input → dry → output, input → (effect) → wet → output. */
function mixer(ctx) {
  const input = ctx.createGain(), output = ctx.createGain(), dry = ctx.createGain(), wet = ctx.createGain();
  input.connect(dry); dry.connect(output); wet.connect(output);
  return { input, output, dry, wet, setMix(v) { const t = v / 10; dry.gain.value = Math.cos(t * Math.PI / 2) ** 0.6; wet.gain.value = Math.sin(t * Math.PI / 2); } };
}

const BUILDERS = {
  tuner(ctx) {
    // Real tuner pedals mute you while they are on, so you can tune quietly.
    const g = ctx.createGain();
    g.gain.value = 0;
    return { input: g, output: g, set() {} };
  },

  compressor(ctx) {
    const input = ctx.createGain();
    const comp = ctx.createDynamicsCompressor();
    comp.attack.value = 0.005; comp.release.value = 0.2; comp.knee.value = 10;
    const level = ctx.createGain();
    input.connect(comp); comp.connect(level);
    return {
      input, output: level,
      set(p, v) {
        if (p === 'squeeze') { comp.threshold.value = lerp(-8, -50, v / 10); comp.ratio.value = lerp(2, 16, v / 10); }
        if (p === 'level') level.gain.value = db(lerp(-6, 18, v / 10));
      },
    };
  },

  boost(ctx) {
    const g = ctx.createGain();
    return { input: g, output: g, set(p, v) { if (p === 'level') g.gain.value = db(lerp(0, 18, v / 10)); } };
  },

  overdrive(ctx) {
    const input = ctx.createGain();
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 180;
    const hump = ctx.createBiquadFilter(); hump.type = 'peaking'; hump.frequency.value = 720; hump.Q.value = 0.8; hump.gain.value = 7;
    const pre = ctx.createGain();
    const sh = ctx.createWaveShaper(); sh.oversample = '4x';
    const tone = ctx.createBiquadFilter(); tone.type = 'lowpass';
    const level = ctx.createGain();
    input.connect(hp); hp.connect(hump); hump.connect(pre); pre.connect(sh); sh.connect(tone); tone.connect(level);
    return {
      input, output: level,
      set(p, v) {
        if (p === 'drive') { pre.gain.value = lerp(1, 12, v / 10); sh.curve = shaperCurve(lerp(1.2, 6, v / 10), 'soft'); }
        if (p === 'tone') tone.frequency.value = lerp(1200, 7000, v / 10);
        if (p === 'level') level.gain.value = db(lerp(-14, 2, v / 10));
      },
    };
  },

  distortion(ctx) {
    const input = ctx.createGain();
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 90;
    const pre = ctx.createGain();
    const sh = ctx.createWaveShaper(); sh.oversample = '4x';
    const tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.Q.value = 0.8;
    const level = ctx.createGain();
    input.connect(hp); hp.connect(pre); pre.connect(sh); sh.connect(tone); tone.connect(level);
    return {
      input, output: level,
      set(p, v) {
        if (p === 'gain') { pre.gain.value = lerp(4, 40, v / 10); sh.curve = shaperCurve(lerp(4, 30, v / 10), 'hard'); }
        if (p === 'tone') tone.frequency.value = lerp(1500, 6500, v / 10);
        if (p === 'level') level.gain.value = db(lerp(-22, -4, v / 10));
      },
    };
  },

  fuzz(ctx) {
    const input = ctx.createGain();
    const pre = ctx.createGain();
    const sh = ctx.createWaveShaper(); sh.oversample = '2x';
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200;
    const level = ctx.createGain();
    input.connect(pre); pre.connect(sh); sh.connect(lp); lp.connect(level);
    return {
      input, output: level,
      set(p, v) {
        if (p === 'fuzz') { pre.gain.value = lerp(10, 80, v / 10); sh.curve = shaperCurve(lerp(10, 60, v / 10), 'fuzz'); }
        if (p === 'level') level.gain.value = db(lerp(-24, -6, v / 10));
      },
    };
  },

  wah(ctx) {
    const input = ctx.createGain();
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 9;
    const out = ctx.createGain(); out.gain.value = 0.9;
    input.connect(f); f.connect(out);
    const center = ctx.createConstantSource(); center.offset.value = 900; center.connect(f.frequency); center.start();
    f.frequency.value = 0;
    const l = lfo(ctx, 1.5, 700, f.frequency);
    let speed = 5, pos = 5;
    const apply = () => {
      if (speed <= 0.05) { l.depth.gain.value = 0; center.offset.value = lerp(350, 2400, pos / 10); }
      else { l.osc.frequency.value = lerp(0.3, 6, speed / 10); l.depth.gain.value = 850; center.offset.value = 1250; }
    };
    return {
      input, output: out,
      set(p, v) { if (p === 'speed') speed = v; if (p === 'foot') pos = v; apply(); },
      dispose() { l.osc.stop(); center.stop(); },
    };
  },

  eq(ctx) {
    const input = ctx.createGain();
    const lo = ctx.createBiquadFilter(); lo.type = 'lowshelf'; lo.frequency.value = 200;
    const mid = ctx.createBiquadFilter(); mid.type = 'peaking'; mid.frequency.value = 800; mid.Q.value = 0.9;
    const hi = ctx.createBiquadFilter(); hi.type = 'highshelf'; hi.frequency.value = 3000;
    input.connect(lo); lo.connect(mid); mid.connect(hi);
    return {
      input, output: hi,
      set(p, v) {
        const g = (v - 5) * 2.4;
        if (p === 'low') lo.gain.value = g;
        if (p === 'mid') mid.gain.value = g;
        if (p === 'high') hi.gain.value = g;
      },
    };
  },

  chorus(ctx) {
    const m = mixer(ctx);
    const d = ctx.createDelay(0.1); d.delayTime.value = 0.022;
    m.input.connect(d); d.connect(m.wet);
    const l = lfo(ctx, 0.8, 0.003, d.delayTime);
    return {
      input: m.input, output: m.output,
      set(p, v) {
        if (p === 'speed') l.osc.frequency.value = lerp(0.1, 4, v / 10);
        if (p === 'depth') l.depth.gain.value = lerp(0.0005, 0.007, v / 10);
        if (p === 'mix') m.setMix(v);
      },
      dispose() { l.osc.stop(); },
    };
  },

  phaser(ctx) {
    const m = mixer(ctx);
    const stages = [0, 1, 2, 3].map(() => { const a = ctx.createBiquadFilter(); a.type = 'allpass'; a.Q.value = 0.6; a.frequency.value = 0; return a; });
    m.input.connect(stages[0]);
    for (let i = 0; i < 3; i++) stages[i].connect(stages[i + 1]);
    stages[3].connect(m.wet);
    const center = ctx.createConstantSource(); center.offset.value = 900; center.start();
    const l = lfo(ctx, 0.5, 600, center.offset);
    stages.forEach(s => center.connect(s.frequency));
    m.setMix(5);
    return {
      input: m.input, output: m.output,
      set(p, v) {
        if (p === 'speed') l.osc.frequency.value = lerp(0.08, 3, v / 10);
        if (p === 'depth') l.depth.gain.value = lerp(100, 800, v / 10);
      },
      dispose() { l.osc.stop(); center.stop(); },
    };
  },

  flanger(ctx) {
    const m = mixer(ctx);
    const d = ctx.createDelay(0.05); d.delayTime.value = 0.004;
    const fb = ctx.createGain();
    m.input.connect(d); d.connect(m.wet); d.connect(fb); fb.connect(d);
    const l = lfo(ctx, 0.25, 0.003, d.delayTime);
    m.setMix(5);
    return {
      input: m.input, output: m.output,
      set(p, v) {
        if (p === 'speed') l.osc.frequency.value = lerp(0.05, 2, v / 10);
        if (p === 'depth') l.depth.gain.value = lerp(0.0005, 0.0035, v / 10);
        if (p === 'whoosh') fb.gain.value = lerp(0, 0.85, v / 10);
      },
      dispose() { l.osc.stop(); },
    };
  },

  tremolo(ctx) {
    const g = ctx.createGain();
    const l = lfo(ctx, 5, 0.4, g.gain);
    let depth = 5;
    return {
      input: g, output: g,
      set(p, v) {
        if (p === 'speed') l.osc.frequency.value = lerp(1, 12, v / 10);
        if (p === 'depth') depth = v;
        const d = depth / 10 * 0.5;
        g.gain.value = 1 - d; l.depth.gain.value = d;
      },
      dispose() { l.osc.stop(); },
    };
  },

  delay(ctx) {
    const m = mixer(ctx);
    const d = ctx.createDelay(2);
    const fb = ctx.createGain();
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3800;
    m.input.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(m.wet);
    return {
      input: m.input, output: m.output,
      set(p, v) {
        if (p === 'time') d.delayTime.value = lerp(0.06, 0.8, v / 10);
        if (p === 'repeats') fb.gain.value = lerp(0, 0.8, v / 10);
        if (p === 'mix') m.setMix(v);
      },
    };
  },

  reverb(ctx) {
    const m = mixer(ctx);
    const conv = ctx.createConvolver();
    m.input.connect(conv); conv.connect(m.wet);
    let lastSize = -1;
    return {
      input: m.input, output: m.output,
      set(p, v) {
        if (p === 'size' && Math.round(v) !== lastSize) { lastSize = Math.round(v); conv.buffer = impulse(ctx, lerp(0.5, 5, v / 10), lerp(4, 2, v / 10)); }
        if (p === 'mix') m.setMix(v);
      },
    };
  },

  volume(ctx) {
    const g = ctx.createGain();
    return { input: g, output: g, set(p, v) { if (p === 'level') g.gain.value = (v / 10) ** 2; } };
  },
};

export function makePedal(ctx, id, values) {
  const p = BUILDERS[id](ctx);
  Object.entries(values || {}).forEach(([k, v]) => p.set(k, v));
  return p;
}

// ---------- amp ----------

export const AMP_KNOBS = ['gain', 'bass', 'mid', 'treble', 'presence', 'reverb', 'volume'];

export function makeAmp(ctx) {
  const input = ctx.createGain();
  const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 70;
  const pre = ctx.createGain();
  const sh = ctx.createWaveShaper(); sh.oversample = '4x';
  const post = ctx.createGain();
  const bass = ctx.createBiquadFilter(); bass.type = 'lowshelf'; bass.frequency.value = 140;
  const mid = ctx.createBiquadFilter(); mid.type = 'peaking'; mid.frequency.value = 700; mid.Q.value = 0.7;
  const treble = ctx.createBiquadFilter(); treble.type = 'highshelf'; treble.frequency.value = 2600;
  const presence = ctx.createBiquadFilter(); presence.type = 'highshelf'; presence.frequency.value = 5200;
  // Speaker cabinet: guitar speakers roll off the very low and very high.
  const cabLo = ctx.createBiquadFilter(); cabLo.type = 'highpass'; cabLo.frequency.value = 80;
  const cabHi = ctx.createBiquadFilter(); cabHi.type = 'lowpass'; cabHi.frequency.value = 5600; cabHi.Q.value = 0.8;
  const vol = ctx.createGain();
  const verb = ctx.createConvolver(); verb.buffer = impulse(ctx, 1.8, 3);
  const verbGain = ctx.createGain();
  const output = ctx.createGain();
  input.connect(hp); hp.connect(pre); pre.connect(sh); sh.connect(post); post.connect(bass);
  bass.connect(mid); mid.connect(treble); treble.connect(presence); presence.connect(cabLo); cabLo.connect(cabHi);
  cabHi.connect(vol); vol.connect(output); vol.connect(verb); verb.connect(verbGain); verbGain.connect(output);
  const values = {};
  const amp = {
    input, output, values,
    set(k, v) {
      values[k] = v;
      const t = v / 10;
      if (k === 'gain') {
        const drive = lerp(0.6, 40, t * t);
        pre.gain.value = 1;
        sh.curve = shaperCurve(drive, 'soft');
        post.gain.value = db(lerp(-2, -12, t));
      }
      if (k === 'bass') bass.gain.value = (v - 5) * 2.6;
      if (k === 'mid') mid.gain.value = (v - 5) * 2.6;
      if (k === 'treble') treble.gain.value = (v - 5) * 2.6;
      if (k === 'presence') presence.gain.value = (v - 5) * 1.8;
      if (k === 'reverb') verbGain.gain.value = t * 0.7;
      if (k === 'volume') vol.gain.value = lerp(0, 1.3, t) ** 1.5;
    },
  };
  AMP_KNOBS.forEach(k => amp.set(k, 5));
  amp.set('reverb', 2);
  return amp;
}
