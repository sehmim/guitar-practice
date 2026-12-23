import { useState } from 'react';
import { Volume2, Play, RotateCcw } from 'lucide-react';
import { getVoicings } from '../../lib/guitar/voicings';
import { makeChord, QUALITIES, QUALITY_ORDER } from '../../lib/theory/chords';
import { parseNote } from '../../lib/theory/notes';
import { recordAnswer } from '../../lib/practice/store';
import { useSettings } from '../../lib/settings';
import ChordDiagram from '../../components/ChordDiagram';
import { playVoicing } from '../../components/ShapeSheet';
import { Card, Panel, Button, SecButton, Pill, PillRow, Label, Segmented, Stat, Flash } from '../../components/ui';

const SHARP_ROOTS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_ROOTS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

export function rootNote(pc, pref) {
  return parseNote((pref === 'flat' ? FLAT_ROOTS : SHARP_ROOTS)[pc]);
}

export default function ShapesView() {
  const [mode, setMode] = useState('learn');
  return (
    <>
      <div className="mt-4"><Segmented value={mode} onChange={setMode} options={[{ value: 'learn', label: 'Look' }, { value: 'quiz', label: 'Quiz me' }]} /></div>
      {mode === 'learn' ? <Learn /> : <Quiz />}
    </>
  );
}

function Learn() {
  const { settings } = useSettings();
  const [pc, setPc] = useState(0);
  const [quality, setQuality] = useState('maj');
  const chord = makeChord(rootNote(pc, settings.accidentals), quality);
  const voicings = getVoicings(pc, quality);
  return (
    <>
      <Card className="mt-4 space-y-4">
        <div>
          <Label>Home note</Label>
          <PillRow>
            {SHARP_ROOTS.map((_, p) => <Pill key={p} on={pc === p} onClick={() => setPc(p)}>{makeChord(rootNote(p, settings.accidentals), 'maj').rootName}</Pill>)}
          </PillRow>
        </div>
        <div>
          <Label>Kind of chord</Label>
          <PillRow>
            {QUALITY_ORDER.map(q => <Pill key={q} on={quality === q} pastel onClick={() => setQuality(q)}>{QUALITIES[q].name} <span className="font-semibold opacity-70">· {QUALITIES[q].kid}</span></Pill>)}
          </PillRow>
        </div>
      </Card>
      <Panel className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-plan-title">{chord.name}</div>
          <div className="text-meta opacity-80">Notes: {chord.toneNames.join(' · ')}</div>
        </div>
        <span className="text-meta opacity-80">{voicings.length} ways to play it</span>
      </Panel>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {voicings.map(v => (
          <Card key={v.id} className="flex flex-col items-center gap-2">
            <ChordDiagram voicing={v} size={1.15} />
            <div className="text-center">
              <div className="text-row-title text-ink">{v.open ? 'Open chord' : v.shape}</div>
              <div className="text-meta text-sub">{v.barre ? `Barre at fret ${v.barre.fret}` : v.baseFret > 1 ? `Starts at fret ${v.baseFret}` : 'Near the top'}</div>
            </div>
            <SecButton onClick={() => playVoicing(v)}><Volume2 size={16} /> Hear</SecButton>
          </Card>
        ))}
      </div>
      <p className="mt-3 px-1 text-meta text-sub">Black dot = the home note (root). × = do not play that string. ○ = play it open.</p>
    </>
  );
}

const QUIZ_QUALITIES = ['maj', 'min', '7', 'maj7', 'm7'];

function makeCard(prevId) {
  let card;
  do {
    const pc = Math.floor(Math.random() * 12);
    const quality = QUIZ_QUALITIES[Math.floor(Math.random() * QUIZ_QUALITIES.length)];
    const vs = getVoicings(pc, quality);
    const v = vs[Math.floor(Math.random() * vs.length)];
    card = { pc, quality, v, id: `${pc}:${quality}:${v.id}` };
  } while (card.id === prevId);
  // Four choices: the answer, same root other type, and two others.
  const opts = new Map([[`${card.pc}:${card.quality}`, { pc: card.pc, quality: card.quality }]]);
  while (opts.size < 4) {
    const pc = Math.random() < 0.5 ? card.pc : Math.floor(Math.random() * 12);
    const quality = QUIZ_QUALITIES[Math.floor(Math.random() * QUIZ_QUALITIES.length)];
    opts.set(`${pc}:${quality}`, { pc, quality });
  }
  card.options = [...opts.values()].sort(() => Math.random() - 0.5);
  return card;
}

function Quiz() {
  const { settings } = useSettings();
  const [card, setCard] = useState(null);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState({ good: 0, total: 0 });
  const [flash, setFlash] = useState(null);
  const name = o => makeChord(rootNote(o.pc, settings.accidentals), o.quality).name;
  const pick = o => {
    if (picked) return;
    const good = o.pc === card.pc && o.quality === card.quality;
    setPicked(o);
    setFlash({ id: Date.now(), good });
    setScore(s => ({ good: s.good + (good ? 1 : 0), total: s.total + 1 }));
    recordAnswer(`shape:${card.quality}:${card.v.shape}`, good);
  };
  if (!card) {
    return (
      <Card className="mt-4 space-y-3 text-center">
        <p className="text-copy text-body">You see a chord box. Which chord is it?</p>
        <Button className="w-full" onClick={() => setCard(makeCard())}><Play size={20} /> Start</Button>
      </Card>
    );
  }
  return (
    <div className="mt-4 space-y-4">
      <Flash flash={flash}>
        <Card className="flex flex-col items-center">
          <ChordDiagram voicing={card.v} size={1.6} />
          <SecButton className="mt-2" onClick={() => playVoicing(card.v)}><Volume2 size={16} /> Hear it</SecButton>
        </Card>
      </Flash>
      <div className="grid grid-cols-2 gap-2">
        {card.options.map(o => {
          const right = picked && o.pc === card.pc && o.quality === card.quality;
          const wrong = picked && picked === o && !right;
          return (
            <SecButton key={`${o.pc}:${o.quality}`} onClick={() => pick(o)} disabled={!!picked}
              className={`min-h-[60px] text-[20px] ${right ? '!border-mint !bg-[rgba(43,201,138,0.18)] !opacity-100' : ''} ${wrong ? '!border-red !opacity-100' : ''}`}>
              {name(o)}
            </SecButton>
          );
        })}
      </div>
      <div className="flex items-center justify-between">
        <Stat value={`${score.good}/${score.total}`} label="Right" />
        <div className="flex gap-2">
          <SecButton onClick={() => { setCard(null); setScore({ good: 0, total: 0 }); setPicked(null); }}><RotateCcw size={16} /> Stop</SecButton>
          <Button size="sm" onClick={() => { setPicked(null); setCard(c => makeCard(c.id)); }} disabled={!picked}>Next</Button>
        </div>
      </div>
    </div>
  );
}
