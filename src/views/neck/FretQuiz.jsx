import { useRef, useState, useEffect } from 'react';
import { Play, Square } from 'lucide-react';
import { mod12, pcName, isBlackKey } from '../../lib/theory/notes';
import { pickItems } from '../../lib/practice/srs';
import { recordAnswer, logSession, useStore } from '../../lib/practice/store';
import { useSettings } from '../../lib/settings';
import Fretboard from '../../components/Fretboard';
import { Card, Button, SecButton, Choice, Segmented, Steps, Stat, Flash } from '../../components/ui';
import { tuningOf, stringLabel, drillName, ms } from './neckUtil';

const MAX = 12;

export default function FretQuiz() {
  const { settings } = useSettings();
  const store = useStore();
  const tuning = tuningOf(settings);
  const [way, setWay] = useState('name');
  const [notes, setNotes] = useState('natural');
  const [q, setQ] = useState(null);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState({ good: 0, total: 0 });
  const [flash, setFlash] = useState(null);
  const t0 = useRef(0);
  const started = useRef(0);

  const next = prevId => {
    const pcs = Array.from({ length: 12 }, (_, i) => i).filter(p => notes === 'all' || !isBlackKey(p));
    const pool = [0, 1, 2, 3, 4, 5].flatMap(s => pcs.map(p => `note:${s}:${p}`));
    const [id] = pickItems(pool, store.items, 1, { avoid: prevId });
    const [, s, pc] = id.split(':').map(Number);
    const frets = [];
    for (let f = 0; f <= MAX; f++) if (mod12(tuning[s] + f) === pc) frets.push(f);
    setQ({ id, s, pc, f: frets[Math.floor(Math.random() * frets.length)], name: drillName(pc, settings.accidentals) });
    setPicked(null);
    t0.current = performance.now();
  };

  useEffect(() => {
    if (!picked?.good) return;
    const t = setTimeout(() => next(q.id), 900);
    return () => clearTimeout(t);
  }, [picked]); // eslint-disable-line react-hooks/exhaustive-deps

  const answer = (good, extra = {}) => {
    if (picked) return;
    recordAnswer(q.id, good, ms(t0.current));
    setPicked({ good, ...extra });
    setScore(s => ({ good: s.good + (good ? 1 : 0), total: s.total + 1 }));
    setFlash({ id: Date.now(), good });
  };

  if (!q) {
    return (
      <>
        <Steps steps={['“Name it”: the app shows a dot. Tap its note name.', '“Find it”: the app says a note. Tap it on the neck.', 'Notes you miss come back more often.']} />
        <Card className="mt-4 space-y-5">
          <Segmented value={way} onChange={setWay} options={[{ value: 'name', label: 'Name it' }, { value: 'find', label: 'Find it' }]} />
          <Choice label="Which notes?" value={notes} onChange={setNotes} options={[{ value: 'natural', label: 'Plain notes (A to G)' }, { value: 'all', label: 'With ♯ and ♭ too' }]} />
          <Button className="w-full" onClick={() => { started.current = performance.now(); next(); }}><Play size={20} /> Start</Button>
        </Card>
      </>
    );
  }

  const pref = settings.accidentals;
  const nameOptions = Array.from({ length: 12 }, (_, p) => p).filter(p => notes === 'all' || !isBlackKey(p));
  const marks = way === 'name'
    ? [{ s: q.s, f: q.f, label: picked ? q.name : '?', kind: picked ? (picked.good ? 'hit' : 'target') : 'target' }]
    : picked
      ? [{ s: q.s, f: q.f, label: q.name, kind: 'hit' }, ...(!picked.good ? [{ s: picked.s, f: picked.f, label: '✕', kind: 'miss' }] : [])]
      : [];

  return (
    <div className="mt-4 space-y-4">
      <Flash flash={flash}>
        <Card className="text-center">
          {way === 'name'
            ? <p className="text-plan-title text-ink">What note is the yellow dot?</p>
            : <><p className="text-copy text-body">Tap</p><p className="text-huge text-ink">{q.name}</p><p className="text-row-title text-ink">on {stringLabel(q.s, tuning, pref)}</p></>}
        </Card>
      </Flash>
      <Card className="px-2 py-3 sm:px-4">
        <Fretboard marks={marks} frets={MAX}
          onTap={way === 'find' ? (s, f) => answer(s === q.s && mod12(tuning[s] + f) === q.pc, { s, f }) : undefined} />
      </Card>
      {way === 'name' && (
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
          {nameOptions.map(p => {
            const right = picked && p === q.pc;
            const wrong = picked && picked.pc === p && !right;
            return (
              <SecButton key={p} disabled={!!picked} onClick={() => answer(p === q.pc, { pc: p })}
                className={`min-h-[56px] text-[18px] ${right ? '!border-mint !bg-[rgba(43,201,138,0.18)] !opacity-100' : ''} ${wrong ? '!border-red !opacity-100' : ''}`}>
                {pcName(p, pref)}
              </SecButton>
            );
          })}
        </div>
      )}
      <div className="flex items-center justify-between">
        <Stat value={`${score.good}/${score.total}`} label="Right" />
        <div className="flex gap-2">
          {picked && !picked.good && <Button size="sm" onClick={() => next(q.id)}>Next</Button>}
          <SecButton onClick={() => { if (score.total) logSession({ area: 'neck', drill: 'Tap quiz', minutes: Math.round((performance.now() - started.current) / 600) / 100, total: score.total, correct: score.good }); setQ(null); setScore({ good: 0, total: 0 }); }}>
            <Square size={16} /> Stop
          </SecButton>
        </div>
      </div>
    </div>
  );
}
