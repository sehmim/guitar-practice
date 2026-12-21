import { useEffect, useRef, useState } from 'react';
import { Play, Square, Hand, Wand2, Trophy } from 'lucide-react';
import { makeChord } from '../../lib/theory/chords';
import { parseNote } from '../../lib/theory/notes';
import { easiestVoicing } from '../../lib/guitar/voicings';
import { judgeChord } from '../../lib/audio/chroma';
import { useChroma, useWakeLock, usePedalKeys } from '../../lib/hooks';
import { saveChanges, logSession, useStore } from '../../lib/practice/store';
import ChordDiagram from '../../components/ChordDiagram';
import { Card, Panel, Button, SecButton, Pill, PillRow, Label, Toggle, Steps, MicStatus } from '../../components/ui';

// Open chords that beginners switch between.
const OPEN = ['C', 'G', 'D', 'A', 'E', 'Am', 'Em', 'Dm', 'F', 'A7', 'D7', 'E7', 'G7', 'B7', 'C7'].map(n => {
  const m = n.match(/^([A-G])(m|7)?$/);
  return makeChord(parseNote(m[1]), m[2] === 'm' ? 'min' : m[2] === '7' ? '7' : 'maj');
});
const byName = n => OPEN.find(c => c.name === n);
const pairKey = (a, b) => [a, b].sort().join('|');

const STARTERS = [['A', 'D'], ['D', 'E'], ['A', 'E'], ['C', 'G'], ['G', 'D'], ['Em', 'C'], ['Am', 'E'], ['C', 'Am'], ['G', 'Em'], ['D', 'Am'], ['C', 'F'], ['E', 'A7']];

const SECONDS = 60;

