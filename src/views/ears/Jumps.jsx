import { useRef, useState } from 'react';
import { Play, Volume2, Square } from 'lucide-react';
import { INTERVALS, pcName, mod12 } from '../../lib/theory/notes';
import { pluck, strum } from '../../lib/audio/synth';
import { resumeCtx, getCtx } from '../../lib/audio/engine';
import { recordAnswer, logSession, useStore } from '../../lib/practice/store';
import { pickItems } from '../../lib/practice/srs';
import Fretboard from '../../components/Fretboard';
import { STANDARD } from '../../lib/guitar/tuning';
import { Card, Panel, Button, SecButton, Choice, Steps, Stat, Flash } from '../../components/ui';

const SETS = {
  easy: [4, 7, 12, 5],
  middle: [2, 3, 4, 5, 7, 9, 12],
  all: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
};

export default function Jumps() {
  const store = useStore();
  const [set, setSet] = useState('easy');
  const [dir, setDir] = useState('up');
  const [q, setQ] = useState(null);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState({ good: 0, total: 0 });
  const [flash, setFlash] = useState(null);
  const t0 = useRef(0);
  const started = useRef(0);

  const sound = async cur => {
    await resumeCtx();
    const t = getCtx().currentTime + 0.05;
    const a = cur.low, b = cur.low + cur.semis;
    if (cur.dir === 'together') strum([a, b], { when: t, gap: 0, gain: 0.45 });
    else if (cur.dir === 'down') { pluck(b, { when: t, dur: 0.9 }); pluck(a, { when: t + 0.9, dur: 1.2 }); }
    else { pluck(a, { when: t, dur: 0.9 }); pluck(b, { when: t + 0.9, dur: 1.2 }); }
  };

  const next = prev => {
    const [id] = pickItems(SETS[set].map(s => `int:${s}`), store.items, 1, { avoid: prev?.id });
    const semis = Number(id.split(':')[1]);
    const d = dir === 'mix' ? ['up', 'down', 'together'][Math.floor(Math.random() * 3)] : dir;
    const cur = { id, semis, dir: d, low: 48 + Math.floor(Math.random() * 12) };
    setQ(cur);
    setPicked(null);
    sound(cur);
    t0.current = performance.now() + 1800;
  };

  const answer = s => {
    if (picked !== null) return;
    const good = s === q.semis;
    setPicked(s);
    setScore(x => ({ good: x.good + (good ? 1 : 0), total: x.total + 1 }));
    setFlash({ id: Date.now(), good });
    recordAnswer(q.id, good, performance.now() - t0.current, { fast: 3000, slow: 7000 });
  };

  if (!q) {
    return (
      <>
        <Steps steps={['The app plays two notes.', 'Is it a small jump or a big jump? Pick the answer.', 'Then see the jump on the neck. Same string, count the frets!']} />
        <Card className="mt-4 space-y-5">
          <Choice label="Jumps" value={set} onChange={setSet} options={[{ value: 'easy', label: 'Easy 4' }, { value: 'middle', label: 'More' }, { value: 'all', label: 'All 12' }]} />
          <Choice label="How they play" value={dir} onChange={setDir} options={[{ value: 'up', label: 'Going up' }, { value: 'down', label: 'Going down' }, { value: 'together', label: 'Both at once' }, { value: 'mix', label: 'Mix' }]} />
          <Button className="w-full" onClick={() => { started.current = performance.now(); next(); }}><Play size={20} /> Start</Button>
        </Card>
      </>
    );
  }

  // Show the jump on one string: the highest string where both notes fit.
  let s = 0;
  for (let k = 5; k >= 0; k--) if (q.low >= STANDARD[k] && q.low - STANDARD[k] + q.semis <= 15) { s = k; break; }
  const f1 = q.low - STANDARD[s], f2 = q.low + q.semis - STANDARD[s];
  return (
    <div className="mt-4 space-y-4">
      <Flash flash={flash}>
        <Card className="text-center">
          <p className="py-2 text-plan-title text-ink">{picked === null ? 'How far is the jump?' : picked === q.semis ? 'Yes!' : `It was: ${INTERVALS[q.semis].name}`}</p>
          <SecButton onClick={() => sound(q)}><Volume2 size={16} /> Hear again</SecButton>
        </Card>
      </Flash>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {SETS[set].slice().sort((a, b) => a - b).map(semis => {
          const right = picked !== null && semis === q.semis;
          const wrong = picked === semis && !right;
          return (
            <SecButton key={semis} disabled={picked !== null} onClick={() => answer(semis)}
              className={`min-h-[64px] flex-col !items-start !gap-0 !px-4 text-left ${right ? '!border-mint !bg-[rgba(43,201,138,0.18)] !opacity-100' : ''} ${wrong ? '!border-red !opacity-100' : ''}`}>
              <span className="text-row-title">{INTERVALS[semis].name}</span>
              <span className="text-meta font-medium text-sub">{INTERVALS[semis].kid}</span>
            </SecButton>
          );
        })}
      </div>
      {picked !== null && (
        <>
          <Card className="px-2 py-3 sm:px-4">
            <Fretboard frets={15} marks={[
              { s, f: f1, label: pcName(mod12(q.low)), kind: 'root' },
              { s, f: f2, label: pcName(mod12(q.low + q.semis)), kind: 'hit' },
            ]} />
          </Card>
          <Panel className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-row-title">{q.semis} {q.semis === 1 ? 'fret' : 'frets'} apart on one string.</span>
            <Button size="sm" onClick={() => next(q)}>Next</Button>
          </Panel>
        </>
      )}
      <div className="flex items-center justify-between">
        <Stat value={`${score.good}/${score.total}`} label="Right" />
        <SecButton onClick={() => { if (score.total) logSession({ area: 'ears', drill: 'Note jumps', minutes: Math.round((performance.now() - started.current) / 600) / 100, total: score.total, correct: score.good }); setQ(null); setScore({ good: 0, total: 0 }); }}><Square size={16} /> Stop</SecButton>
      </div>
    </div>
  );
}
