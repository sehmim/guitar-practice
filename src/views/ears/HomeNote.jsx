import { useRef, useState } from 'react';
import { Play, Volume2, Home, Square, Mic } from 'lucide-react';
import { spellScale } from '../../lib/theory/scales';
import { mod12, noteFrom, noteName, DEGREE_FROM_SEMIS } from '../../lib/theory/notes';
import { playSequence, cadenceEvents } from '../../lib/audio/synth';
import { recordAnswer, logSession, useStore } from '../../lib/practice/store';
import { pickItems } from '../../lib/practice/srs';
import { usePitch } from '../../lib/hooks';
import KeyPicker, { resolveKeyChoice } from '../../components/KeyPicker';
import { Card, Panel, Button, SecButton, Choice, Toggle, Steps, Stat, Flash, MicStatus } from '../../components/ui';

const LEVELS = {
  1: { name: '1, 3, 5', kid: 'Easy: 3 notes' },
  2: { name: '1 to 7', kid: 'All 7 notes in the key' },
  3: { name: 'All 12', kid: 'Plus the in-between notes' },
};

function noteSet(key, level) {
  const scale = spellScale(key.tonic, key.mode);
  if (level === 1) return [0, 2, 4].map(i => scale[i]);
  if (level === 2) return scale;
  // Chromatic: the scale plus the in-between notes, spelled as flats or sharps of scale notes.
  const out = [];
  for (let semi = 0; semi < 12; semi++) {
    const inScale = scale.find(n => mod12(n.pc - key.pc) === semi);
    if (inScale) { out.push(inScale); continue; }
    const label = DEGREE_FROM_SEMIS[semi];
    const deg = Number(label.replace(/[♭♯]/g, ''));
    const note = noteFrom(key.tonic.letter + deg - 1, key.pc + semi);
    out.push({ note, name: noteName(note), pc: mod12(key.pc + semi), label, degree: deg });
  }
  return out;
}

/** Notes walking from the answer back home (to 1 below or 8 above), so the ear learns the pull. */
function walkHome(key, target, midi) {
  const scale = spellScale(key.tonic, key.mode);
  const semis = scale.map(n => mod12(n.pc - key.pc));
  const rel = mod12(target.pc - key.pc);
  const tonicMidi = midi - rel;
  const path = [midi];
  if (rel > 7) {
    let s = semis.findIndex(x => x > rel);
    for (; s !== -1 && s < semis.length; s++) path.push(tonicMidi + semis[s]);
    path.push(tonicMidi + 12);
  } else {
    for (let s = semis.length - 1; s >= 0; s--) if (semis[s] < rel) path.push(tonicMidi + semis[s]);
  }
  return path;
}

