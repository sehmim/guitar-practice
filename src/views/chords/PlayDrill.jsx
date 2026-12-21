import { useEffect, useReducer, useRef, useState, useCallback } from 'react';
import { Play, Pause, Square, Eye, Volume2, VolumeX, Check, X, Mic, Hand, SkipForward } from 'lucide-react';
import { chordAtDegree, CHORD_SETS } from '../../lib/theory/chords';
import { Metronome, METERS, makeTapper } from '../../lib/audio/metronome';
import { judgeChord } from '../../lib/audio/chroma';
import { playChordPcs } from '../../lib/audio/synth';
import { useChroma, useWakeLock, usePedalKeys, useClock } from '../../lib/hooks';
import { recordAnswer, logSession } from '../../lib/practice/store';
import KeyPicker, { resolveKeyChoice } from '../../components/KeyPicker';
import ChordCard from '../../components/ChordCard';
import ShapeSheet from '../../components/ShapeSheet';
import { Card, Panel, Button, SecButton, RoundButton, Choice, Stepper, Toggle, Section, Steps, MicStatus, Stat, Flash } from '../../components/ui';

const DEFAULTS = {
  keyChoice: { pc: 0, mode: 'major', alt: false, random: false },
  chordSet: 'classic', strongFive: false, length: 4, show: 'numbers',
  timing: 'free', bpm: 70, meter: '4/4', beatsPerChord: 4, rounds: 5, showShape: true, listen: true,
};

function newRound(cfg) {
  const key = resolveKeyChoice(cfg.keyChoice);
  const seq = [];
  while (seq.length < cfg.length) {
    const d = 1 + Math.floor(Math.random() * 7);
    if (d !== seq[seq.length - 1]) seq.push(d);
  }
  return {
    key, seq,
    chords: seq.map(d => chordAtDegree(key, d, cfg.chordSet, cfg.strongFive)),
    results: seq.map(() => null), idx: 0, startedAt: performance.now(),
  };
}

const initial = { phase: 'setup', round: null, roundNo: 0, total: 0, good: 0, paused: false, beat: -1, countIn: false };

function step(s) {
  const last = s.round.idx === s.round.chords.length - 1;
  return {
    ...s,
    round: { ...s.round, idx: last ? s.round.idx : s.round.idx + 1, startedAt: performance.now() },
    phase: last ? 'roundDone' : 'play',
  };
}

function reducer(s, a) {
  switch (a.type) {
    case 'start': return { ...initial, phase: 'play', round: newRound(a.cfg), roundNo: 1, countIn: a.cfg.timing === 'beat' };
    case 'answer': {
      // Free time: an answer moves on. To the beat: it only marks the chord; the beat moves on.
      if (s.phase !== 'play' || !s.round || s.round.results[s.round.idx] !== null) return s;
      if (a.idx !== undefined && a.idx !== s.round.idx) return s;
      const results = [...s.round.results];
      results[s.round.idx] = a.good ? 'good' : 'miss';
      const next = { ...s, total: s.total + 1, good: s.good + (a.good ? 1 : 0), round: { ...s.round, results } };
      return a.advance ? step(next) : next;
    }
    case 'advance': {
      if (s.phase !== 'play' || !s.round) return s;
      if (s.round.results[s.round.idx] === null) {
        const results = [...s.round.results];
        results[s.round.idx] = 'miss';
        return step({ ...s, total: s.total + 1, round: { ...s.round, results } });
      }
      return step(s);
    }
    case 'next': return { ...s, phase: 'play', round: newRound(a.cfg), roundNo: s.roundNo + 1, countIn: a.cfg.timing === 'beat' };
    case 'beat': return { ...s, beat: a.beat, countIn: a.countIn };
    case 'pause': return { ...s, paused: true };
    case 'resume': return { ...s, paused: false, countIn: a.cfg.timing === 'beat', round: s.round && { ...s.round, startedAt: performance.now() } };
    case 'finish': return { ...s, phase: 'summary' };
    case 'reset': return initial;
    default: return s;
  }
}

