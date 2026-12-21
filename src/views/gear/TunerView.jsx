import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Volume2, Check, ArrowUp, ArrowDown, RotateCcw } from 'lucide-react';
import { usePitch, useWakeLock } from '../../lib/hooks';
import { useSettings } from '../../lib/settings';
import { TUNINGS, stringNumber } from '../../lib/guitar/tuning';
import { pcName, mod12 } from '../../lib/theory/notes';
import { pluck } from '../../lib/audio/synth';
import { resumeCtx } from '../../lib/audio/engine';
import { markBlockDone } from '../../lib/practice/store';
import { Card, Button, Pill, PillRow, Select, Steps, MicStatus, Label, cx } from '../../components/ui';

const IN_TUNE = 4;     // cents: close enough
const HOLD_MS = 700;   // stay in tune this long to tick the string

function Gauge({ cents, live }) {
  const c = Math.max(-50, Math.min(50, cents ?? 0));
  const good = live && Math.abs(cents) <= IN_TUNE;
  const ang = c * 1.2; // ±60°
  const pt = (deg, r) => [Math.sin((deg * Math.PI) / 180) * r, -Math.cos((deg * Math.PI) / 180) * r];
  const arc = (a, b, r) => {
    const [x1, y1] = pt(a, r), [x2, y2] = pt(b, r);
    return `M ${x1} ${y1} A ${r} ${r} 0 0 1 ${x2} ${y2}`;
  };
  return (
    <svg viewBox="-110 -104 220 118" className="mx-auto block w-full max-w-[22rem]" aria-hidden>
      <path d={arc(-60, 60, 90)} fill="none" stroke="var(--rule)" strokeWidth="10" strokeLinecap="round" />
      <path d={arc(-6, 6, 90)} fill="none" stroke="var(--mint)" strokeWidth="14" strokeLinecap="round" />
      {Array.from({ length: 11 }, (_, i) => {
        const a = (i - 5) * 12;
        const [x1, y1] = pt(a, 72), [x2, y2] = pt(a, i === 5 ? 60 : 66);
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--sub)" strokeWidth={i === 5 ? 3 : 1.5} strokeLinecap="round" />;
      })}
      <text x={-84} y={10} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--sub)">Low</text>
      <text x={84} y={10} textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--sub)">High</text>
      <g style={{ transform: `rotate(${live ? ang : 0}deg)`, transition: 'transform 120ms ease-out' }}>
        <line x1="0" y1="0" x2="0" y2="-84" stroke={good ? 'var(--mint)' : live ? 'var(--text)' : 'var(--rule)'} strokeWidth="5" strokeLinecap="round" />
      </g>
      <circle r="9" fill={good ? 'var(--mint)' : 'var(--text)'} />
    </svg>
  );
}