export default function SwitchDrill() {
  const store = useStore();
  const [a, setA] = useState('A');
  const [b, setB] = useState('D');
  const [listen, setListen] = useState(true);
  const [phase, setPhase] = useState('setup'); // setup | count | run | done
  const [count, setCount] = useState(0);
  const [left, setLeft] = useState(SECONDS);
  const [current, setCurrent] = useState(null);
  const endAt = useRef(0);
  const last = useRef(null);
  const streak = useRef({ name: null, n: 0 });
  const running = phase === 'run';
  useWakeLock(phase === 'count' || running);

  const bump = () => setCount(c => c + 1);
  usePedalKeys({ onGood: () => running && bump(), enabled: running });

  // Count a change each time the heard chord flips from one to the other.
  const { status, raw } = useChroma(running && listen, chroma => {
    if (!chroma) return;
    const ca = byName(a), cb = byName(b);
    const ja = judgeChord(chroma, ca), jb = judgeChord(chroma, cb);
    const heard = ja.ok && !jb.ok ? a : jb.ok && !ja.ok ? b : null;
    if (!heard) { streak.current = { name: null, n: 0 }; return; }
    streak.current = streak.current.name === heard ? { name: heard, n: streak.current.n + 1 } : { name: heard, n: 1 };
    if (streak.current.n === 2) {
      setCurrent(heard);
      if (last.current && last.current !== heard) bump();
      last.current = heard;
    }
  });

  useEffect(() => {
    if (phase === 'count') {
      const t = setTimeout(() => { endAt.current = performance.now() + SECONDS * 1000; last.current = null; setPhase('run'); }, 3000);
      return () => clearTimeout(t);
    }
    if (phase !== 'run') return;
    const id = setInterval(() => {
      const l = Math.ceil((endAt.current - performance.now()) / 1000);
      setLeft(Math.max(0, l));
      if (l <= 0) setPhase('done');
    }, 200);
    return () => clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'done') return;
    saveChanges(pairKey(a, b), count);
    logSession({ area: 'chords', drill: `Quick changes ${a}–${b}`, minutes: 1, total: count, correct: count, changes: count });
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const best = store.changes[pairKey(a, b)]?.best || 0;

  const pickForMe = () => {
    // The starter pair with the lowest best score (never tried counts as 0).
    const scored = STARTERS.map(([x, y]) => ({ x, y, best: store.changes[pairKey(x, y)]?.best ?? -1 + Math.random() * 0.1 }));
    scored.sort((p, q) => p.best - q.best);
    setA(scored[0].x); setB(scored[0].y);
  };

  if (phase === 'setup' || phase === 'done') {
    return (
      <>
        <Steps defaultOpen={phase === 'setup'} steps={[
          'Pick two chords.',
          'For one minute, switch between them. Strum once each time.',
          'The app counts each switch. Try to beat your best!',
        ]} />
        {phase === 'done' && (
          <Panel className="mt-4 text-center">
            <p className="text-meta opacity-80">{a} ↔ {b}</p>
            <p className="text-huge">{count}</p>
            <p className="text-row-title">{count > best || (count === best && count > 0) ? 'New best! Great job!' : `Your best is ${best}. Keep going!`}</p>
          </Panel>
        )}
        <Card className="mt-4 space-y-4">
          <ChordRow label="First chord" value={a} onChange={setA} other={b} />
          <ChordRow label="Second chord" value={b} onChange={setB} other={a} />
          <div className="flex flex-wrap items-center gap-2">
            <SecButton onClick={pickForMe}><Wand2 size={16} /> Pick for me</SecButton>
            <span className="flex items-center gap-1.5 text-meta text-sub"><Trophy size={14} /> Best for {a} ↔ {b}: {best}</span>
          </div>
          <div className="flex justify-center gap-6">
            <ChordDiagram voicing={easiestVoicing(byName(a).rootPc, byName(a).quality)} name={a} />
            <ChordDiagram voicing={easiestVoicing(byName(b).rootPc, byName(b).quality)} name={b} />
          </div>
          <Toggle label="Count with the mic" hint="Off? Tap the big button, or press Space, each time you switch." checked={listen} onChange={setListen} />
          <Button className="w-full" onClick={() => { setCount(0); setLeft(SECONDS); setCurrent(null); setPhase('count'); }}><Play size={20} /> Start 1 minute</Button>
        </Card>
        <Pairs changes={store.changes} />
      </>
    );
  }

  return (
    <div className="mt-4 space-y-4">
      <Card className="text-center">
        {phase === 'count'
          ? <p className="py-6 text-plan-title text-ink">Get ready… put your fingers on {a}</p>
          : (
            <>
              <p className="text-meta text-sub">{left} seconds left</p>
              <p className="text-huge text-ink" aria-live="polite">{count}</p>
              <p className="text-meta text-sub">switches · best {best}</p>
            </>
          )}
        <div className="mx-auto mt-3 h-2 max-w-xs overflow-hidden rounded-pill bg-fill">
          <div className="h-full rounded-pill bg-accent transition-[width]" style={{ width: `${phase === 'count' ? 100 : (left / SECONDS) * 100}%` }} />
        </div>
      </Card>
      <div className="flex justify-center gap-6">
        {[a, b].map(n => (
          <div key={n} className={`rounded-card p-2 transition ${current === n ? 'bg-surface ring-2 ring-accent' : ''}`}>
            <ChordDiagram voicing={easiestVoicing(byName(n).rootPc, byName(n).quality)} name={n} />
          </div>
        ))}
      </div>
      {running && (
        <button onClick={bump} className="flex min-h-[88px] w-full items-center justify-center gap-2 rounded-card bg-pf text-plan-title text-pastel-ink active:scale-[0.99]">
          <Hand size={26} /> I switched! (+1)
        </button>
      )}
      {listen && running && <MicStatus status={status} raw={raw} />}
      <SecButton className="w-full" onClick={() => setPhase(running ? 'done' : 'setup')}><Square size={16} /> Stop</SecButton>
    </div>
  );
}

function ChordRow({ label, value, onChange, other }) {
  return (
    <div>
      <Label>{label}</Label>
      <PillRow>
        {OPEN.map(c => <Pill key={c.name} on={value === c.name} disabled={other === c.name} onClick={() => onChange(c.name)} className="disabled:opacity-30">{c.name}</Pill>)}
      </PillRow>
    </div>
  );
}

function Pairs({ changes }) {
  const list = Object.entries(changes).sort((x, y) => y[1].best - x[1].best);
  if (!list.length) return null;
  return (
    <Card className="mt-4">
      <h3 className="text-row-title text-ink">Your best switches</h3>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {list.map(([k, v]) => (
          <div key={k} className="flex items-center justify-between rounded-inset bg-fill px-3 py-2">
            <span className="text-row-title text-ink">{k.replace('|', ' ↔ ')}</span>
            <span className="text-row-title tabular-nums text-ink">{v.best}</span>
          </div>
        ))}
      </div>
      <p className="mt-2 text-meta text-sub">30 a minute is great for most songs. 60 is amazing.</p>
    </Card>
  );
}
