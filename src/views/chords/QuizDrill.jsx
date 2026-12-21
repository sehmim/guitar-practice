import { useEffect, useRef, useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import { chordAtDegree } from '../../lib/theory/chords';
import { recordAnswer, logSession } from '../../lib/practice/store';
import { usePedalKeys } from '../../lib/hooks';
import KeyPicker, { resolveKeyChoice } from '../../components/KeyPicker';
import { Card, Panel, Button, SecButton, Choice, Steps, Stat, Flash } from '../../components/ui';

const TIME = 6000;
const shuffle = a => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

function makeQuestion(keyChoice, way, prevDegree) {
  const key = resolveKeyChoice(keyChoice);
  let degree;
  do { degree = 1 + Math.floor(Math.random() * 7); } while (degree === prevDegree);
  const chords = [1, 2, 3, 4, 5, 6, 7].map(d => chordAtDegree(key, d));
  return { key, degree, chord: chords[degree - 1], way, options: shuffle(chords), shownAt: performance.now() };
}

export default function QuizDrill() {
  const [keyChoice, setKeyChoice] = useState({ pc: 0, mode: 'major', alt: false, random: false });
  const [way, setWay] = useState('toName');
  const [q, setQ] = useState(null);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState({ good: 0, total: 0 });
  const [left, setLeft] = useState(TIME);
  const [flash, setFlash] = useState(null);
  const startRef = useRef(0);

  const next = () => { setPicked(null); setLeft(TIME); setQ(prev => makeQuestion(keyChoice, way, prev?.degree)); };

  useEffect(() => {
    if (!q || picked) return;
    const id = setInterval(() => {
      const l = TIME - (performance.now() - q.shownAt);
      setLeft(l);
      if (l <= 0) choose(null);
    }, 100);
    return () => clearInterval(id);
  }, [q, picked]); // eslint-disable-line react-hooks/exhaustive-deps

  const choose = opt => {
    if (!q || picked) return;
    const good = !!opt && opt.degree === q.degree;
    setPicked(opt || { none: true });
    setScore(s => ({ good: s.good + (good ? 1 : 0), total: s.total + 1 }));
    setFlash({ id: Date.now(), good });
    recordAnswer(`quiz:${q.key.mode}:${q.degree}`, good, performance.now() - q.shownAt);
  };

  usePedalKeys({ onGood: () => picked && next(), enabled: !!q });

  const stop = () => {
    if (score.total) logSession({ area: 'chords', drill: 'Number quiz', minutes: Math.round((performance.now() - startRef.current) / 600) / 100, total: score.total, correct: score.good });
    setQ(null);
    setScore({ good: 0, total: 0 });
  };

  if (!q) {
    return (
      <>
        <Steps steps={['The app shows a key, like "G major".', 'It asks for a number, like 5.', 'Tap the chord that goes with it. Be quick!']} />
        <Card className="mt-4 space-y-5">
          <KeyPicker value={keyChoice} onChange={setKeyChoice} allowModeRandom />
          <Choice label="Question" value={way} onChange={setWay} options={[
            { value: 'toName', label: 'Number → chord' }, { value: 'toNumber', label: 'Chord → number' },
          ]} />
          <Button className="w-full" onClick={() => { startRef.current = performance.now(); next(); }}><Play size={20} /> Start</Button>
        </Card>
        <RefTable keyChoice={keyChoice} />
      </>
    );
  }

  const good = picked && !picked.none && picked.degree === q.degree;
  return (
    <div className="mt-4 space-y-4">
      <Flash flash={flash}>
        <Card className="text-center">
          <p className="text-meta text-sub">{q.key.name}</p>
          {q.way === 'toName'
            ? <p className="mt-1 text-copy text-body">Which chord is number</p>
            : <p className="mt-1 text-copy text-body">What number is</p>}
          <p className="text-huge text-ink">{q.way === 'toName' ? q.degree : q.chord.name}</p>
          <div className="mx-auto mt-3 h-2 max-w-xs overflow-hidden rounded-pill bg-fill">
            <div className="h-full rounded-pill bg-accent transition-[width] duration-100" style={{ width: `${Math.max(0, (left / TIME) * 100)}%` }} />
          </div>
        </Card>
      </Flash>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {(q.way === 'toName' ? q.options : [...q.options].sort((a, b) => a.degree - b.degree)).map(o => {
          const isAnswer = picked && o.degree === q.degree;
          const isWrongPick = picked && picked.degree === o.degree && !isAnswer;
          return (
            <SecButton key={o.degree} onClick={() => choose(o)} disabled={!!picked}
              className={`min-h-[64px] text-[22px] ${isAnswer ? '!border-mint !bg-[rgba(43,201,138,0.18)] !opacity-100' : ''} ${isWrongPick ? '!border-red !opacity-100' : ''}`}>
              {q.way === 'toName' ? o.name : o.degree}
            </SecButton>
          );
        })}
      </div>
      {picked && (
        <Panel className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-row-title">
            {good ? 'Yes!' : picked.none ? 'Time is up.' : 'Not quite.'} {q.chord.name} is number {q.degree} in {q.key.short}.
          </span>
          <Button size="sm" onClick={next}>Next</Button>
        </Panel>
      )}
      <div className="flex items-center justify-between">
        <Stat value={`${score.good}/${score.total}`} label="Right" />
        <SecButton onClick={stop}><RotateCcw size={16} /> Stop</SecButton>
      </div>
    </div>
  );
}

function RefTable({ keyChoice }) {
  if (keyChoice.random || keyChoice.mode === 'random') return null;
  const key = resolveKeyChoice(keyChoice);
  return (
    <Card className="mt-4">
      <h3 className="text-row-title text-ink">Cheat sheet: {key.name}</h3>
      <div className="mt-3 grid grid-cols-7 gap-1 text-center">
        {[1, 2, 3, 4, 5, 6, 7].map(d => {
          const c = chordAtDegree(key, d);
          return (
            <div key={d} className="rounded-inset bg-pf px-0.5 py-2 text-pastel-ink dark:bg-tile dark:text-ink">
              <div className="text-badge">{c.roman}</div>
              <div className="text-row-title">{d}</div>
              <div className="text-[13px] font-extrabold">{c.name}</div>
            </div>
          );
        })}
      </div>
      <p className="mt-2 text-meta text-sub">Big letters (I, IV) are happy major chords. Small letters (ii, vi) are sad minor chords.</p>
    </Card>
  );
}
