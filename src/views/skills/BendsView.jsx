import { useEffect, useRef, useState } from 'react';
import { Mic, Square, Volume2, Check } from 'lucide-react';
import { vibratoStats } from '../../lib/guitar/exercises';
import { stringNumber } from '../../lib/guitar/tuning';
import { pcName, mod12 } from '../../lib/theory/notes';
import { pluck } from '../../lib/audio/synth';
import { resumeCtx } from '../../lib/audio/engine';
import { usePitch, useWakeLock } from '../../lib/hooks';
import { logSession, markBlockDone } from '../../lib/practice/store';
import { useSettings } from '../../lib/settings';
import Fretboard from '../../components/Fretboard';
import { Card, Section, Button, SecButton, Choice, Stepper, MicStatus, Steps, Stat, cx } from '../../components/ui';
import { tuningOf } from '../neck/neckUtil';

const ZONE = 20;     // cents: close enough to the goal
const HOLD = 500;    // ms in the zone to count

/** Bend a string until it sounds like a higher fret. The bar shows how far you have pushed. */
function BendTrainer() {
  const { settings } = useSettings();
  const tuning = tuningOf(settings);
  const pref = settings.accidentals === 'flat' ? 'flat' : 'sharp';
  const [size, setSize] = useState(2);
  const [s, setS] = useState(3);
  const [fret, setFret] = useState(7);
  const [on, setOn] = useState(false);
  const [good, setGood] = useState(0);
  const [flash, setFlash] = useState(false);
  const zone = useRef({ since: 0, armed: true });
  const started = useRef(0);
  const start = tuning[s] + fret, goal = start + size;
  useWakeLock(on);

  const { status, raw, reading } = usePitch(on, {
    holdMs: 40,
    onFrame: (r, now) => {
      const z = zone.current;
      if (!r) { z.since = 0; return; }
      const up = (r.midi + r.cents / 100 - start) * 100;
      if (Math.abs(up - size * 100) <= ZONE) {
        if (!z.since) z.since = now;
        if (z.armed && now - z.since >= HOLD) {
          z.armed = false;
          setGood(g => g + 1);
          setFlash(true);
          setTimeout(() => setFlash(false), 700);
        }
      } else {
        z.since = 0;
        if (up < size * 100 - 60) z.armed = true;
      }
    },
  });

  const stop = () => {
    setOn(false);
    const minutes = Math.round((performance.now() - started.current) / 600) / 100;
    if (minutes >= 0.2) logSession({ area: 'skills', drill: `Bends (${size === 1 ? 'half' : 'whole'} step)`, minutes, total: good });
    if (good >= 3) markBlockDone('bends');
  };
  useEffect(() => { zone.current = { since: 0, armed: true }; }, [size, s, fret]);

  const up = reading ? (reading.midi + reading.cents / 100 - start) * 100 : null;
  const lo = -50, hi = size * 100 + 100;
  const at = v => `${((Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)) * 100}%`;
  const inZone = up != null && Math.abs(up - size * 100) <= ZONE;
  const say = up == null ? 'Pick the note, then push the string up.'
    : up < 30 ? 'Push the string up.'
      : up < size * 100 - ZONE ? 'Keep pushing…'
        : inZone ? 'Right there! Hold it.'
          : 'Too far. Ease back a little.';

  return (
    <Card className="space-y-4">
      <Choice label="How far" value={size} onChange={setSize} options={[
        { value: 1, label: 'Half bend (1 fret)' }, { value: 2, label: 'Whole bend (2 frets)' },
      ]} />
      <div className="flex flex-wrap gap-x-6 gap-y-3">
        <Stepper label="String" value={stringNumber(s)} onChange={v => setS(6 - v)} min={1} max={4} />
        <Stepper label="Fret" value={fret} onChange={setFret} min={3} max={15} />
      </div>
      <Fretboard compact from={Math.max(0, fret - 3)} frets={fret + size + 2} ariaLabel="Bend frets" marks={[
        { s, f: fret, label: '3', kind: 'root' },
        { s, f: fret + size, label: 'Goal', kind: 'ghost' },
      ]} />
      <p className="px-1 text-meta text-sub">
        Put finger 3 on fret {fret}, with fingers 1 and 2 behind it to help. Push the string up until it sounds like fret {fret + size} ({pcName(mod12(goal), pref)}).
      </p>

      <div className="space-y-2" aria-live="polite">
        <p className={cx('text-title', inZone ? 'text-mint' : 'text-ink')}>{on ? say : 'Press Start, then bend.'}</p>
        <div className="relative h-12 rounded-pill bg-fill" role="img" aria-label="How far you have bent">
          <div className="absolute inset-y-1 rounded-pill bg-mint/40" style={{ left: at(size * 100 - ZONE), width: `calc(${at(size * 100 + ZONE)} - ${at(size * 100 - ZONE)})` }} />
          <div className="absolute inset-y-0 w-0.5 bg-sub" style={{ left: at(0) }} />
          <div className="absolute inset-y-0 w-1 rounded-pill bg-ink" style={{ left: at(size * 100) }} />
          {on && up != null && (
            <div className={cx('absolute top-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 rounded-pill border-2 border-ink transition-[left] duration-100', inZone ? 'bg-mint' : 'bg-[var(--mk)]')}
              style={{ left: at(up) }} />
          )}
        </div>
        <div className="relative h-5 text-meta font-semibold text-sub">
          <span className="absolute -translate-x-1/2" style={{ left: at(0) }}>Start</span>
          <span className="absolute -translate-x-1/2 text-ink" style={{ left: at(size * 100) }}>Goal</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {on
          ? <Button onClick={stop}><Square size={18} /> Stop</Button>
          : <Button onClick={() => { setGood(0); started.current = performance.now(); setOn(true); }}><Mic size={18} /> Start</Button>}
        <SecButton onClick={async () => { await resumeCtx(); pluck(goal, { dur: 1.6 }); }}><Volume2 size={16} /> Hear the goal</SecButton>
        <span className={cx('ml-auto flex items-center gap-1.5 text-row-title tabular-nums', flash ? 'text-mint' : 'text-ink')}>
          <Check size={18} strokeWidth={3} className={flash ? 'text-mint' : 'text-sub'} /> {good} good bend{good === 1 ? '' : 's'}
        </span>
      </div>
      {on && <MicStatus status={status} raw={raw} />}
    </Card>
  );
}

