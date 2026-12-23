import { useEffect, useRef, useState, useCallback } from 'react';
import { openMic, closeMic, getCtx } from './audio/engine';
import { yin, NoteTracker } from './audio/pitch';
import { computeChroma, ChromaWindow } from './audio/chroma';
import { freqToNote } from './theory/notes';
import { rms } from './audio/engine';

/** Keep the screen awake while active (Screen Wake Lock API). */
export function useWakeLock(active) {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return;
    let lock = null;
    let dead = false;
    const get = async () => {
      try { lock = await navigator.wakeLock.request('screen'); } catch { /* not allowed now */ }
      if (dead && lock) lock.release();
    };
    get();
    const onVis = () => { if (document.visibilityState === 'visible') get(); };
    document.addEventListener('visibilitychange', onVis);
    return () => { dead = true; document.removeEventListener('visibilitychange', onVis); if (lock) lock.release().catch(() => {}); };
  }, [active]);
}

/**
 * Hands-free keys. Bluetooth page-turner pedals send these keys.
 * onGood: Space, →, PageDown. onBad: ←, PageUp.
 */
export function usePedalKeys({ onGood, onBad, enabled = true }) {
  const ref = useRef({ onGood, onBad });
  ref.current = { onGood, onBad };
  useEffect(() => {
    if (!enabled) return;
    const h = e => {
      const tag = e.target?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
      if ([' ', 'ArrowRight', 'PageDown'].includes(e.key)) { e.preventDefault(); ref.current.onGood?.(); }
      if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); ref.current.onBad?.(); }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [enabled]);
}

/** Opens the mic while `active`; closes and stops the tracks when done. */
export function useMic(active) {
  const [status, setStatus] = useState('off'); // off | asking | on | blocked
  const [raw, setRaw] = useState(true);
  const micRef = useRef(null);
  useEffect(() => {
    if (!active) return;
    let gone = false;
    setStatus('asking');
    openMic()
      .then(m => {
        if (gone) { closeMic(); return; }
        micRef.current = m;
        setRaw(m.raw);
        setStatus('on');
      })
      .catch(() => { if (!gone) setStatus('blocked'); });
    return () => {
      gone = true;
      if (micRef.current) { micRef.current = null; closeMic(); }
      setStatus('off');
    };
  }, [active]);
  return { status, raw, micRef };
}

/**
 * Single-note pitch from the mic, analysed off the React render path.
 * Calls onNote({ midi, pc, cents, freq }) for each newly held note, and onFrame(reading | null, now)
 * on every animation frame; returns the live reading (state updates at most ~12 times a second).
 */
export function usePitch(active, { onNote, onFrame, holdMs = 90, minRms = 0.008 } = {}) {
  const { status, raw, micRef } = useMic(active);
  const [reading, setReading] = useState(null);
  const cb = useRef(onNote);
  cb.current = onNote;
  const frameCb = useRef(onFrame);
  frameCb.current = onFrame;
  useEffect(() => {
    if (status !== 'on') return;
    const analyser = micRef.current.analyser;
    const buf = new Float32Array(4096);
    const tracker = new NoteTracker({ holdMs });
    let raf, lastUi = 0, lastKey = '';
    const loop = () => {
      raf = requestAnimationFrame(loop);
      analyser.getFloatTimeDomainData(buf);
      const now = performance.now();
      let r = null;
      if (rms(buf) >= minRms) {
        const p = yin(buf, getCtx().sampleRate);
        if (p && p.clarity > 0.85) r = { ...freqToNote(p.freq), freq: p.freq };
      }
      frameCb.current?.(r, now);
      const held = tracker.push(r ? r.midi : null, now);
      if (held?.fresh) cb.current?.({ ...r, midi: held.midi });
      const key = r ? `${r.midi}:${Math.round(r.cents / 3)}` : '';
      if (now - lastUi > 80 && key !== lastKey) { lastUi = now; lastKey = key; setReading(r); }
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, [status, holdMs, minRms, micRef]);
  return { status, raw, reading };
}

/**
 * Chord chroma from the mic. Calls onFrame(meanChroma, level) about 20 times a second,
 * with a ~300 ms window. Cheap for React: no state updates here.
 */
export function useChroma(active, onFrame, { minRms = 0.01 } = {}) {
  const { status, raw, micRef } = useMic(active);
  const cb = useRef(onFrame);
  cb.current = onFrame;
  useEffect(() => {
    if (status !== 'on') return;
    const analyser = micRef.current.analyser;
    const time = new Float32Array(2048);
    const freq = new Float32Array(analyser.frequencyBinCount);
    const win = new ChromaWindow(6);
    const id = setInterval(() => {
      analyser.getFloatTimeDomainData(time);
      const level = rms(time);
      if (level < minRms) { win.clear(); cb.current?.(null, level); return; }
      analyser.getFloatFrequencyData(freq);
      win.push(computeChroma(freq, getCtx().sampleRate, analyser.fftSize));
      cb.current?.(win.full ? win.mean() : null, level);
    }, 50);
    return () => clearInterval(id);
  }, [status, minRms, micRef]);
  return { status, raw };
}

/** A countdown/stopwatch in seconds that can pause. */
export function useClock(running) {
  const [ms, setMs] = useState(0);
  const base = useRef(0);
  const start = useRef(0);
  useEffect(() => {
    if (!running) return;
    start.current = performance.now();
    const id = setInterval(() => setMs(base.current + performance.now() - start.current), 200);
    return () => { clearInterval(id); base.current += performance.now() - start.current; };
  }, [running]);
  const reset = useCallback(() => { base.current = 0; start.current = performance.now(); setMs(0); }, []);
  return [ms, reset];
}

export function useLatest(value) {
  const r = useRef(value);
  r.current = value;
  return r;
}
