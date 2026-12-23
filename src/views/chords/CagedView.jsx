import { useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, Play, Square, RotateCcw, ChevronLeft, ChevronRight } from 'lucide-react';
import { cagedWalk, voicingSpan, CAGED } from '../../lib/guitar/voicings';
import { makeChord, chordPcs } from '../../lib/theory/chords';
import { mod12 } from '../../lib/theory/notes';
import { STANDARD } from '../../lib/guitar/tuning';
import { Metronome } from '../../lib/audio/metronome';
import { judgeChord } from '../../lib/audio/chroma';
import { useChroma, useWakeLock, usePedalKeys, useLatest } from '../../lib/hooks';
import { recordAnswer, logSession } from '../../lib/practice/store';
import { useSettings } from '../../lib/settings';
import ChordDiagram from '../../components/ChordDiagram';
import Fretboard from '../../components/Fretboard';
import { playVoicing } from '../../components/ShapeSheet';
import { Card, Panel, Button, SecButton, Pill, PillRow, Label, Segmented, Choice, Stepper, Toggle, Stat, Flash, Steps, MicStatus, cx } from '../../components/ui';
import { rootNote } from './ShapesView';

const KINDS = [{ value: 'maj', label: 'Major' }, { value: 'min', label: 'Minor' }, { value: '7', label: 'Seven' }];
const PARENT = { C: 0, A: 9, G: 7, E: 4, D: 2 };
const DEG = { 0: '1', 3: '♭3', 4: '3', 6: '♭5', 7: '5', 10: '♭7', 11: '7' };
const STRING_NAME = ['6th', '5th', '4th', '3rd', '2nd', '1st'];

/** The open chord a shape comes from: the C shape is the open C chord, and so on. */
function parentShape(letter, quality) {
  return cagedWalk(PARENT[letter], quality).filter(v => v.letter === letter).sort((a, b) => voicingSpan(a).lo - voicingSpan(b).lo)[0] || null;
}

const shapeWhere = v => {
  const { lo } = voicingSpan(v);
  return lo === 0 ? 'open strings' : `fret ${lo}`;
};

/** Every chord tone up the neck; the chosen shape is bright, the rest are empty circles. */
function NeckMap({ pc, quality, shape, frets = 17 }) {
  const tones = chordPcs(pc, quality);
  const own = new Set(shape ? shape.frets.map((f, s) => (f === null ? null : `${s}:${f}`)).filter(Boolean) : []);
  const marks = [];
  for (let s = 0; s < 6; s++) {
    for (let f = 0; f <= frets; f++) {
      const rel = mod12(STANDARD[s] + f - pc);
      if (!tones.includes(mod12(pc + rel))) continue;
      const mine = own.has(`${s}:${f}`);
      marks.push({ s, f, label: mine ? DEG[rel] : rel === 0 ? '1' : null, kind: mine ? (rel === 0 ? 'root' : 'tone') : 'dim' });
    }
  }
  return <Fretboard marks={marks} frets={frets} compact ariaLabel="The chord all over the neck" />;
}

export default function CagedView() {
  const { settings } = useSettings();
  const [mode, setMode] = useState('look');
  const [pc, setPc] = useState(0);
  const [quality, setQuality] = useState('maj');
  const walk = useMemo(() => cagedWalk(pc, quality), [pc, quality]);
  const name = makeChord(rootNote(pc, settings.accidentals), quality).name;

  return (
    <div className="mt-5 space-y-4">
      <Steps defaultOpen={settings.showHelp} steps={[
        'C, A, G, E and D are five open chords you already know.',
        'Slide one of those shapes up the neck, and your first finger becomes the new top of the guitar.',
        'So every chord has five places to play it. They join like links in a chain: C, A, G, E, D, then C again.',
        'Learn the chain for one chord, then try it in another key.',
      ]} title="What is CAGED?" />
      <Segmented value={mode} onChange={setMode} options={[
        { value: 'look', label: 'Look' }, { value: 'walk', label: 'Walk up the neck' }, { value: 'quiz', label: 'Quiz me' },
      ]} />
      {mode !== 'quiz' && (
        <Card className="space-y-4">
          <div>
            <Label>Chord</Label>
            <PillRow label="Chord root">
              {Array.from({ length: 12 }, (_, p) => (
                <Pill key={p} on={pc === p} onClick={() => setPc(p)}>{makeChord(rootNote(p, settings.accidentals), 'maj').rootName}</Pill>
              ))}
            </PillRow>
          </div>
          <Choice label="Kind" value={quality} onChange={setQuality} options={KINDS} />
        </Card>
      )}
      {mode === 'look' && <Look key={`${pc}:${quality}`} pc={pc} quality={quality} walk={walk} name={name} />}
      {mode === 'walk' && <Walk key={`${pc}:${quality}`} pc={pc} quality={quality} walk={walk} name={name} />}
      {mode === 'quiz' && <Quiz />}
    </div>
  );
}