export default function PlayDrill() {
  const [cfg, setCfg] = useState(DEFAULTS);
  const set = (k, v) => setCfg(c => ({ ...c, [k]: v }));
  const [s, dispatch] = useReducer(reducer, initial);
  const [peek, setPeek] = useState(false);
  const [sheet, setSheet] = useState(null);
  const [click, setClick] = useState(true);
  const [hint, setHint] = useState(null);
  const [flash, setFlash] = useState(null);
  const active = s.phase === 'play' || s.phase === 'roundDone';
  const running = s.phase === 'play' && !s.paused;
  const [ms, resetClock] = useClock(active && !s.paused);
  const sRef = useRef(s); sRef.current = s;
  const cfgRef = useRef(cfg); cfgRef.current = cfg;
  const tapper = useRef(makeTapper());

  useWakeLock(active);

  const answer = useCallback((good, how) => {
    const st = sRef.current;
    if (st.phase !== 'play' || st.paused || st.countIn) return;
    const r = st.round;
    if (r.results[r.idx] !== null) return;
    const chord = r.chords[r.idx];
    recordAnswer(`num:${r.key.mode}:${chord.degree}`, good, how === 'mic' ? performance.now() - r.startedAt : null);
    setFlash({ id: Date.now(), good });
    setHint(null);
    dispatch({ type: 'answer', good, idx: r.idx, advance: cfgRef.current.timing !== 'beat' });
  }, []);

  usePedalKeys({ onGood: () => answer(true, 'key'), onBad: () => answer(false, 'key'), enabled: running });

  // Listen with the mic: the expected chord must win for ~150 ms in a row.
  const streak = useRef(0);
  const rootOnly = useRef(0);
  const { status, raw } = useChroma(running && cfg.listen && !s.countIn, chroma => {
    const st = sRef.current;
    if (!chroma || !st.round || st.round.results[st.round.idx] !== null) { streak.current = 0; return; }
    const exp = st.round.chords[st.round.idx];
    const j = judgeChord(chroma, exp);
    if (j.ok) {
      streak.current++;
      rootOnly.current = 0;
      if (streak.current >= 3) { streak.current = 0; answer(true, 'mic'); }
    } else {
      streak.current = 0;
      if (j.rootOk) {
        rootOnly.current++;
        if (rootOnly.current === 14) setHint('Right home note. Check if it should be major, minor or 7.');
      } else rootOnly.current = 0;
    }
  });

  // Ear mode: play each chord when it comes up.
  useEffect(() => {
    if (!running || cfg.show !== 'ear' || s.countIn || !s.round) return;
    const c = s.round.chords[s.round.idx];
    playChordPcs(c.pcs);
  }, [running, cfg.show, s.countIn, s.round?.idx, s.roundNo]); // eslint-disable-line react-hooks/exhaustive-deps

  // Beat mode: count in one bar, then each chord gets N beats.
  const metro = useRef(null);
  useEffect(() => {
    if (!running || cfg.timing !== 'beat') return;
    const m = new Metronome();
    metro.current = m;
    m.bpm = cfg.bpm; m.meter = cfg.meter; m.sound = click;
    const countBeats = METERS[cfg.meter].beats;
    let n = 0;
    m.onTick = ({ sub }) => {
      if (sub !== 0) return;
      const st = sRef.current;
      if (n < countBeats) {
        dispatch({ type: 'beat', beat: n, countIn: true });
        n++;
        if (n === countBeats) setTimeout(() => dispatch({ type: 'beat', beat: -1, countIn: false }), (60 / cfg.bpm) * 1000 * 0.9);
        return;
      }
      const k = (n - countBeats) % cfg.beatsPerChord;
      if (k === 0 && n > countBeats) {
        // Time is up: move to the next chord. A chord nobody played counts as missed.
        const r = st.round;
        if (r && r.results[r.idx] === null) recordAnswer(`num:${r.key.mode}:${r.chords[r.idx].degree}`, false);
        dispatch({ type: 'advance' });
      }
      dispatch({ type: 'beat', beat: k, countIn: false });
      n++;
    };
    m.start();
    return () => m.stop();
  }, [running, cfg.timing, cfg.bpm, cfg.meter, cfg.beatsPerChord, s.roundNo]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { if (metro.current) metro.current.sound = click; }, [click]);

  // Next round automatically.
  useEffect(() => {
    if (s.phase !== 'roundDone') return;
    const t = setTimeout(() => {
      if (sRef.current.roundNo >= cfgRef.current.rounds) dispatch({ type: 'finish' });
      else dispatch({ type: 'next', cfg: cfgRef.current });
    }, 1600);
    return () => clearTimeout(t);
  }, [s.phase]);

  const finish = async effort => {
    await logSession({
      area: 'chords', drill: 'Play by number', minutes: Math.round(ms / 600) / 100,
      key: s.round?.key.name, rounds: s.roundNo, total: s.total, correct: s.good,
      bpm: cfg.timing === 'beat' ? cfg.bpm : null, show: cfg.show, effort,
    });
    dispatch({ type: 'reset' });
    resetClock();
  };

  if (s.phase === 'setup') {
    return (
      <>
        <Steps steps={[
          'Every chord in a key has a number, 1 to 7.',
          'You see a number. You play that chord.',
          'The app listens. Green means you got it!',
        ]} />
        <Card className="mt-4 space-y-5">
          <KeyPicker value={cfg.keyChoice} onChange={v => set('keyChoice', v)} allowModeRandom />
          <Choice label="What do you see?" value={cfg.show} onChange={v => set('show', v)} options={[
            { value: 'names', label: 'Names (C, G…)' }, { value: 'numbers', label: 'Numbers' }, { value: 'ear', label: 'Nothing. Just listen' },
          ]} />
          <Choice label="Chords" value={cfg.chordSet} onChange={v => set('chordSet', v)}
            options={Object.entries(CHORD_SETS).map(([value, c]) => ({ value, label: c.name }))} />
          {cfg.keyChoice.mode !== 'major' && (
            <Toggle label="Strong 5 in minor" hint="Make chord 5 major. It pulls home harder." checked={cfg.strongFive} onChange={v => set('strongFive', v)} />
          )}
          <div className="grid grid-cols-2 gap-4">
            <Stepper label="Chords in a row" value={cfg.length} onChange={v => set('length', v)} min={1} max={8} />
            <Stepper label="Rounds" value={cfg.rounds} onChange={v => set('rounds', v)} min={1} max={30} />
          </div>
          <Choice label="Timing" value={cfg.timing} onChange={v => set('timing', v)} options={[
            { value: 'free', label: 'Take your time' }, { value: 'beat', label: 'Play to the beat' },
          ]} />
          {cfg.timing === 'beat' && (
            <Panel className="space-y-4">
              <div className="flex flex-wrap items-end gap-4">
                <Stepper label="Speed (beats a minute)" value={cfg.bpm} onChange={v => set('bpm', v)} min={30} max={220} step={5} />
                <SecButton onClick={() => { const b = tapper.current(); if (b) set('bpm', b); }}><Hand size={16} /> Tap the speed</SecButton>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Choice label="Beats in a bar" value={cfg.meter} onChange={v => set('meter', v)}
                  options={['4/4', '3/4', '6/8'].map(m => ({ value: m, label: m }))} />
                <Stepper label="Beats per chord" value={cfg.beatsPerChord} onChange={v => set('beatsPerChord', v)} min={1} max={8} />
              </div>
            </Panel>
          )}
          <Toggle label="Listen with the mic" hint="Off? Tap the buttons, or press Space (got it) and ← (missed)." checked={cfg.listen} onChange={v => set('listen', v)} />
          <Toggle label="Show chord shapes" checked={cfg.showShape} onChange={v => set('showShape', v)} />
          <Button className="w-full" onClick={() => { resetClock(); dispatch({ type: 'start', cfg }); }}><Play size={20} /> Start</Button>
        </Card>
      </>
    );
  }

  if (s.phase === 'summary') {
    const acc = s.total ? Math.round((s.good / s.total) * 100) : 0;
    return (
      <Card className="mt-5 space-y-5 text-center">
        <h2 className="text-plan-title text-ink">All done!</h2>
        <div className="flex justify-center gap-8">
          <Stat value={`${acc}%`} label="Right" />
          <Stat value={`${s.good}/${s.total}`} label="Chords" />
          <Stat value={`${Math.max(1, Math.round(ms / 60000))}`} label="Minutes" />
        </div>
        <p className="text-copy text-body">How did that feel?</p>
        <div className="flex flex-wrap justify-center gap-2">
          <SecButton onClick={() => finish('easy')}>Too easy</SecButton>
          <SecButton onClick={() => finish('right')}>Just right</SecButton>
          <SecButton onClick={() => finish('hard')}>Too hard</SecButton>
        </div>
        <p className="text-meta text-sub">
          {acc >= 90 ? 'Great! Next time try hiding the names, or speed up.' : acc < 60 ? 'Try fewer chords, or slow down. Slow is how you get fast.' : 'Nice work. Keep going!'}
        </p>
      </Card>
    );
  }

  const r = s.round;
  return (
    <div className="mt-4 space-y-4">
      <Card className="flex flex-wrap items-center justify-between gap-3 py-3">
        <div>
          <div className="text-plan-title text-ink">{r.key.name}</div>
          <div className="text-meta text-sub">Round {s.roundNo} of {cfg.rounds} · {Math.floor(ms / 60000)}:{String(Math.floor(ms / 1000) % 60).padStart(2, '0')}</div>
        </div>
        {cfg.timing === 'beat' && (
          <div className="flex items-center gap-1.5" aria-label="Beat">
            {Array.from({ length: s.countIn ? METERS[cfg.meter].beats : cfg.beatsPerChord }, (_, i) => (
              <span key={i} className={`h-3.5 w-3.5 rounded-pill ${i === s.beat ? (s.countIn ? 'bg-mk' : 'bg-accent') : 'bg-fill'}`} />
            ))}
            {s.countIn && <span className="ml-2 text-pill text-ink">Get ready…</span>}
          </div>
        )}
      </Card>

      {s.paused ? (
        <Card className="py-10 text-center">
          <Pause size={36} className="mx-auto text-ink" />
          <p className="mt-2 text-plan-title text-ink">Paused</p>
          <Button className="mt-4" onClick={() => dispatch({ type: 'resume', cfg })}><Play size={18} /> Keep going</Button>
        </Card>
      ) : (
        <Flash flash={flash}>
          <div className={`grid gap-3 ${r.chords.length <= 2 ? 'grid-cols-2' : r.chords.length === 3 ? 'grid-cols-3' : 'grid-cols-2 sm:grid-cols-4'}`}>
            {r.chords.map((c, i) => (
              <ChordCard key={`${s.roundNo}-${i}`} chord={c} degree={r.seq[i]} show={cfg.show} result={r.results[i]}
                current={i === r.idx && s.phase === 'play'} peek={peek} showShape={cfg.showShape}
                beatPulse={cfg.timing === 'beat' && s.beat === 0} onOpen={() => (cfg.show === 'names' || r.results[i] || peek) && setSheet(c)} />
            ))}
          </div>
        </Flash>
      )}

      {s.phase === 'roundDone' && (
        <Panel className="text-center text-row-title">
          Round {s.roundNo} done! {s.roundNo >= cfg.rounds ? 'Adding it up…' : 'Next round coming…'}
        </Panel>
      )}

      {hint && <Panel className="text-copy">{hint}</Panel>}

      {running && !s.countIn && (
        <div className="flex flex-wrap items-center justify-center gap-2">
          <SecButton onClick={() => answer(true, 'tap')}><Check size={18} /> Got it</SecButton>
          <SecButton onClick={() => answer(false, 'tap')}><X size={18} /> Missed</SecButton>
          {cfg.show !== 'names' && (
            <SecButton onPointerDown={() => setPeek(true)} onPointerUp={() => setPeek(false)} onPointerLeave={() => setPeek(false)}>
              <Eye size={18} /> Hold to peek
            </SecButton>
          )}
          {cfg.show === 'ear' && <SecButton onClick={() => playChordPcs(r.chords[r.idx].pcs)}><Volume2 size={18} /> Hear again</SecButton>}
        </div>
      )}

      <div className="flex flex-col items-center gap-1">
        {cfg.listen && <MicStatus status={status} raw={raw} />}
        {!cfg.listen && <p className="flex items-center gap-1.5 text-meta text-sub"><Mic size={14} /> Mic off. Space = got it, ← = missed.</p>}
      </div>

      <Section>
        <div className="flex items-center justify-center gap-2">
          {s.paused
            ? <Button size="sm" onClick={() => dispatch({ type: 'resume', cfg })}><Play size={18} /> Keep going</Button>
            : <SecButton onClick={() => dispatch({ type: 'pause' })} disabled={s.phase !== 'play'}><Pause size={18} /> Pause</SecButton>}
          {cfg.timing === 'beat' && (
            <RoundButton label={click ? 'Turn the click off' : 'Turn the click on'} onClick={() => setClick(c => !c)}>
              {click ? <Volume2 size={18} /> : <VolumeX size={18} />}
            </RoundButton>
          )}
          {s.phase === 'roundDone' && (
            <SecButton onClick={() => (s.roundNo >= cfg.rounds ? dispatch({ type: 'finish' }) : dispatch({ type: 'next', cfg }))}><SkipForward size={18} /> Next</SecButton>
          )}
          <SecButton onClick={() => dispatch({ type: 'finish' })}><Square size={16} /> Stop</SecButton>
        </div>
      </Section>
      <ShapeSheet chord={sheet} onClose={() => setSheet(null)} />
    </div>
  );
}
