// Shared bits for the Gear section: one sound rig per page, a sound picker,
// little pedal drawings and the moving cable between them.

import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, Square, Mic, Headphones } from 'lucide-react';
import { Rig, RIFFS } from '../../lib/audio/rig';
import { PEDALS, FAMILIES } from '../../lib/gear/catalog';
import { Button, Label, Pill, PillRow, cx } from '../../components/ui';

/** A clean amp, so you hear the pedal and not the amp. */
export const CLEAN_AMP = { gain: 1.5, bass: 5, mid: 5, treble: 5.5, presence: 5, reverb: 1.5, volume: 5 };

/** One Rig for the page. Made on first use, cleaned up when you leave. */
export function useRig(amp) {
  const ref = useRef(null);
  const ampRef = useRef(amp);
  const [source, setSource] = useState(null); // null | riff id | 'guitar'
  const [error, setError] = useState(null);
  const get = useCallback(() => {
    if (!ref.current) {
      ref.current = new Rig();
      Object.entries(ampRef.current || {}).forEach(([k, v]) => ref.current.amp.set(k, v));
    }
    return ref.current;
  }, []);
  useEffect(() => () => { ref.current?.dispose(); ref.current = null; }, []);

  const play = useCallback(async id => {
    const r = get();
    setError(null);
    if (id === 'guitar') {
      r.stopRiff();
      try { await r.useGuitar(true); setSource('guitar'); }
      catch { setError('The mic is off, so I can’t hear your guitar.'); setSource(null); }
    } else {
      await r.useGuitar(false);
      await r.playRiff(id);
      setSource(id);
    }
  }, [get]);

  const stop = useCallback(() => {
    const r = ref.current;
    if (r) { r.stopRiff(); r.useGuitar(false); }
    setSource(null);
  }, []);

  /** The rig only if it already exists (so we never make sound before a tap). */
  const peek = useCallback(() => ref.current, []);
  return { get, peek, source, play, stop, error };
}

/** Pick what to hear (a demo tune or your own guitar), then play or stop. */
export function Player({ rig, pick, setPick, label = 'Play' }) {
  const { source, play, stop, error } = rig;
  const choose = id => { setPick(id); if (source) play(id); };
  return (
    <div>
      <Label>What to play</Label>
      <PillRow label="What to play">
        {Object.entries(RIFFS).map(([id, r]) => (
          <Pill key={id} on={pick === id} onClick={() => choose(id)}>{r.name}</Pill>
        ))}
        <Pill on={pick === 'guitar'} onClick={() => choose('guitar')}><Mic size={15} /> My guitar</Pill>
      </PillRow>
      {pick === 'guitar' && (
        <p className="mt-2 flex items-start gap-2 px-1 text-meta text-sub">
          <Headphones size={16} className="mt-0.5 flex-none" />
          Wear headphones! A mic near a speaker can make a loud squeal.
        </p>
      )}
      {error && <p className="mt-2 px-1 text-meta text-red">{error}</p>}
      <Button className="mt-3 w-full" onClick={() => (source ? stop() : play(pick))}>
        {source ? <><Square size={18} /> Stop</> : <><Play size={18} /> {label}</>}
      </Button>
    </div>
  );
}

/** A little drawing of a stompbox in its family colour. The light is on when the pedal is on. */
export function PedalArt({ id, on = true, size = 64, className }) {
  const p = PEDALS[id];
  const fam = FAMILIES[p.family];
  const n = p.knobs.length;
  const xs = n === 0 ? [] : n === 1 ? [30] : n === 2 ? [20, 40] : [14, 30, 46];
  return (
    <span className={cx(`t-${fam.tone}`, 'inline-flex flex-none', className)} aria-hidden>
      <svg viewBox="0 0 60 80" width={Math.round(size * 0.75)} height={size}>
        <rect x="2" y="2" width="56" height="76" rx="11" fill="var(--pf)" stroke="var(--pm)" strokeWidth="2.5" />
        {n === 0 && <rect x="12" y="9" width="36" height="16" rx="4" fill="#0D0F1A" />}
        {n === 0 && <rect x="28.5" y="12" width="3" height="10" rx="1.5" fill="#2BC98A" />}
        {xs.map(x => (
          <g key={x}>
            <circle cx={x} cy="17" r="6.5" fill="#0D0F1A" />
            <line x1={x} y1="17" x2={x} y2="12" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
          </g>
        ))}
        {on && <circle cx="30" cy="36" r="7" fill="#2BC98A" opacity="0.3" />}
        <circle cx="30" cy="36" r="3.6" fill={on ? '#2BC98A' : '#9A9DB2'} />
        <circle cx="30" cy="62" r="9" fill="#ECEEF2" stroke="#0D0F1A" strokeWidth="2" />
        <circle cx="30" cy="62" r="4.5" fill="#C6C9D6" />
      </svg>
    </span>
  );
}

/** The cable between two boxes. The dashes move while sound flows. */
export function Cable({ live, dim, vertical, length = 22 }) {
  const stroke = dim ? 'var(--rule)' : 'var(--text)';
  const L = length;
  return (
    <span aria-hidden className="flex flex-none items-center justify-center self-center">
      <svg width={vertical ? 12 : L} height={vertical ? L : 12}>
        <line x1={vertical ? 6 : 1} y1={vertical ? 1 : 6} x2={vertical ? 6 : L - 1} y2={vertical ? L - 1 : 6}
          stroke={stroke} strokeWidth="3" strokeLinecap="round" strokeDasharray="6 6" className={live ? 'animate-flow' : ''} />
      </svg>
    </span>
  );
}

/** A big stomp switch. */
export function Footswitch({ on, onClick, label }) {
  return (
    <button onClick={onClick} aria-pressed={on} aria-label={label}
      className="flex min-h-[56px] items-center gap-3 rounded-pill border border-line bg-tile py-1.5 pl-1.5 pr-5 text-btn-sm text-ink transition active:scale-[0.98]">
      <span className={cx('flex h-11 w-11 items-center justify-center rounded-pill border-2 border-[#0D0F1A] bg-[#ECEEF2]')}>
        <span className={cx('h-4 w-4 rounded-pill transition', on ? 'bg-mint shadow-[0_0_10px_2px_rgba(43,201,138,0.6)]' : 'bg-rule')} />
      </span>
      {on ? 'On — tap for off' : 'Off — tap for on'}
    </button>
  );
}

/** A small stomp switch for lists. */
export function MiniSwitch({ on, onClick, label }) {
  return (
    <button onClick={onClick} aria-pressed={on} aria-label={label} title={label}
      className="flex h-11 w-11 flex-none items-center justify-center rounded-pill border-2 border-[#0D0F1A] bg-[#ECEEF2] transition active:scale-95">
      <span className={cx('h-3.5 w-3.5 rounded-pill transition', on ? 'bg-mint shadow-[0_0_8px_2px_rgba(43,201,138,0.6)]' : 'bg-[#9A9DB2]')} />
    </button>
  );
}