function Look({ pc, quality, walk, name }) {
  const { settings } = useSettings();
  const [i, setI] = useState(0);
  const v = walk[Math.min(i, walk.length - 1)];
  const parent = parentShape(v.letter, quality);
  const parentName = makeChord(rootNote(PARENT[v.letter], settings.accidentals), quality).name;
  return (
    <>
      <Card>
        <p className="px-1 text-row-title text-ink">{name} all over the neck</p>
        <p className="px-1 text-meta text-sub">Tap a shape. Its notes light up. Empty circles are the other shapes.</p>
        <div className="mt-2"><NeckMap pc={pc} quality={quality} shape={v} /></div>
        <div className="mt-3">
          <PillRow label="Shapes up the neck">
            {walk.map((w, k) => (
              <Pill key={w.id + k} on={k === i} onClick={() => setI(k)}>{w.letter} <span className="font-semibold opacity-70">· {shapeWhere(w)}</span></Pill>
            ))}
          </PillRow>
        </div>
      </Card>
      <div className="grid gap-3 sm:grid-cols-2">
        <Card className="flex flex-col items-center gap-2">
          <ChordDiagram voicing={v} name={`${name}, ${v.letter} shape`} size={1.4} />
          <SecButton onClick={() => playVoicing(v)}><Volume2 size={16} /> Hear it</SecButton>
        </Card>
        <Panel className="space-y-3">
          <p className="text-row-title">The {v.letter} shape</p>
          <p className="text-copy">
            {parent && v.frets.join() === parent.frets.join() ? `This is the open ${parentName} chord itself.` : `It is the open ${parentName} chord, moved up.`} The home note (the black dot) is on the {STRING_NAME[v.rootString]} string, {v.rootFret === 0 ? 'played open' : `fret ${v.rootFret}`}.
          </p>
          {parent && (
            <div className="flex items-center gap-3">
              <div className="rounded-inset bg-surface p-1 dark:bg-tile"><ChordDiagram voicing={parent} name={parentName} size={0.8} /></div>
              <p className="text-meta opacity-80">Same shape, open strings. Your first finger does the job of the nut when you move it up.</p>
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}

function Walk({ pc, quality, walk, name }) {
  const seq = useMemo(() => [...walk, ...walk.slice(0, -1).reverse()], [walk]);
  const [how, setHow] = useState('click');
  const [bpm, setBpm] = useState(70);
  const [beats, setBeats] = useState(4);
  const [hear, setHear] = useState(false);
  const [listen, setListen] = useState(true);
  const [running, setRunning] = useState(false);
  const [idx, setIdx] = useState(0);
  const [count, setCount] = useState(null);
  const [heard, setHeard] = useState(false);
  const metro = useRef(null);
  const started = useRef(0);
  const gate = useRef({ wait: false, quiet: 0, good: 0 });
  const live = useLatest({ idx, hear, seq });
  useWakeLock(running);

  const cur = seq[idx], next = seq[(idx + 1) % seq.length];
  const go = i => { setIdx(i); setHeard(false); };
  const step = d => go((live.current.idx + d + seq.length) % seq.length);

  // At my pace: hear the chord ring, then a quiet moment, then the next shape counts.
  const { status, raw } = useChroma(running && how === 'pace' && listen, chroma => {
    const g = gate.current;
    if (!chroma) { g.quiet++; if (g.quiet >= 3) g.wait = false; g.good = 0; return; }
    g.quiet = 0;
    if (g.wait) return;
    if (judgeChord(chroma, { rootPc: pc, quality }).ok) {
      if (++g.good >= 4) { g.wait = true; g.good = 0; setHeard(true); setTimeout(() => step(1), 450); }
    } else g.good = 0;
  });
  usePedalKeys({ onGood: () => step(1), onBad: () => step(-1), enabled: running && how === 'pace' });

  const start = async () => {
    started.current = performance.now();
    go(0);
    if (how === 'pace') { setRunning(true); return; }
    const m = new Metronome();
    m.bpm = bpm;
    m.onTick = ({ beat, bar }) => {
      if (bar === 0) { setCount(4 - beat); return; }
      setCount(null);
      const k = (bar - 1) * 4 + beat;
      if (k % beats !== 0) return;
      const i = Math.floor(k / beats) % live.current.seq.length;
      go(i);
      if (live.current.hear) playVoicing(live.current.seq[i]);
    };
    metro.current = m;
    setRunning(true);
    await m.start();
  };
  const stop = () => {
    metro.current?.stop();
    metro.current = null;
    setRunning(false);
    setCount(null);
    const minutes = Math.round((performance.now() - started.current) / 600) / 100;
    if (minutes >= 0.3) logSession({ area: 'chords', drill: `CAGED walk: ${name}`, minutes, bpm: how === 'click' ? bpm : undefined });
  };
  useEffect(() => () => metro.current?.stop(), []);

  return (
    <>
      <Card>
        <div className="flex min-h-[56px] flex-wrap items-center justify-between gap-2" aria-live="polite">
          <p className="text-title text-ink">{count != null ? `Get ready… ${count}` : `${cur.letter} shape`}</p>
          <p className="text-row-title text-sub">{shapeWhere(cur)} · {idx + 1} of {seq.length}</p>
        </div>
        <div className="mt-2 flex items-end justify-center gap-6">
          <div className={cx('rounded-inset p-1 transition', heard && 'bg-[rgba(43,201,138,0.18)]')}>
            <ChordDiagram voicing={cur} name={`${cur.letter} shape`} size={1.5} />
          </div>
          <div className="opacity-60">
            <p className="text-center text-meta font-semibold text-sub">Next</p>
            <ChordDiagram voicing={next} name={`${next.letter} shape`} size={0.85} />
          </div>
        </div>
        <div className="mt-3"><NeckMap pc={pc} quality={quality} shape={cur} /></div>
        <p className="mt-1 px-1 text-meta text-sub">Up the neck through all the shapes, then back down. Each one is the same chord: {name}.</p>
      </Card>

      <Card className="space-y-4">
        <Segmented value={how} onChange={v => { if (!running) setHow(v); }} options={[
          { value: 'click', label: 'With the click' }, { value: 'pace', label: 'At my pace' },
        ]} />
        {how === 'click' ? (
          <>
            <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
              <Stepper label="Speed" value={bpm} onChange={v => { setBpm(v); if (metro.current) metro.current.bpm = v; }} min={40} max={160} step={5} />
              <Choice label="Clicks on each shape" value={beats} onChange={v => { if (!running) setBeats(v); }} options={[{ value: 8, label: '8' }, { value: 4, label: '4' }, { value: 2, label: '2' }]} />
            </div>
            <Toggle label="Play each shape for me" hint="Hear how it sounds. Turn off when you play." checked={hear} onChange={setHear} />
          </>
        ) : (
          <Toggle label="Listen with the mic" hint="Strum, let it ring, then go quiet. I move on. Or tap Next." checked={listen} onChange={setListen} />
        )}
        <div className="flex flex-wrap gap-2">
          {running ? <Button onClick={stop}><Square size={18} /> Stop</Button> : <Button onClick={start}><Play size={18} /> Start</Button>}
          {how === 'pace' && running && (
            <>
              <SecButton onClick={() => step(-1)} aria-label="Back one shape"><ChevronLeft size={16} /> Back</SecButton>
              <SecButton onClick={() => step(1)}>Next <ChevronRight size={16} /></SecButton>
            </>
          )}
          {!running && <SecButton onClick={() => playVoicing(cur)}><Volume2 size={16} /> Hear it</SecButton>}
        </div>
        {how === 'pace' && listen && running && <MicStatus status={status} raw={raw} />}
      </Card>
    </>
  );
}

// ---------- quiz ----------

const QUIZ_KINDS = ['maj', 'min', '7'];

function makeCard(type, prevId) {
  let card;
  do {
    const pc = Math.floor(Math.random() * 12);
    const quality = QUIZ_KINDS[Math.floor(Math.random() * (type === 'shape' ? 3 : 2))];
    const shapes = cagedWalk(pc, quality).filter(v => voicingSpan(v).lo > 0);
    const v = shapes[Math.floor(Math.random() * shapes.length)];
    card = { pc, quality, v, id: `${pc}:${quality}:${v.id}` };
  } while (card.id === prevId);
  if (type === 'name') {
    const opts = new Set([card.pc]);
    while (opts.size < 4) opts.add(Math.floor(Math.random() * 12));
    card.options = [...opts].sort(() => Math.random() - 0.5);
  }
  return card;
}

function Quiz() {
  const { settings } = useSettings();
  const [type, setType] = useState('shape');
  const [card, setCard] = useState(null);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState({ good: 0, total: 0 });
  const [flash, setFlash] = useState(null);
  const shown = useRef(0);
  const name = (p, q) => makeChord(rootNote(p, settings.accidentals), q).name;
  const next = prev => { setPicked(null); shown.current = performance.now(); setCard(makeCard(type, prev)); };

  const answer = guess => {
    if (picked != null) return;
    const good = type === 'shape' ? guess === card.v.letter : guess === card.pc;
    setPicked(guess);
    setFlash({ id: Date.now(), good });
    setScore(s => ({ good: s.good + (good ? 1 : 0), total: s.total + 1 }));
    recordAnswer(type === 'shape' ? `caged:${card.v.letter}:${card.quality}` : `caged:name:${card.v.letter}`, good, performance.now() - shown.current);
  };

  if (!card) {
    return (
      <Card className="space-y-4">
        <Choice label="What to guess" value={type} onChange={setType} options={[
          { value: 'shape', label: 'Which shape?' }, { value: 'name', label: 'Which chord?' },
        ]} />
        <p className="text-copy text-body">
          {type === 'shape'
            ? 'You see a chord box up the neck. Which open chord shape is it: C, A, G, E or D?'
            : 'You see a chord box up the neck. Find the black dot (the home note). Which chord is it?'}
        </p>
        <Button className="w-full" onClick={() => next()}><Play size={20} /> Start</Button>
      </Card>
    );
  }
  const options = type === 'shape' ? CAGED.map(l => ({ key: l, label: l })) : card.options.map(p => ({ key: p, label: name(p, card.quality) }));
  const right = type === 'shape' ? card.v.letter : card.pc;
  return (
    <div className="space-y-4">
      <Flash flash={flash}>
        <Card className="flex flex-col items-center">
          <ChordDiagram voicing={card.v} size={1.6} />
          <SecButton className="mt-2" onClick={() => playVoicing(card.v)}><Volume2 size={16} /> Hear it</SecButton>
          {picked != null && (
            <p className="mt-2 text-center text-row-title text-ink">{name(card.pc, card.quality)}, {card.v.letter} shape</p>
          )}
        </Card>
      </Flash>
      <div className={cx('grid gap-2', type === 'shape' ? 'grid-cols-5' : 'grid-cols-2')}>
        {options.map(o => {
          const isRight = picked != null && o.key === right;
          const isWrong = picked != null && o.key === picked && !isRight;
          return (
            <SecButton key={o.key} onClick={() => answer(o.key)} disabled={picked != null}
              className={cx('min-h-[60px] text-[20px]', isRight && '!border-mint !bg-[rgba(43,201,138,0.18)] !opacity-100', isWrong && '!border-red !opacity-100')}>
              {o.label}
            </SecButton>
          );
        })}
      </div>
      <div className="flex items-center justify-between">
        <Stat value={`${score.good}/${score.total}`} label="Right" />
        <div className="flex gap-2">
          <SecButton onClick={() => { setCard(null); setScore({ good: 0, total: 0 }); setPicked(null); }}><RotateCcw size={16} /> Stop</SecButton>
          <Button size="sm" onClick={() => next(card.id)} disabled={picked == null}>Next</Button>
        </div>
      </div>
    </div>
  );
}
