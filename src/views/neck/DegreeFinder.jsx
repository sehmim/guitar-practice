import { useEffect, useRef, useState } from 'react';
import { Play, Square, SkipForward } from 'lucide-react';
import { spellScale } from '../../lib/theory/scales';
import { mod12 } from '../../lib/theory/notes';
import { recordAnswer, logSession, useStore } from '../../lib/practice/store';
import { pickItems } from '../../lib/practice/srs';
import { usePitch, usePedalKeys } from '../../lib/hooks';
import { useSettings } from '../../lib/settings';
import KeyPicker, { resolveKeyChoice } from '../../components/KeyPicker';
import Fretboard from '../../components/Fretboard';
import { Card, Panel, Button, SecButton, Toggle, Steps, MicStatus, Stat, Flash } from '../../components/ui';
import { tuningOf, marksFor, ms } from './neckUtil';

export default function DegreeFinder() {
  const { settings } = useSettings();
  const store = useStore();
  const tuning = tuningOf(settings);
  const [keyChoice, setKeyChoice] = useState({ pc: 9, mode: 'major', alt: false, random: false });
  const [showHome, setShowHome] = useState(true);
  const [listen, setListen] = useState(true);
  const [q, setQ] = useState(null);
  const [res, setRes] = useState(null);
  const [score, setScore] = useState({ good: 0, total: 0 });
  const [flash, setFlash] = useState(null);
  const t0 = useRef(0);
  const started = useRef(0);
  const qRef = useRef(q); qRef.current = q;
  const resRef = useRef(res); resRef.current = res;

  const next = () => {
    const key = qRef.current && !keyChoice.random ? qRef.current.key : resolveKeyChoice(keyChoice);
    const scale = spellScale(key.tonic, key.mode);
    const pool = scale.slice(1).map(n => `deg-neck:${key.mode}:${n.label}`);
    const [id] = pickItems(pool, store.items, 1, { avoid: qRef.current?.id });
    const label = id.split(':')[2];
    const note = scale.find(n => n.label === label);
    setQ({ id, key, scale, note });
    setRes(null);
    t0.current = performance.now();
  };

  const judge = (good, s, f) => {
    if (!qRef.current || resRef.current) return;
    recordAnswer(qRef.current.id, good, ms(t0.current), { fast: 3000, slow: 8000 });
    setRes({ good, s, f });
    setScore(x => ({ good: x.good + (good ? 1 : 0), total: x.total + 1 }));
    setFlash({ id: Date.now(), good });
  };

  useEffect(() => {
    if (!res?.good) return;
    const t = setTimeout(next, 1100);
    return () => clearTimeout(t);
  }, [res]); // eslint-disable-line react-hooks/exhaustive-deps

  const { status, raw } = usePitch(!!q && listen, { onNote: ({ pc }) => qRef.current && pc === qRef.current.note.pc && judge(true) });
  usePedalKeys({ onGood: () => q && next(), enabled: !!q });

  if (!q) {
    return (
      <>
        <Steps steps={['Pick a key. The home note is number 1.', 'The app asks for a number, like “the 5”.', 'Play it or tap it. Any spot on the neck is fine.']} />
        <Card className="mt-4 space-y-5">
          <KeyPicker value={keyChoice} onChange={setKeyChoice} />
          <Toggle label="Show the home notes" hint="Black dots mark every 1. Count up from there." checked={showHome} onChange={setShowHome} />
          <Toggle label="Listen with the mic" checked={listen} onChange={setListen} />
          <Button className="w-full" onClick={() => { started.current = performance.now(); next(); }}><Play size={20} /> Start</Button>
        </Card>
      </>
    );
  }

  const homeMarks = showHome ? marksFor(tuning, { [q.key.pc]: { label: '1', kind: 'root' } }, { frets: 12 }) : [];
  const answerMarks = res ? marksFor(tuning, { [q.note.pc]: { label: q.note.label, kind: 'hit' } }, { frets: 12 }) : [];
  const missMark = res && !res.good && res.s != null ? [{ s: res.s, f: res.f, label: '✕', kind: 'miss' }] : [];

  return (
    <div className="mt-4 space-y-4">
      <Flash flash={flash}>
        <Card className="text-center">
          <p className="text-meta text-sub">{q.key.name}</p>
          <p className="text-copy text-body">Find the</p>
          <p className="text-huge text-ink">{q.note.label}</p>
          {res && <p className="text-row-title text-ink">The {q.note.label} of {q.key.short} is {q.note.name}.</p>}
        </Card>
      </Flash>
      <Card className="px-2 py-3 sm:px-4">
        <Fretboard marks={[...homeMarks, ...answerMarks, ...missMark]} frets={12}
          onTap={(s, f) => judge(mod12(tuning[s] + f) === q.note.pc, s, f)} />
      </Card>
      {res && !res.good && <Panel className="flex items-center justify-between"><span className="text-row-title">Green dots show every {q.note.name}.</span><Button size="sm" onClick={next}><SkipForward size={16} /> Next</Button></Panel>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Stat value={`${score.good}/${score.total}`} label="Right" />
        {listen && <MicStatus status={status} raw={raw} />}
        <div className="flex gap-2">
          {!res && <SecButton onClick={() => judge(false)}>Show me</SecButton>}
          <SecButton onClick={() => { if (score.total) logSession({ area: 'neck', drill: 'Find numbers', key: q.key.name, minutes: Math.round((performance.now() - started.current) / 600) / 100, total: score.total, correct: score.good }); setQ(null); setScore({ good: 0, total: 0 }); }}><Square size={16} /> Stop</SecButton>
        </div>
      </div>
    </div>
  );
}