const W = 320, H = 110, SPAN = 3000;

/** Draws your vibrato wave and says how fast and how wide it is. */
function VibratoMeter() {
  const [on, setOn] = useState(false);
  const [stats, setStats] = useState(null);
  const pts = useRef([]);
  const line = useRef(null);
  const started = useRef(0);
  useWakeLock(on);

  const { status, raw } = usePitch(on, {
    onFrame: (r, now) => {
      const p = pts.current;
      if (!r) { if (p.length && now - p[p.length - 1].t > 300) pts.current = []; return; }
      p.push({ t: now, c: (r.midi + r.cents / 100) * 100 });
      while (p.length && now - p[0].t > SPAN) p.shift();
    },
  });

  useEffect(() => {
    if (!on) return;
    let raf;
    const draw = () => {
      const p = pts.current;
      if (line.current) {
        if (p.length < 2) line.current.setAttribute('points', '');
        else {
          const mean = p.reduce((a, x) => a + x.c, 0) / p.length;
          const t0 = p[p.length - 1].t - SPAN;
          line.current.setAttribute('points', p.map(x => `${(((x.t - t0) / SPAN) * W).toFixed(1)},${(H / 2 - Math.max(-50, Math.min(50, x.c - mean)) * (H / 110)).toFixed(1)}`).join(' '));
        }
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    const id = setInterval(() => {
      const p = pts.current;
      setStats(p.length > 30 && p[p.length - 1].t - p[0].t > 1200 ? vibratoStats(p) : null);
    }, 400);
    return () => { cancelAnimationFrame(raf); clearInterval(id); };
  }, [on]);

  const stop = () => {
    setOn(false);
    const minutes = Math.round((performance.now() - started.current) / 600) / 100;
    if (minutes >= 0.2) logSession({ area: 'skills', drill: 'Vibrato', minutes });
  };

  const tip = !stats ? 'Hold one note and wobble it.'
    : stats.width < 12 ? 'Very small. Push and let go of the string a bit more.'
      : stats.width > 90 ? 'Very wide! Try a smaller wobble.'
        : stats.rate < 3.5 ? 'Slow and wide. Nice for blues. Try it a little faster too.'
          : stats.rate > 8 ? 'Very fast. Relax your hand.'
            : 'Lovely, even wobble!';

  return (
    <Card className="space-y-4">
      <p className="text-copy text-body">Vibrato is a wobble that makes a note sing. Play a note, then push the string up a tiny bit and let it back down, again and again, like a slow wave.</p>
      <div className="rounded-inset bg-fill p-2">
        <svg viewBox={`0 0 ${W} ${H}`} className="block h-28 w-full" preserveAspectRatio="none" aria-label="Your vibrato wave">
          <line x1="0" x2={W} y1={H / 2} y2={H / 2} stroke="var(--rule)" strokeDasharray="4 4" />
          <polyline ref={line} fill="none" stroke="var(--text)" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Stat value={stats ? stats.rate : '—'} label="waves a second" />
        <Stat value={stats ? stats.width : '—'} label="how wide (100 = 1 fret)" />
      </div>
      <p className="text-row-title text-ink" aria-live="polite">{on ? tip : 'Press Start, then play one long note.'}</p>
      <div className="flex flex-wrap gap-2">
        {on
          ? <Button onClick={stop}><Square size={18} /> Stop</Button>
          : <Button onClick={() => { pts.current = []; setStats(null); started.current = performance.now(); setOn(true); }}><Mic size={18} /> Start</Button>}
      </div>
      {on && <MicStatus status={status} raw={raw} />}
    </Card>
  );
}

export default function BendsView() {
  const { settings } = useSettings();
  return (
    <div className="mt-5 space-y-4">
      <Steps defaultOpen={settings.showHelp} steps={[
        'A bend pushes the string up, so the note goes higher. Like stretching a rubber band.',
        'Use three fingers to push, not one. Turn your wrist like opening a door.',
        'Press Hear the goal. That is the sound you are aiming for.',
        'Bend until the dot sits in the green part. Hold it there!',
      ]} />
      <Section title="Bend to the goal"><BendTrainer /></Section>
      <Section title="Vibrato wave"><VibratoMeter /></Section>
    </div>
  );
}
