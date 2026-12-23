import { useEffect, useRef, useState } from 'react';
import { Play, Trophy } from 'lucide-react';
import { TRILLS, countTrill } from '../../lib/guitar/exercises';
import { stringNumber } from '../../lib/guitar/tuning';
import { usePitch, useWakeLock } from '../../lib/hooks';
import { useStore, saveBest, logSession } from '../../lib/practice/store';
import { useSettings } from '../../lib/settings';
import Fretboard from '../../components/Fretboard';
import { Card, Section, Button, Choice, Stepper, MicStatus, Badge, Steps, cx } from '../../components/ui';
import { tuningOf } from '../neck/neckUtil';
import ExerciseList from './ExerciseList';

const SECONDS = 10;

/** Hammer and pull between two frets as fast and even as you can for 10 seconds. The mic counts. */
function TrillChallenge() {
  const { settings } = useSettings();
  const store = useStore();
  const tuning = tuningOf(settings);
  const [pairId, setPairId] = useState('13');
  const [s, setS] = useState(3);
  const [pos, setPos] = useState(5);
  const [phase, setPhase] = useState('idle'); // idle | count | go | done
  const [left, setLeft] = useState(0);
  const [result, setResult] = useState(null);
  const frames = useRef([]);
  const pair = TRILLS.find(t => t.id === pairId);
  const lowF = pos + (pair.offset || 0), highF = lowF + pair.gap;
  const low = tuning[s] + lowF, high = tuning[s] + highF;
  const active = phase === 'count' || phase === 'go';
  useWakeLock(active);

  const { status, raw } = usePitch(active, {
    holdMs: 30,
    onFrame: (r, now) => { if (phase === 'go') frames.current.push({ t: now, midi: r ? r.midi : null }); },
  });

  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setLeft(l => l - 1), 1000);
    return () => clearInterval(id);
  }, [active, phase]);

  useEffect(() => {
    if (phase === 'count' && left <= 0) { frames.current = []; setPhase('go'); setLeft(SECONDS); }
    if (phase === 'go' && left <= 0) {
      const r = countTrill(frames.current, low, high);
      setResult({ ...r, record: r.notes > 0 && saveBest(`trill:${pairId}`, r.notes, `Trill, fingers ${pair.fingers}`) });
      logSession({ area: 'skills', drill: `Trill ${pair.fingers}`, minutes: 0.25 });
      setPhase('done');
    }
  }, [left, phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const best = store.bests?.[`trill:${pairId}`]?.value;
  const marks = [
    { s, f: lowF, label: pair.fingers[0], kind: 'root' },
    { s, f: highF, label: pair.fingers.slice(-1), kind: phase === 'go' ? 'target' : 'tone' },
  ];

  return (
    <Card className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-copy text-body">Hammer on and pull off between two frets, as fast as you can, for {SECONDS} seconds. Keep it even, like a ticking clock.</p>
        {best != null && <Badge><Trophy size={12} /> Best {best}</Badge>}
      </div>
      <Choice label="Fingers" value={pairId} onChange={v => { setPairId(v); setPhase('idle'); setResult(null); }}
        options={TRILLS.map(t => ({ value: t.id, label: t.fingers }))} />
      <div className="flex flex-wrap gap-x-6 gap-y-3">
        <Stepper label="String" value={stringNumber(s)} onChange={v => setS(6 - v)} min={1} max={6} />
        <Stepper label="First finger fret" value={pos} onChange={setPos} min={1} max={12} />
      </div>
      <Fretboard marks={marks} from={Math.max(0, lowF - 2)} frets={Math.max(highF + 2, lowF + 4)} compact ariaLabel="Trill frets" />
      <div className="flex flex-wrap items-center gap-3" aria-live="polite">
        {phase === 'idle' || phase === 'done'
          ? <Button onClick={() => { setResult(null); setLeft(3); setPhase('count'); }}><Play size={18} /> {phase === 'done' ? 'Again' : 'Start'}</Button>
          : <span className={cx('text-title tabular-nums', phase === 'go' ? 'text-ink' : 'text-sub')}>{phase === 'count' ? `Ready… ${left}` : `Go! ${left}`}</span>}
        {active && <SecStop onClick={() => setPhase('idle')} />}
      </div>
      {active && <MicStatus status={status} raw={raw} />}
      {result && (
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-inset bg-fill p-3 text-center">
            <div className="text-title tabular-nums text-ink">{result.notes}</div>
            <div className="text-meta text-sub">notes in {SECONDS} seconds{result.record ? ' — new record!' : ''}</div>
          </div>
          <div className="rounded-inset bg-fill p-3 text-center">
            <div className="text-title tabular-nums text-ink">{result.evenness == null ? '—' : `${Math.round(result.evenness * 100)}%`}</div>
            <div className="text-meta text-sub">even (100% = like a clock)</div>
          </div>
        </div>
      )}
      {result && result.notes < 4 && <p className="px-1 text-meta text-sub">I heard almost nothing. Is the mic on? Play a little louder, or move closer.</p>}
    </Card>
  );
}

function SecStop({ onClick }) {
  return <button onClick={onClick} className="min-h-[44px] rounded-pill px-3 text-pill text-sub underline">Stop</button>;
}

export default function LegatoView() {
  const { settings } = useSettings();
  return (
    <div className="mt-5 space-y-4">
      <Steps defaultOpen={settings.showHelp} steps={[
        'Legato means smooth. You pick less, and your fretting hand does more.',
        'Hammer-on: pick one note, then tap a higher fret hard with another finger. Two notes, one pick!',
        'Pull-off: put two fingers down, pick, then flick the top finger off. The lower note rings.',
        'Slide: pick, then keep pressing and slide to the new fret.',
        'Every note should be as loud as the picked one. Go slow until it is.',
      ]} />
      <ExerciseList part="legato" blockId="legato" bpm={60} />
      <Section title="Trill challenge">
        <TrillChallenge />
      </Section>
    </div>
  );
}