export default function TunerView() {
  const { settings, set } = useSettings();
  const [on, setOn] = useState(false);
  const [lock, setLock] = useState(null); // null = find my string, or a string index
  const [tuned, setTuned] = useState(() => new Set());
  const { status, raw, reading } = usePitch(on, { holdMs: 60, minRms: 0.006 });
  useWakeLock(on);

  const tuningId = TUNINGS[settings.tuning] ? settings.tuning : 'standard';
  const tuning = TUNINGS[tuningId].midi;
  const pref = tuningId === 'halfDown' && settings.accidentals === 'sharp' ? 'flat' : settings.accidentals;
  const nameOf = m => pcName(mod12(m), pref);

  // Which string, and how far off?
  let idx = lock, off = null;
  if (reading) {
    const exact = reading.midi + reading.cents / 100;
    if (idx == null) idx = tuning.reduce((best, m, i) => (Math.abs(exact - m) < Math.abs(exact - tuning[best]) ? i : best), 0);
    off = Math.round((exact - tuning[idx]) * 100);
  }
  const live = reading != null && off != null;
  const good = live && Math.abs(off) <= IN_TUNE;

  // Tick a string after it stays in tune for a moment.
  const since = useRef(null);
  const now = useRef({ idx, good });
  now.current = { idx, good };
  useEffect(() => {
    if (!on) return;
    const id = setInterval(() => {
      const { idx: i, good: g } = now.current;
      if (!g || i == null) { since.current = null; return; }
      if (!since.current || since.current.i !== i) { since.current = { i, at: performance.now() }; return; }
      if (performance.now() - since.current.at > HOLD_MS) {
        setTuned(t => (t.has(i) ? t : new Set(t).add(i)));
      }
    }, 100);
    return () => clearInterval(id);
  }, [on]);

  const allDone = tuned.size === 6;
  useEffect(() => { if (allDone) markBlockDone('tune'); }, [allDone]);

  const hear = async i => {
    await resumeCtx();
    pluck(tuning[i], { gain: 0.6, dur: 2.5 });
  };

  let say = 'Pluck one string and let it ring.';
  let icon = null;
  if (!on) say = 'Tap Start, then pluck a string.';
  else if (status === 'blocked') say = 'Tap a string to hear it. Then tune by ear.';
  else if (live && good) say = 'In tune!';
  else if (live && off < -50) { say = 'Way too low. Tighten the string more.'; icon = ArrowUp; }
  else if (live && off < 0) { say = 'A bit low. Tighten a tiny bit.'; icon = ArrowUp; }
  else if (live && off > 50) { say = 'Way too high. Loosen the string more.'; icon = ArrowDown; }
  else if (live) { say = 'A bit high. Loosen a tiny bit.'; icon = ArrowDown; }
  const Icon = icon;

  return (
    <div className="mt-5 space-y-4">
      <Card className="text-center">
        <div className="text-meta font-semibold text-sub">
          {live ? `String ${stringNumber(idx)}` : lock != null ? `String ${stringNumber(lock)}` : 'Any string'}
        </div>
        <div className={cx('text-huge transition-colors', good ? 'text-mint' : live || lock != null ? 'text-ink' : 'text-rule')}>
          {live ? nameOf(tuning[idx]) : lock != null ? nameOf(tuning[lock]) : '♪'}
        </div>
        <Gauge cents={off} live={live} />
        <p className={cx('mt-1 flex min-h-[28px] items-center justify-center gap-2 text-row-title', good ? 'text-mint' : 'text-ink')} aria-live="polite">
          {good && <Check size={20} strokeWidth={3} />}
          {Icon && <Icon size={20} strokeWidth={2.6} />}
          {say}
        </p>
        <p className="mt-1 min-h-[20px] text-meta tabular-nums text-sub">
          {live && `You played ${pcName(reading.pc, pref)}${reading.octave}, ${off > 0 ? '+' : ''}${off} cents`}
        </p>
        <div className="mt-3 flex justify-center">
          <Button onClick={() => setOn(o => !o)} className="min-w-[12rem]">
            {on ? <><MicOff size={18} /> Stop</> : <><Mic size={18} /> Start</>}
          </Button>
        </div>
        <div className="mt-2 flex justify-center"><MicStatus status={status} raw={raw} onRetry={() => { setOn(false); setTimeout(() => setOn(true), 50); }} /></div>
      </Card>

      <Card>
        <div className="mb-2 flex items-center justify-between gap-2 px-1">
          <Label>Your strings{allDone ? ' — all in tune!' : ''}</Label>
          {tuned.size > 0 && (
            <button onClick={() => setTuned(new Set())} className="flex min-h-[44px] items-center gap-1 text-meta font-semibold text-sub">
              <RotateCcw size={14} /> Start over
            </button>
          )}
        </div>
        <div className="grid grid-cols-6 gap-1.5 sm:gap-2">
          {tuning.map((m, i) => {
            const active = live && idx === i;
            const done = tuned.has(i);
            return (
              <button key={i} onClick={() => { setLock(l => (l === i ? null : i)); hear(i); }}
                aria-label={`String ${stringNumber(i)}, ${nameOf(m)}. Tap to hear it.`} aria-pressed={lock === i}
                className={cx('relative flex min-h-[64px] flex-col items-center justify-center rounded-inset border transition',
                  lock === i ? 'border-accent bg-accent text-on-accent' : active ? 'border-transparent bg-pf text-pastel-ink' : 'border-line bg-tile text-ink',
                  active && 'ring-2 ring-[var(--mk)] ring-offset-2 ring-offset-[var(--bg)]')}>
                <span className="text-row-title">{nameOf(m)}</span>
                <span className={cx('text-badge', lock === i ? 'opacity-80' : 'text-sub')}>{stringNumber(i)}</span>
                {done && <span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-pill bg-mint text-white"><Check size={13} strokeWidth={3.5} /></span>}
              </button>
            );
          })}
        </div>
        <p className="mt-3 flex items-center gap-1.5 px-1 text-meta text-sub">
          <Volume2 size={14} /> Tap a string to hear it. Tap again to go back to “any string”.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Select label="Tuning" value={tuningId} onChange={v => { set('tuning', v); setTuned(new Set()); setLock(null); }}>
            {Object.entries(TUNINGS).map(([id, t]) => <option key={id} value={id}>{t.name}</option>)}
          </Select>
          <div>
            <Label>Note names</Label>
            <PillRow label="Note names">
              {[['sharp', '♯ sharps'], ['flat', '♭ flats'], ['both', 'Both']].map(([v, l]) => (
                <Pill key={v} on={settings.accidentals === v} onClick={() => set('accidentals', v)}>{l}</Pill>
              ))}
            </PillRow>
          </div>
        </div>
      </Card>

      <Steps title="How to tune" defaultOpen={settings.showHelp} steps={[
        'Tap Start. Say yes to the mic.',
        'Pluck one string. Let it ring.',
        'Needle on the left? Too low. Turn the peg to tighten.',
        'Needle on the right? Too high. Loosen it.',
        'Stop when the needle sits in the green middle. Then do the next string.',
        'Tip: always finish by tightening up to the note. It stays in tune longer.',
        'No mic? Tap a string above to hear it, and match it by ear.',
      ]} />
    </div>
  );
}
