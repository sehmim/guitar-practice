import { useRef, useState } from 'react';
import { Play, Volume2, Square, Eye } from 'lucide-react';
import { spellScale } from '../../lib/theory/scales';
import { mod12 } from '../../lib/theory/notes';
import { playSequence } from '../../lib/audio/synth';
import { usePitch } from '../../lib/hooks';
import { recordAnswer, logSession } from '../../lib/practice/store';
import { STANDARD } from '../../lib/guitar/tuning';
import KeyPicker, { resolveKeyChoice } from '../../components/KeyPicker';
import Fretboard from '../../components/Fretboard';
import { Card, Panel, Button, SecButton, Choice, Toggle, Steps, Stat, Flash, MicStatus } from '../../components/ui';

/** Where to show a midi note: the lowest fret ≥ 2 on a string near the middle of the neck. */
function spot(midi) {
  for (let s = 5; s >= 0; s--) { const f = midi - STANDARD[s]; if (f >= 0 && f <= 12) return { s, f }; }
  return { s: 0, f: Math.max(0, midi - STANDARD[0]) };
}

export default function CopyMe() {
  const [keyChoice, setKeyChoice] = useState({ pc: 9, mode: 'minor', alt: false, random: false });
  const [length, setLength] = useState(3);
  const [listen, setListen] = useState(true);
  const [q, setQ] = useState(null);
  const [played, setPlayed] = useState([]);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const [score, setScore] = useState({ good: 0, total: 0 });
  const [flash, setFlash] = useState(null);
  const started = useRef(0);
  const qRef = useRef(q); qRef.current = q;
  const playedRef = useRef(played); playedRef.current = played;

  const playIt = async cur => {
    setBusy(true);
    const secs = await playSequence(cur.midis.map(m => ({ midi: m, beats: 1 })), { bpm: 84 });
    setTimeout(() => setBusy(false), secs * 1000 + 150);
  };

  const next = () => {
    const key = resolveKeyChoice(keyChoice);
    const scale = spellScale(key.tonic, key.mode === 'minor' ? 'minorPentatonic' : 'majorPentatonic');
    const root = 57 + mod12(key.pc - 57); // A3 … G♯4
    const pool = [...scale.map(n => root + mod12(n.pc - key.pc)), root + 12];
    const midis = [root];
    while (midis.length < length) {
      // Small steps sound like real tunes.
      const i = pool.indexOf(midis[midis.length - 1]);
      const j = Math.max(0, Math.min(pool.length - 1, i + [-2, -1, 1, 2][Math.floor(Math.random() * 4)]));
      midis.push(pool[j]);
    }
    const names = midis.map(m => scale.find(n => n.pc === mod12(m))?.name || '');
    const cur = { key, midis, names, scale };
    setQ(cur); setPlayed([]); setDone(false); setShow(false);
    playIt(cur);
  };

  const add = pc => {
    const cur = qRef.current;
    if (!cur || done) return;
    const p = [...playedRef.current, pc];
    setPlayed(p);
    if (p.length >= cur.midis.length) {
      const right = cur.midis.filter((m, i) => mod12(m) === p[i]).length;
      const all = right === cur.midis.length;
      recordAnswer(`copy:${cur.midis.length}`, all);
      setDone(true);
      setFlash({ id: Date.now(), good: all });
      setScore(s => ({ good: s.good + (all ? 1 : 0), total: s.total + 1 }));
    }
  };

  const { status, raw } = usePitch(!!q && listen && !busy && !done, { onNote: ({ pc }) => add(pc) });

  if (!q) {
    return (
      <>
        <Steps steps={['The app plays a few notes. The first one is home.', 'Play them back on your guitar, in order.', 'Stuck? Press “Show me” to see them on the neck.']} />
        <Card className="mt-4 space-y-5">
          <KeyPicker value={keyChoice} onChange={setKeyChoice} />
          <Choice label="How many notes" value={length} onChange={setLength} options={[3, 4, 5, 6].map(n => ({ value: n, label: `${n} notes` }))} />
          <Toggle label="Listen with the mic" hint="Off? Tap the note buttons instead." checked={listen} onChange={setListen} />
          <Button className="w-full" onClick={() => { started.current = performance.now(); next(); }}><Play size={20} /> Start</Button>
        </Card>
      </>
    );
  }

  const marks = show || done ? q.midis.map((m, i) => ({ ...spot(m), label: String(i + 1), kind: i === 0 ? 'root' : 'tone' })) : [];
  return (
    <div className="mt-4 space-y-4">
      <Flash flash={flash}>
        <Card className="space-y-3 text-center">
          <p className="text-meta text-sub">{q.key.name} · first note is home ({q.names[0]})</p>
          <div className="flex justify-center gap-2">
            {q.midis.map((m, i) => {
              const p = played[i];
              const ok = p !== undefined && p === mod12(m);
              return (
                <span key={i} className={`flex h-14 w-14 items-center justify-center rounded-pill border-2 text-row-title ${p === undefined ? (i === played.length ? 'border-accent text-sub' : 'border-line text-dash') : ok ? 'border-mint bg-[rgba(43,201,138,0.18)] text-ink' : 'border-red text-ink'}`}>
                  {done || p !== undefined ? q.names[i] : i + 1}
                </span>
              );
            })}
          </div>
          <p className="text-plan-title text-ink">{busy ? 'Listen…' : done ? (played.every((p, i) => p === mod12(q.midis[i])) ? 'You copied it!' : 'Close! Try the next one.') : 'Your turn!'}</p>
          <div className="flex justify-center gap-2">
            <SecButton onClick={() => { setPlayed([]); setDone(false); playIt(q); }} disabled={busy}><Volume2 size={16} /> Play it again</SecButton>
            <SecButton onClick={() => setShow(true)}><Eye size={16} /> Show me</SecButton>
          </div>
        </Card>
      </Flash>
      {marks.length > 0 && <Card className="px-2 py-3 sm:px-4"><Fretboard marks={marks} frets={12} /></Card>}
      {!listen && !done && (
        <div className="grid grid-cols-6 gap-1.5">
          {q.scale.map(n => <SecButton key={n.pc} className="min-h-[56px] !px-0 text-[18px]" onClick={() => add(n.pc)}>{n.name}</SecButton>)}
        </div>
      )}
      {listen && !done && !busy && <MicStatus status={status} raw={raw} />}
      {done && <Button className="w-full" onClick={next}>Next tune</Button>}
      {done && score.total >= 5 && score.good / score.total >= 0.8 && length < 6 && <Panel className="text-row-title">Too easy? Add one more note.</Panel>}
      <div className="flex items-center justify-between">
        <Stat value={`${score.good}/${score.total}`} label="Copied" />
        <SecButton onClick={() => { if (score.total) logSession({ area: 'ears', drill: 'Copy me', minutes: Math.round((performance.now() - started.current) / 600) / 100, total: score.total, correct: score.good }); setQ(null); setScore({ good: 0, total: 0 }); }}><Square size={16} /> Stop</SecButton>
      </div>
    </div>
  );
}
