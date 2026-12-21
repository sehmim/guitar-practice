// One AudioContext for the whole app: mic, metronome, synth and effects share its clock.

let ctx = null;
let master = null;

export function getCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC({ latencyHint: 'interactive' });
  }
  return ctx;
}

export async function resumeCtx() {
  const c = getCtx();
  if (c.state === 'suspended') { try { await c.resume(); } catch { /* needs a user gesture */ } }
  return c;
}

/** Master output with a gentle limiter so demos never clip. */
export function getOut() {
  const c = getCtx();
  if (!master) {
    const limiter = c.createDynamicsCompressor();
    limiter.threshold.value = -6;
    limiter.knee.value = 6;
    limiter.ratio.value = 12;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.15;
    master = c.createGain();
    master.gain.value = 0.9;
    master.connect(limiter);
    limiter.connect(c.destination);
  }
  return master;
}

// ---------- microphone ----------
// Ref-counted: every drill calls openMic() and closeMic(); the tracks stop when the last one leaves.

let mic = null; // { stream, source, analyser, raw, users }
let micPromise = null;

const RAW = { echoCancellation: false, noiseSuppression: false, autoGainControl: false };

export async function openMic() {
  if (mic) { mic.users++; return mic; }
  if (micPromise) { const m = await micPromise; m.users++; return m; }
  micPromise = (async () => {
    const c = await resumeCtx();
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { ...RAW, channelCount: 1 } });
    } catch (e) {
      micPromise = null;
      throw e;
    }
    const track = stream.getAudioTracks()[0];
    const settings = track?.getSettings?.() || {};
    // Some browsers ignore the request; tell the user when guitar tone is being "cleaned up".
    const raw = settings.echoCancellation !== true && settings.noiseSuppression !== true && settings.autoGainControl !== true;
    const source = c.createMediaStreamSource(stream);
    const analyser = c.createAnalyser();
    analyser.fftSize = 8192;
    analyser.smoothingTimeConstant = 0;
    source.connect(analyser);
    mic = { stream, source, analyser, raw, users: 0 };
    micPromise = null;
    return mic;
  })();
  const m = await micPromise;
  m.users++;
  return m;
}

export function closeMic() {
  if (!mic) return;
  mic.users--;
  if (mic.users > 0) return;
  try { mic.source.disconnect(); } catch { /* already gone */ }
  mic.stream.getTracks().forEach(t => t.stop());
  mic = null;
}

export function micIsOpen() { return !!mic; }

export function rms(buf) {
  let s = 0;
  for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
  return Math.sqrt(s / buf.length);
}
