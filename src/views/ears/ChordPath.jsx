import { useRef, useState } from 'react';
import { Play, Volume2, Square, Undo2 } from 'lucide-react';
import { chordAtDegree } from '../../lib/theory/chords';
import { playSequence, cadenceEvents, voiceChord } from '../../lib/audio/synth';
import { judgeChord } from '../../lib/audio/chroma';
import { useChroma } from '../../lib/hooks';
import { recordAnswer, logSession } from '../../lib/practice/store';
import KeyPicker, { resolveKeyChoice } from '../../components/KeyPicker';
import { Card, Panel, Button, SecButton, Choice, Segmented, Steps, Stat, Flash, MicStatus } from '../../components/ui';

// Common chords come up more often, like in real songs.
const WEIGHTS = { major: [1, 2, 1, 4, 4, 3, 0], minor: [1, 1, 3, 3, 2, 4, 4] };
const pickDegree = (mode, prev) => {
  const w = WEIGHTS[mode].map((x, i) => (i + 1 === prev ? 0 : x));
  let r = Math.random() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < 7; i++) { r -= w[i]; if (r <= 0) return i + 1; }
  return 1;
};

export default function ChordPath() {
  const [keyChoice, setKeyChoice] = useState({ pc: 0, mode: 'major', alt: false, random: false });
  const [length, setLength] = useState(4);
  const [how, setHow] = useState('tap');
  const [q, setQ] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [checked, setChecked] = useState(false);
  const [score, setScore] = useState({ good: 0, total: 0 });
  const [flash, setFlash] = useState(null);
  const started = useRef(0);
  const qRef = useRef(q); qRef.current = q;
  const ansRef = useRef(answers); ansRef.current = answers;

  const hear = (cur, withCadence = true) => playSequence([
    ...(withCadence ? [...cadenceEvents(cur.key.pc, cur.key.mode), { midis: [], beats: 1 }] : []),
    ...cur.chords.map(c => ({ midis: voiceChord(c.pcs), beats: 1.5 })),
  ], { bpm: 90 });

  const next = () => {
    const key = resolveKeyChoice(keyChoice);
    const degrees = [1];
    while (degrees.length < length) degrees.push(pickDegree(key.mode, degrees[degrees.length - 1]));
    const cur = { key, degrees, chords: degrees.map(d => chordAtDegree(key, d, 'triads')) };
    setQ(cur); setAnswers([1]); setChecked(false);
    hear(cur);
  };

  const check = (ans = answers) => {
    const cur = qRef.current;
    let good = 0;
    cur.degrees.forEach((d, i) => {
      const ok = ans[i] === d;
      if (i > 0) recordAnswer(`path:${cur.key.mode}:${d}`, ok);
      if (ok) good++;
    });
    setChecked(true);
    const all = good === cur.degrees.length;
    setFlash({ id: Date.now(), good: all });
    setScore(s => ({ good: s.good + (all ? 1 : 0), total: s.total + 1 }));
  };

  const tap = d => {
    if (checked || answers.length >= q.degrees.length) return;
    const ans = [...answers, d];
    setAnswers(ans);
    if (ans.length === q.degrees.length) check(ans);
  };

  // "Play them": the mic checks each chord in order.
  const streak = useRef(0);
  const { status, raw } = useChroma(!!q && how === 'play' && !checked, chroma => {
    const cur = qRef.current, ans = ansRef.current;
    if (!chroma || !cur || ans.length >= cur.degrees.length) return;
    const target = cur.chords[ans.length];
    if (judgeChord(chroma, target).ok) {
      if (++streak.current === 3) { streak.current = 0; tap(target.degree); }
    } else streak.current = 0;
  });

  if (!q) {
    return (
      <>
        <Steps steps={['You hear “home”, then a few chords.', 'The first chord is always 1.', 'Tap the number of each chord. Or play them on your guitar!']} />
        <Card className="mt-4 space-y-5">
          <KeyPicker value={keyChoice} onChange={setKeyChoice} />
          <Choice label="How many chords" value={length} onChange={setLength} options={[3, 4, 5].map(n => ({ value: n, label: `${n} chords` }))} />
          <Segmented value={how} onChange={setHow} options={[{ value: 'tap', label: 'Tap the numbers' }, { value: 'play', label: 'Play them' }]} />
          <Button className="w-full" onClick={() => { started.current = performance.now(); next(); }}><Play size={20} /> Start</Button>
        </Card>
      </>
    );
  }

  return (
    <div className="mt-4 space-y-4">
      <Flash flash={flash}>
        <Card className="space-y-3 text-center">
          <p className="text-meta text-sub">{q.key.name}</p>
          <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${q.degrees.length}, minmax(0, 1fr))` }}>
            {q.degrees.map((d, i) => {
              const a = answers[i];
              const ok = checked && a === d;
              const bad = checked && a !== d;
              return (
                <div key={i} className={`flex min-h-[84px] flex-col items-center justify-center rounded-inset border-2 ${ok ? 'border-mint bg-[rgba(43,201,138,0.15)]' : bad ? 'border-red' : i === answers.length ? 'border-accent' : 'border-line'}`}>
                  <span className="text-[28px] font-extrabold text-ink">{a ?? '?'}</span>
                  {checked && <span className="text-badge text-sub">{q.chords[i].name}{bad ? ` (was ${d})` : ''}</span>}
                </div>
              );
            })}
          </div>
          <div className="flex justify-center gap-2">
            <SecButton onClick={() => hear(q, false)}><Volume2 size={16} /> Chords again</SecButton>
            <SecButton onClick={() => hear(q)}>Home + chords</SecButton>
          </div>
        </Card>
      </Flash>
      {how === 'tap' && !checked && (
        <div className="grid grid-cols-7 gap-1.5">
          {[1, 2, 3, 4, 5, 6, 7].map(d => (
            <SecButton key={d} onClick={() => tap(d)} className="min-h-[60px] !px-0 text-[22px]">{d}</SecButton>
          ))}
        </div>
      )}
      {how === 'play' && !checked && (
        <Panel className="space-y-1">
          <p className="text-row-title">Play chord {answers.length + 1}. I am listening.</p>
          <MicStatus status={status} raw={raw} />
          <SecButton onClick={() => check()}>I give up. Show me.</SecButton>
        </Panel>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Stat value={`${score.good}/${score.total}`} label="All right" />
        <div className="flex gap-2">
          {!checked && answers.length > 1 && <SecButton onClick={() => setAnswers(a => a.slice(0, -1))}><Undo2 size={16} /> Undo</SecButton>}
          {checked && <Button size="sm" onClick={next}>Next</Button>}
          <SecButton onClick={() => { if (score.total) logSession({ area: 'ears', drill: 'Chord path', minutes: Math.round((performance.now() - started.current) / 600) / 100, total: score.total, correct: score.good }); setQ(null); setScore({ good: 0, total: 0 }); }}><Square size={16} /> Stop</SecButton>
        </div>
      </div>
    </div>
  );
}
