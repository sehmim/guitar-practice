import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Volume2 } from 'lucide-react';
import { progressionChords } from '../../lib/theory/chords';
import { triadShapes, nearestShape, STRING_SETS } from '../../lib/guitar/triads';
import { STANDARD } from '../../lib/guitar/tuning';
import { judgeChord } from '../../lib/audio/chroma';
import { strum } from '../../lib/audio/synth';
import { resumeCtx } from '../../lib/audio/engine';
import { useChroma } from '../../lib/hooks';
import { recordAnswer } from '../../lib/practice/store';
import KeyPicker, { resolveKeyChoice } from '../../components/KeyPicker';
import Fretboard from '../../components/Fretboard';
import { Card, Panel, SecButton, Choice, Toggle, Steps, MicStatus } from '../../components/ui';

const PATTERNS = {
  'I IV V I': ['I', 'IV', 'V', 'I'],
  'I vi IV V': ['I', 'vi', 'IV', 'V'],
  'i iv v i': ['i', 'iv', 'v', 'i'],
};

export default function Triads() {
  const [keyChoice, setKeyChoice] = useState({ pc: 7, mode: 'major', alt: false, random: false });
  const [setId, setSetId] = useState('top');
  const [pattern, setPattern] = useState('I IV V I');
  const [idx, setIdx] = useState(0);
  const [listen, setListen] = useState(false);
  const [good, setGood] = useState({});
  const key = resolveKeyChoice({ ...keyChoice, random: false });
  const romans = PATTERNS[pattern];
  const chords = progressionChords(key, romans);
  const set = STRING_SETS.find(s => s.id === setId);

  // A walk through the neck: each chord uses the shape nearest the last one.
  const path = [];
  let prev = null;
  chords.forEach(c => {
    const shapes = triadShapes(c.pcs.slice(0, 3), set.strings, { labels: ['1', '3', '5'] });
    const pick = nearestShape(shapes, prev);
    path.push({ chord: c, shapes, pick });
    prev = pick;
  });
  const cur = path[idx % path.length];
  const marks = [
    ...cur.shapes.filter(s => s !== cur.pick).flatMap(s => s.frets.map((f, i) => ({ s: s.strings[i], f, label: s.tones[i], kind: 'dim' }))),
    ...cur.pick.frets.map((f, i) => ({ s: cur.pick.strings[i], f, label: cur.pick.tones[i], kind: cur.pick.tones[i] === '1' ? 'root' : 'tone' })),
  ];

  const streak = useRef(0);
  const { status, raw } = useChroma(listen, chroma => {
    if (!chroma) return;
    if (judgeChord(chroma, cur.chord).ok) {
      if (++streak.current === 3) {
        recordAnswer(`triad:${cur.chord.quality}:${setId}`, true);
        setGood(g => ({ ...g, [idx]: true }));
        setTimeout(() => setIdx(i => (i + 1) % path.length), 500);
      }
    } else streak.current = 0;
  });

  const hear = async () => {
    await resumeCtx();
    strum(cur.pick.frets.map((f, i) => STANDARD[cur.pick.strings[i]] + f), { gap: 0.03 });
  };

  return (
    <>
      <Steps defaultOpen={false} steps={[
        'A little chord uses just 3 strings.',
        'The same chord lives in many places on the neck.',
        'Move to the closest shape for the next chord. Your hand barely moves!',
      ]} />
      <Card className="mt-4 space-y-4">
        <KeyPicker value={keyChoice} onChange={v => { setKeyChoice({ ...v, random: false }); setPattern(v.mode === 'minor' ? 'i iv v i' : 'I IV V I'); setIdx(0); setGood({}); }} allowRandom={false} />
        <Choice label="Strings" value={setId} onChange={v => { setSetId(v); setGood({}); }} options={STRING_SETS.map(s => ({ value: s.id, label: s.name }))} />
        <Choice label="Chords" value={pattern} onChange={v => { setPattern(v); setIdx(0); setGood({}); }}
          options={Object.keys(PATTERNS).filter(p => (keyChoice.mode === 'minor') === p.startsWith('i ')).map(p => ({ value: p, label: p }))} />
      </Card>
      <div className="mt-4 grid grid-cols-4 gap-2">
        {path.map((p, i) => (
          <button key={i} onClick={() => setIdx(i)}
            className={`rounded-inset border px-2 py-2 text-center transition ${i === idx ? 'border-accent bg-surface ring-2 ring-accent' : 'border-line bg-tile'} ${good[i] ? '!bg-[rgba(43,201,138,0.2)]' : ''}`}>
            <div className="text-badge text-sub">{romans[i]}</div>
            <div className="text-[20px] font-extrabold text-ink">{p.chord.name}</div>
          </button>
        ))}
      </div>
      <Card className="mt-3 px-2 py-3 sm:px-4">
        <Fretboard marks={marks} frets={15} ariaLabel={`${cur.chord.name} on ${set.name}`} />
      </Card>
      <Panel className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <span className="text-row-title">{cur.chord.name}: {cur.pick.inversion.toLowerCase()} · frets {cur.pick.frets.join('-')}</span>
        <div className="flex gap-2">
          <SecButton onClick={() => setIdx(i => (i - 1 + path.length) % path.length)} aria-label="Back"><ChevronLeft size={18} /></SecButton>
          <SecButton onClick={hear}><Volume2 size={16} /> Hear</SecButton>
          <SecButton onClick={() => setIdx(i => (i + 1) % path.length)} aria-label="Next"><ChevronRight size={18} /></SecButton>
        </div>
      </Panel>
      <p className="mt-2 px-1 text-meta text-sub">Big dots = play these. Grey dots = the same chord in other places.</p>
      <Card className="mt-3">
        <Toggle label="Listen and move on when I play it" checked={listen} onChange={setListen} />
        {listen && <MicStatus status={status} raw={raw} />}
      </Card>
    </>
  );
}