export default function HomeNote() {
  const store = useStore();
  const [keyChoice, setKeyChoice] = useState({ pc: 0, mode: 'major', alt: false, random: false });
  const [level, setLevel] = useState(1);
  const [byPlaying, setByPlaying] = useState(false);
  const [q, setQ] = useState(null);
  const [picked, setPicked] = useState(null);
  const [score, setScore] = useState({ good: 0, total: 0 });
  const [flash, setFlash] = useState(null);
  const [busy, setBusy] = useState(false);
  const keyRef = useRef(null);
  const t0 = useRef(0);
  const started = useRef(0);
  const qRef = useRef(q); qRef.current = q;

  const play = async (events) => { setBusy(true); const secs = await playSequence(events, { bpm: 100 }); setTimeout(() => setBusy(false), secs * 1000); return secs; };

  const ask = async (withCadence) => {
    const key = keyRef.current;
    const set = noteSet(key, level);
    const [id] = pickItems(set.map(n => `deg:${key.mode}:${n.label}`), store.items, 1, { avoid: qRef.current?.id });
    const target = set.find(n => `deg:${key.mode}:${n.label}` === id);
    const midi = 55 + mod12(target.pc - 55); // G3 … F♯4
    setQ({ id, key, set, target, midi });
    setPicked(null);
    const events = withCadence ? [...cadenceEvents(key.pc, key.mode), { midis: [], beats: 0.6 }] : [];
    events.push({ midi, beats: 1.5 });
    const secs = await play(events);
    t0.current = performance.now() + secs * 1000 - 1500;
  };

  const begin = () => {
    keyRef.current = resolveKeyChoice(keyChoice);
    started.current = performance.now();
    setScore({ good: 0, total: 0 });
    ask(true);
  };

  const answer = (label) => {
    const cur = qRef.current;
    if (!cur || picked) return;
    const good = label === cur.target.label;
    setPicked(label);
    setScore(s => ({ good: s.good + (good ? 1 : 0), total: s.total + 1 }));
    setFlash({ id: Date.now(), good });
    recordAnswer(cur.id, good, performance.now() - t0.current, { fast: 3000, slow: 7000 });
    playSequence(walkHome(cur.key, cur.target, cur.midi).map(m => ({ midi: m, beats: 0.5 })), { bpm: 120, when: 0 });
  };

  const { status, raw } = usePitch(!!q && byPlaying && !picked && !busy, {
    onNote: ({ pc }) => {
      const cur = qRef.current;
      if (!cur) return;
      const n = cur.set.find(x => x.pc === pc);
      answer(n ? n.label : `pc${pc}`);
    },
  });

  if (!q) {
    return (
      <>
        <Steps steps={[
          'The app plays 4 chords. That sets up “home”.',
          'Then it plays one note.',
          'Which number is it? Home is 1. Tap it, or play it on your guitar.',
          'Then you hear the note walk home. That helps your ear learn.',
        ]} />
        <Card className="mt-4 space-y-5">
          <KeyPicker value={keyChoice} onChange={setKeyChoice} />
          <Choice label="Notes" value={level} onChange={setLevel} options={Object.entries(LEVELS).map(([v, l]) => ({ value: Number(v), label: `${l.name} · ${l.kid}` }))} />
          <Toggle label="Answer by playing it" hint="Play the note on your guitar. The app listens." checked={byPlaying} onChange={setByPlaying} />
          <Button className="w-full" onClick={begin}><Play size={20} /> Start</Button>
        </Card>
      </>
    );
  }

  const good = picked && picked === q.target.label;
  return (
    <div className="mt-4 space-y-4">
      <Flash flash={flash}>
        <Card className="text-center">
          <p className="text-meta text-sub">{q.key.name}</p>
          {!picked
            ? <p className="py-3 text-plan-title text-ink">{busy ? 'Listen…' : 'Which number was it?'}</p>
            : <p className="py-3 text-plan-title text-ink">{good ? 'Yes! ' : 'It was '}{q.target.label} <span className="text-sub">({q.target.name})</span></p>}
          <div className="flex flex-wrap justify-center gap-2">
            <SecButton onClick={() => play([{ midi: q.midi, beats: 1.5 }])} disabled={busy}><Volume2 size={16} /> Note again</SecButton>
            <SecButton onClick={() => play([...cadenceEvents(q.key.pc, q.key.mode), { midis: [], beats: 0.6 }, { midi: q.midi, beats: 1.5 }])} disabled={busy}><Home size={16} /> Home again</SecButton>
          </div>
        </Card>
      </Flash>
      <div className={`grid gap-2 ${q.set.length > 7 ? 'grid-cols-4 sm:grid-cols-6' : q.set.length > 3 ? 'grid-cols-4 sm:grid-cols-7' : 'grid-cols-3'}`}>
        {q.set.map(n => {
          const isAnswer = picked && n.label === q.target.label;
          const isWrong = picked === n.label && !isAnswer;
          return (
            <SecButton key={n.label} onClick={() => answer(n.label)} disabled={!!picked}
              className={`min-h-[64px] flex-col !gap-0 ${isAnswer ? '!border-mint !bg-[rgba(43,201,138,0.18)] !opacity-100' : ''} ${isWrong ? '!border-red !opacity-100' : ''}`}>
              <span className="text-[22px] font-extrabold">{n.label}</span>
              {picked && <span className="text-badge text-sub">{n.name}</span>}
            </SecButton>
          );
        })}
      </div>
      {picked && <Button className="w-full" onClick={() => ask(false)}>Next note</Button>}
      {byPlaying && !picked && <MicStatus status={status} raw={raw} />}
      {byPlaying && picked && <p className="flex items-center gap-1.5 text-meta text-sub"><Mic size={14} /> I listen again after the next note.</p>}
      <div className="flex items-center justify-between">
        <Stat value={`${score.good}/${score.total}`} label="Right" />
        <SecButton onClick={() => { if (score.total) logSession({ area: 'ears', drill: 'Hear the numbers', key: q.key.name, minutes: Math.round((performance.now() - started.current) / 600) / 100, total: score.total, correct: score.good }); setQ(null); }}><Square size={16} /> Stop</SecButton>
      </div>
      {score.total >= 10 && score.good / score.total >= 0.85 && level < 3 && (
        <Panel className="text-row-title">You are doing great! Try the next level of notes.</Panel>
      )}
    </div>
  );
}
