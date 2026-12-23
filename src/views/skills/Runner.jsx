import { useEffect, useRef, useState } from 'react';
import { Play, Square, Volume2, ChevronLeft, ChevronRight, RotateCcw, Trophy, Check } from 'lucide-react';
import { TECH, fretWindow } from '../../lib/guitar/exercises';
import { Metronome } from '../../lib/audio/metronome';
import { playSequence } from '../../lib/audio/synth';
import { usePitch, useWakeLock, usePedalKeys, useLatest } from '../../lib/hooks';
import { useStore, saveBest, logSession, markBlockDone } from '../../lib/practice/store';
import { useSettings } from '../../lib/settings';
import { pcName, mod12 } from '../../lib/theory/notes';
import { stringNumber } from '../../lib/guitar/tuning';
import Fretboard from '../../components/Fretboard';
import { Card, Panel, Button, SecButton, Segmented, Choice, Toggle, Stepper, MicStatus, Badge, cx } from '../../components/ui';
import { tuningOf } from '../neck/neckUtil';

const COL = 30;

/** A strip of guitar tab: one line per string, the fret number on its string. */
function TabStrip({ notes, idx, tuning, pref }) {
  const box = useRef(null);
  const W = 30 + notes.length * COL;
  const top = 16, gap = 15;
  const y = s => top + (5 - s) * gap;
  useEffect(() => {
    const el = box.current;
    if (!el || idx < 0) return;
    el.scrollTo({ left: Math.max(0, 30 + idx * COL - el.clientWidth / 3), behavior: 'smooth' });
  }, [idx]);
  return (
    <div ref={box} className="overflow-x-auto rounded-inset bg-surface px-1 py-1 [scrollbar-width:thin] dark:bg-tile" aria-label="Tab of the exercise">
      <svg width={W} height={top + gap * 5 + 12} className="block" aria-hidden>
        {[0, 1, 2, 3, 4, 5].map(s => (
          <g key={s}>
            <text x={6} y={y(s) + 4} fontSize="10" fontWeight="700" fill="var(--sub)">{pcName(mod12(tuning[s]), pref).slice(0, 2)}</text>
            <line x1={24} x2={W - 4} y1={y(s)} y2={y(s)} stroke="var(--rule)" strokeWidth="1" />
          </g>
        ))}
        {notes.map((n, i) => {
          const x = 30 + i * COL + COL / 2;
          const cur = i === idx;
          return (
            <g key={i} opacity={idx >= 0 && i < idx ? 0.4 : 1}>
              {TECH[n.tech]?.mark && <text x={x} y={10} textAnchor="middle" fontSize="11" fontWeight="800" fill="var(--sub)">{TECH[n.tech].mark}</text>}
              {cur && <rect x={x - 12} y={y(n.s) - 9} width={24} height={18} rx={9} fill="var(--mk)" />}
              {!cur && <rect x={x - 9} y={y(n.s) - 7} width={18} height={14} fill="var(--surface)" className="dark:fill-[var(--tile)]" />}
              <text x={x} y={y(n.s) + 4} textAnchor="middle" fontSize="12" fontWeight="800" fill={cur ? '#0D0F1A' : 'var(--text)'}>{n.f}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/**
 * Plays any list of exercise notes: at your own pace (the mic listens and moves on)
 * or with the click (a cursor walks the notes in time; the mic can score each loop).
 */
export default function Runner({ notes, recordKey, name, blockId, isScale = false, defaultBpm = 60, defaultSub = 2, canFollow = true }) {
  const { settings } = useSettings();
  const store = useStore();
  const tuning = tuningOf(settings);
  const pref = settings.accidentals === 'flat' ? 'flat' : 'sharp';
  const N = notes.length;
  const [mode, setMode] = useState(canFollow ? 'pace' : 'click');
  const [running, setRunning] = useState(false);
  const [idx, setIdx] = useState(-1);
  const [count, setCount] = useState(null);
  const [bpm, setBpm] = useState(defaultBpm);
  const [sub, setSub] = useState(defaultSub);
  const [listen, setListen] = useState(true);
  const [auto, setAuto] = useState(false);
  const [loops, setLoops] = useState(0);
  const [score, setScore] = useState(null);
  const [msg, setMsg] = useState(null);
  const [done, setDone] = useState(null);
  const idxRef = useRef(-1);
  const frame = useRef(null);
  const hits = useRef([]);
  const started = useRef(0);
  const metro = useRef(null);
  const live = useLatest({ mode, listen, auto, N, notes, running });
  useWakeLock(running);

  const best = store.bests?.[recordKey]?.value;
  const go = i => { idxRef.current = i; setIdx(i); };

  const log = (extra = {}) => {
    const minutes = Math.round((performance.now() - started.current) / 600) / 100;
    if (minutes >= 0.3) logSession({ area: 'skills', drill: name, minutes, ...extra });
    if (blockId && minutes >= 0.3) markBlockDone(blockId);
  };

  const finishPace = () => {
    const seconds = Math.round((performance.now() - started.current) / 1000);
    setRunning(false);
    setDone({ seconds });
    log();
  };
  const advance = () => {
    if (!live.current.running || live.current.mode !== 'pace') return;
    const i = idxRef.current + 1;
    if (i >= live.current.N) finishPace(); else go(i);
  };
  const back = () => { if (idxRef.current > 0) go(idxRef.current - 1); };

  const { status, raw } = usePitch(running && listen, {
    holdMs: 50,
    onNote: ({ midi }) => {
      const L = live.current;
      if (L.mode === 'pace' && L.running && L.notes[idxRef.current]?.midi === midi) advance();
    },
    onFrame: (r, now) => { frame.current = r ? { midi: r.midi, t: now } : null; },
  });
  const micOn = useLatest(status === 'on');
  usePedalKeys({ onGood: advance, onBad: back, enabled: running && mode === 'pace' });

  // The same note twice in a row: the mic can't hear a new pick, so move on by itself.
  useEffect(() => {
    if (!running || mode !== 'pace' || idx < 1 || notes[idx].midi !== notes[idx - 1].midi) return;
    const t = setTimeout(advance, 350);
    return () => clearTimeout(t);
  }, [idx, running, mode]); // eslint-disable-line react-hooks/exhaustive-deps

  const endLoop = (L, m) => {
    setLoops(L + 1);
    if (blockId) markBlockDone(blockId);
    if (!live.current.listen || !micOn.current) return;
    const pct = Math.round(((hits.current[L]?.size || 0) / live.current.N) * 100);
    setScore(pct);
    if (pct >= 90) {
      if (saveBest(recordKey, m.bpm, name)) setMsg(`New record: ${m.bpm} beats a minute!`);
      if (live.current.auto && m.bpm < 240) { m.bpm += 5; setBpm(m.bpm); }
    }
  };

  const check = (loop, i) => {
    const f = frame.current;
    if (f && performance.now() - f.t < 150 && f.midi === live.current.notes[i]?.midi) {
      (hits.current[loop] ||= new Set()).add(i);
    }
  };

  const start = async () => {
    setDone(null); setMsg(null); setScore(null); setLoops(0);
    hits.current = [];
    started.current = performance.now();
    if (mode === 'pace') { go(0); setRunning(true); return; }
    const m = new Metronome();
    m.bpm = bpm; m.subdiv = sub; m.meter = '4/4';
    m.onTick = ({ beat, sub: sb, bar }) => {
      if (bar === 0) { if (sb === 0) setCount(4 - beat); go(-1); return; }
      setCount(null);
      const k = ((bar - 1) * 4 + beat) * m.subsPerBeat + sb;
      const n = live.current.N;
      const i = k % n, loop = Math.floor(k / n);
      if (i === 0 && loop > 0) endLoop(loop - 1, m);
      go(i);
      const slot = 60000 / m.bpm / m.subsPerBeat;
      setTimeout(() => check(loop, i), slot * 0.45);
      setTimeout(() => check(loop, i), slot * 0.85);
    };
    metro.current = m;
    setRunning(true);
    await m.start();
  };

  const stop = () => {
    metro.current?.stop();
    metro.current = null;
    if (running) log(mode === 'click' ? { bpm } : {});
    setRunning(false);
    setCount(null);
    go(-1);
  };
  useEffect(() => () => metro.current?.stop(), []);

  const changeBpm = v => { setBpm(v); if (metro.current) metro.current.bpm = v; };
  const hear = () => playSequence(notes.map(n => ({ midi: n.midi, beats: 1 / sub })), { bpm });

  const cur = idx >= 0 ? notes[idx] : null;
  const win = fretWindow(notes);
  const seen = new Map();
  notes.forEach(n => { if (!seen.has(`${n.s}:${n.f}`)) seen.set(`${n.s}:${n.f}`, n); });
  const marks = [...seen.values()].map(n => ({
    s: n.s, f: n.f, label: n.label,
    kind: cur && cur.s === n.s && cur.f === n.f ? 'target' : isScale && n.label === '1' ? 'root' : 'tone',
  }));
  const techs = [...new Set(notes.map(n => n.tech))].filter(t => t !== 'pick');

  return (
    <div className="mt-4 space-y-4">
      <Card>
        <div className="flex min-h-[64px] flex-wrap items-center justify-between gap-3" aria-live="polite">
          {count != null ? (
            <p className="text-title text-ink">Get ready… {count}</p>
          ) : cur ? (
            <div>
              <p className="text-title text-ink">Fret {cur.f} <span className="text-sub">·</span> string {stringNumber(cur.s)}</p>
              {cur.tech !== 'pick' && <p className="text-copy text-body"><b>{TECH[cur.tech].name}.</b> {TECH[cur.tech].kid}</p>}
            </div>
          ) : done ? (
            <p className="flex items-center gap-2 text-title text-ink"><Check size={26} className="text-mint" strokeWidth={3} /> All {N} notes in {done.seconds} s!</p>
          ) : (
            <p className="text-row-title text-ink">{N} notes. {mode === 'pace' ? 'Play the yellow dot. I move on when I hear it.' : 'Play one note on each click.'}</p>
          )}
          {best && <Badge><Trophy size={12} /> Best {best}</Badge>}
        </div>
        <div className="mx-auto mt-3 max-w-xl">
          <Fretboard marks={marks} from={win.from} frets={win.frets} compact ariaLabel="Where to play" />
        </div>
        <p className="mt-1 px-1 text-meta text-sub">{isScale ? 'Dots show scale numbers. 1 is home.' : 'Dots show which finger to use. 0 means open string.'}</p>
        <div className="mt-3"><TabStrip notes={notes} idx={idx} tuning={tuning} pref={pref} /></div>
        <p className="mt-1 px-1 text-meta text-sub">Tab: each line is a string (thin string on top). The number is the fret.</p>
        {techs.length > 0 && (
          <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
            {techs.map(t => (
              <li key={t} className="flex gap-2 text-meta text-body">
                <span className="flex h-6 min-w-[24px] flex-none items-center justify-center rounded-pill bg-pf px-1.5 text-badge font-extrabold text-pastel-ink">{TECH[t].mark}</span>
                <span><b className="text-ink">{TECH[t].name}:</b> {TECH[t].kid}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card className="space-y-4">
        {canFollow && (
          <Segmented value={mode} onChange={v => { if (!running) setMode(v); }} options={[
            { value: 'pace', label: 'At my pace' }, { value: 'click', label: 'With the click' },
          ]} />
        )}
        {mode === 'click' && (
          <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
            <Stepper label="Speed" value={bpm} onChange={changeBpm} min={30} max={240} step={5} />
            <Choice label="Notes per click" value={sub} onChange={v => { if (!running) setSub(v); }} options={[1, 2, 3, 4].map(v => ({ value: v, label: String(v) }))} />
          </div>
        )}
        <Toggle label="Listen with the mic" hint={mode === 'pace' ? 'Off? Tap Next, or press Space or →.' : 'It checks each loop. 90% right saves your speed.'} checked={listen} onChange={setListen} />
        {mode === 'click' && listen && (
          <Toggle label="Speed up when I get it right" hint="Adds 5 after a loop with 90% right." checked={auto} onChange={setAuto} />
        )}
        <div className="flex flex-wrap gap-2">
          {running
            ? <Button onClick={stop}><Square size={18} /> Stop</Button>
            : <Button onClick={start}>{done ? <><RotateCcw size={18} /> Again</> : <><Play size={18} /> Start</>}</Button>}
          {running && mode === 'pace' && (
            <>
              <SecButton onClick={back} aria-label="Back one note"><ChevronLeft size={16} /> Back</SecButton>
              <SecButton onClick={advance}>Next <ChevronRight size={16} /></SecButton>
            </>
          )}
          {!running && <SecButton onClick={hear}><Volume2 size={16} /> Hear it</SecButton>}
          {mode === 'click' && running && !(listen && status === 'on') && (
            <SecButton onClick={() => { if (saveBest(recordKey, bpm, name)) setMsg(`New record: ${bpm}!`); else setMsg('Saved. Your best is still higher!'); }}>
              <Trophy size={16} /> That was clean!
            </SecButton>
          )}
        </div>
        {listen && running && <MicStatus status={status} raw={raw} />}
        {mode === 'click' && (loops > 0 || score != null) && (
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-meta text-sub">Loops: <b className="text-ink">{loops}</b></span>
            {score != null && (
              <span className={cx('text-meta font-semibold', score >= 90 ? 'text-mint' : 'text-sub')}>Last loop: {score}% right</span>
            )}
          </div>
        )}
        {msg && <Panel className="text-row-title">{msg}</Panel>}
      </Card>
    </div>
  );
}
