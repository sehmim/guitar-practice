import { useRef, useState } from 'react';
import { Play, Volume2, Square } from 'lucide-react';
import { QUALITIES, chordPcs } from '../../lib/theory/chords';
import { playChordPcs } from '../../lib/audio/synth';
import { recordAnswer, logSession, useStore } from '../../lib/practice/store';
import { pickItems } from '../../lib/practice/srs';
import { Card, Button, SecButton, Choice, Steps, Stat, Flash } from '../../components/ui';

const LEVELS = {
  1: ['maj', 'min'],
  2: ['maj', 'min', '7', 'dim'],
  3: ['maj', 'min', '7', 'maj7', 'm7', 'dim', 'sus4', 'aug'],
};

export default function Colors() {
  const store = useStore();
  const [level, setLevel] = useState(1);
  const [q, setQ] = useState(null);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState({ good: 0, total: 0 });
  const [flash, setFlash] = useState(null);
  const t0 = useRef(0);
  const started = useRef(0);

  const next = prev => {
    const [id] = pickItems(LEVELS[level].map(x => `qual:${x}`), store.items, 1, { avoid: prev?.id });
    const quality = id.split(':')[1];
    const cur = { id, quality, pcs: chordPcs(Math.floor(Math.random() * 12), quality) };
    setQ(cur); setPicked(null);
    playChordPcs(cur.pcs, { gap: 0.03 });
    t0.current = performance.now() + 800;
  };

  const answer = x => {
    if (picked) return;
    const good = x === q.quality;
    setPicked(x);
    setScore(s => ({ good: s.good + (good ? 1 : 0), total: s.total + 1 }));
    setFlash({ id: Date.now(), good });
    recordAnswer(q.id, good, performance.now() - t0.current, { fast: 3000, slow: 7000 });
  };

  if (!q) {
    return (
      <>
        <Steps steps={['The app plays a chord.', 'How does it feel? Happy? Sad? Spooky?', 'Pick the feeling. Each feeling is a kind of chord.']} />
        <Card className="mt-4 space-y-5">
          <Choice label="Chords" value={level} onChange={setLevel} options={[
            { value: 1, label: 'Happy or sad' }, { value: 2, label: '+ bluesy and spooky' }, { value: 3, label: 'All 8' },
          ]} />
          <Button className="w-full" onClick={() => { started.current = performance.now(); next(); }}><Play size={20} /> Start</Button>
        </Card>
      </>
    );
  }

  return (
    <div className="mt-4 space-y-4">
      <Flash flash={flash}>
        <Card className="text-center">
          <p className="py-2 text-plan-title text-ink">{!picked ? 'How does it feel?' : picked === q.quality ? 'Yes!' : `It was ${QUALITIES[q.quality].kid.toLowerCase()} (${QUALITIES[q.quality].name.toLowerCase()})`}</p>
          <SecButton onClick={() => playChordPcs(q.pcs, { gap: 0.03 })}><Volume2 size={16} /> Hear again</SecButton>
        </Card>
      </Flash>
      <div className="grid grid-cols-2 gap-2">
        {LEVELS[level].map(x => {
          const right = picked && x === q.quality;
          const wrong = picked === x && !right;
          return (
            <SecButton key={x} disabled={!!picked} onClick={() => answer(x)}
              className={`min-h-[68px] flex-col !gap-0 ${right ? '!border-mint !bg-[rgba(43,201,138,0.18)] !opacity-100' : ''} ${wrong ? '!border-red !opacity-100' : ''}`}>
              <span className="text-[19px] font-extrabold">{QUALITIES[x].kid}</span>
              <span className="text-meta font-medium text-sub">{QUALITIES[x].name}</span>
            </SecButton>
          );
        })}
      </div>
      {picked && (
        <div className="flex gap-2">
          {picked !== q.quality && <SecButton className="flex-1" onClick={() => playChordPcs(chordPcs(q.pcs[0], picked), { gap: 0.03 })}><Volume2 size={16} /> Hear what I picked</SecButton>}
          <Button className="flex-1" size="sm" onClick={() => next(q)}>Next</Button>
        </div>
      )}
      <div className="flex items-center justify-between">
        <Stat value={`${score.good}/${score.total}`} label="Right" />
        <SecButton onClick={() => { if (score.total) logSession({ area: 'ears', drill: 'Chord colors', minutes: Math.round((performance.now() - started.current) / 600) / 100, total: score.total, correct: score.good }); setQ(null); setScore({ good: 0, total: 0 }); }}><Square size={16} /> Stop</SecButton>
      </div>
    </div>
  );
}
