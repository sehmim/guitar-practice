import { useEffect, useRef, useState } from 'react';
import { Play, Square, SkipForward } from 'lucide-react';
import { mod12, pcName, isBlackKey } from '../../lib/theory/notes';
import { fretsForPc } from '../../lib/guitar/tuning';
import { pickItems } from '../../lib/practice/srs';
import { recordAnswer, logSession, useStore } from '../../lib/practice/store';
import { usePitch, useWakeLock, usePedalKeys } from '../../lib/hooks';
import { useSettings } from '../../lib/settings';
import Fretboard from '../../components/Fretboard';
import { Card, Panel, Button, SecButton, Choice, Toggle, Steps, MicStatus, Stat, Flash } from '../../components/ui';
import { tuningOf, stringLabel, drillName, ms } from './neckUtil';

const MAX_FRET = 12;

export default function NoteFinder() {
  const { settings } = useSettings();
  const store = useStore();
  const tuning = tuningOf(settings);
  const [strings, setStrings] = useState('all');
  const [notes, setNotes] = useState('natural');
  const [listen, setListen] = useState(true);
  const [q, setQ] = useState(null);
  const [result, setResult] = useState(null); // { good, s, f }
  const [score, setScore] = useState({ good: 0, total: 0 });
  const [flash, setFlash] = useState(null);
  const t0 = useRef(0);
  const started = useRef(0);
  const qRef = useRef(q); qRef.current = q;
  const resRef = useRef(result); resRef.current = result;
  useWakeLock(!!q);

  const pool = () => {
    const ss = strings === 'all' ? [0, 1, 2, 3, 4, 5] : [Number(strings)];
    const pcs = Array.from({ length: 12 }, (_, i) => i).filter(p => notes === 'all' || !isBlackKey(p));
    return ss.flatMap(s => pcs.map(p => `note:${s}:${p}`));
  };

  const next = () => {
    const [id] = pickItems(pool(), store.items, 1, { avoid: qRef.current?.id });
    const [, s, p] = id.split(':').map(Number);
    setQ({ id, s, pc: p, name: drillName(p, settings.accidentals) });
    setResult(null);
    t0.current = performance.now();
  };

  const judge = (good, s, f) => {
    const cur = qRef.current;
    if (!cur || resRef.current) return;
    recordAnswer(cur.id, good, ms(t0.current), { fast: 3000, slow: 8000 });
    setResult({ good, s, f });
    setScore(sc => ({ good: sc.good + (good ? 1 : 0), total: sc.total + 1 }));
    setFlash({ id: Date.now(), good });
  };

  // Auto-advance after a right answer.
  useEffect(() => {
    if (!result?.good) return;
    const t = setTimeout(next, 1100);
    return () => clearTimeout(t);
  }, [result]); // eslint-disable-line react-hooks/exhaustive-deps

  const { status, raw, reading } = usePitch(!!q && listen, {
    onNote: ({ midi, pc }) => {
      const cur = qRef.current;
      if (!cur || resRef.current) return;
      const f = midi - tuning[cur.s];
      if (pc === cur.pc && f >= 0 && f <= MAX_FRET + 2) judge(true, cur.s, f);
    },
  });

  usePedalKeys({ onGood: () => q && next(), enabled: !!q });

  const onTap = (s, f) => {
    const cur = qRef.current;
    if (!cur || resRef.current) return;
    judge(s === cur.s && mod12(tuning[s] + f) === cur.pc, s, f);
  };

  const stop = () => {
    if (score.total) logSession({ area: 'neck', drill: 'Find notes', minutes: Math.round((performance.now() - started.current) / 600) / 100, total: score.total, correct: score.good });
    setQ(null); setScore({ good: 0, total: 0 });
  };

  if (!q) {
    return (
      <>
        <Steps steps={['The app says a note and a string. Like “C on string 5”.', 'Play it on your guitar. The app listens.', 'No mic? Tap the spot on the neck instead.']} />
        <Card className="mt-4 space-y-5">
          <Choice label="Which strings?" value={strings} onChange={setStrings} options={[
            { value: 'all', label: 'All of them' },
            ...[0, 1, 2, 3, 4, 5].map(s => ({ value: String(s), label: `String ${6 - s}` })),
          ]} />
          <Choice label="Which notes?" value={notes} onChange={setNotes} options={[
            { value: 'natural', label: 'Plain notes (A to G)' }, { value: 'all', label: 'With ♯ and ♭ too' },
          ]} />
          <Toggle label="Listen with the mic" checked={listen} onChange={setListen} />
          <Button className="w-full" onClick={() => { started.current = performance.now(); next(); }}><Play size={20} /> Start</Button>
        </Card>
      </>
    );
  }

  const answerFrets = fretsForPc(tuning, q.s, q.pc, MAX_FRET);
  const marks = result
    ? [
        ...answerFrets.map(f => ({ s: q.s, f, label: q.name, kind: 'hit' })),
        ...(!result.good && result.s != null ? [{ s: result.s, f: result.f, label: '✕', kind: 'miss' }] : []),
      ]
    : [{ s: q.s, f: 0, label: null, kind: 'ghost' }];

  return (
    <div className="mt-4 space-y-4">
      <Flash flash={flash}>
        <Card className="text-center">
          <p className="text-copy text-body">Play</p>
          <p className="text-huge text-ink">{q.name}</p>
          <p className="text-row-title text-ink">on {stringLabel(q.s, tuning, settings.accidentals)}</p>
          {reading && !result && <p className="mt-1 text-meta text-sub">I hear: {pcName(reading.pc, settings.accidentals === 'flat' ? 'flat' : 'sharp')}</p>}
        </Card>
      </Flash>
      <Card className="px-2 py-3 sm:px-4">
        <Fretboard marks={marks} frets={MAX_FRET} onTap={onTap} ariaLabel="Neck. Tap the fret to answer." />
      </Card>
      {result && !result.good && (
        <Panel className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-row-title">{q.name} is at fret {answerFrets.join(' and ')} on this string.</span>
          <Button size="sm" onClick={next}><SkipForward size={16} /> Next</Button>
        </Panel>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Stat value={`${score.good}/${score.total}`} label="Right" />
        {listen && <MicStatus status={status} raw={raw} />}
        <div className="flex gap-2">
          {!result && <SecButton onClick={() => judge(false, null, null)}>Show me</SecButton>}
          <SecButton onClick={stop}><Square size={16} /> Stop</SecButton>
        </div>
      </div>
    </div>
  );
}
