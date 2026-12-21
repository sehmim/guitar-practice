import { useSettings } from '../lib/settings';
import { TUNINGS } from '../lib/guitar/tuning';
import { pcName, mod12 } from '../lib/theory/notes';

const INLAYS = [3, 5, 7, 9, 15, 17, 19, 21];

/**
 * A guitar neck seen from the front: high e string on top, low E at the bottom, nut on the left
 * (on the right when left-handed).
 * marks: [{ s: string index (0 = low E), f: fret, label, kind }]
 *   kind: root | tone | target | hit | miss | dim | ghost
 */
export default function Fretboard({ marks = [], frets = 15, onTap, from = 0, tuning, capo = 0, labelStrings = true, ariaLabel = 'Guitar neck', compact = false }) {
  const { settings } = useSettings();
  const tune = tuning || TUNINGS[settings.tuning]?.midi || TUNINGS.standard.midi;
  const left = settings.leftHanded;
  const nutW = 34, fw = compact ? 40 : 48, sh = compact ? 24 : 28, padT = 14, padB = 24, labelW = labelStrings ? 22 : 6;
  const count = frets - from + 1;
  const W = labelW + nutW + (count - (from === 0 ? 1 : 0)) * fw + 10;
  const H = padT + sh * 5 + padB + 8;
  const firstBody = from === 0 ? 1 : from;
  const fretX = f => {
    // Center of a fret cell. Fret 0 (open) sits left of the nut.
    const x = f === 0 ? labelW + nutW / 2 : labelW + nutW + (f - firstBody + 0.5) * fw;
    return left ? W - x : x;
  };
  const wireX = f => { // wire after fret f (f=0 → nut)
    const x = labelW + nutW + (f - firstBody + 1) * fw;
    return left ? W - x : x;
  };
  const nutX = left ? W - (labelW + nutW) : labelW + nutW;
  const sy = s => padT + (5 - s) * sh;
  const bodyFrets = [];
  for (let f = firstBody; f <= frets; f++) bodyFrets.push(f);

  const fill = {
    root: 'var(--text)', tone: 'var(--pm)', target: 'var(--mk)', hit: 'var(--mint)', miss: 'var(--surface)', dim: 'var(--tile-strong)', ghost: 'transparent',
  };
  const textFill = { root: 'var(--on-accent)', tone: '#0D0F1A', target: '#0D0F1A', hit: '#0D0F1A', miss: 'var(--red)', dim: 'var(--sub)', ghost: 'var(--sub)' };

  return (
    <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:thin] sm:mx-0 sm:px-0">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ minWidth: Math.min(W, 1000) * (compact ? 0.85 : 0.95) }} className="w-full select-none" role="img" aria-label={ariaLabel}>
        {/* Wood */}
        <rect x={Math.min(nutX, wireX(frets))} y={padT - 8} width={Math.abs(wireX(frets) - nutX)} height={sh * 5 + 16} rx={10}
          fill="var(--tile-strong)" stroke="var(--border)" />
        {/* Inlays */}
        {bodyFrets.filter(f => INLAYS.includes(f)).map(f => (
          <circle key={f} cx={fretX(f)} cy={padT + sh * 2.5} r={5} fill="var(--fill)" />
        ))}
        {bodyFrets.includes(12) && [1.5, 3.5].map(k => <circle key={k} cx={fretX(12)} cy={padT + sh * k} r={5} fill="var(--fill)" />)}
        {/* Nut and fret wires */}
        {from === 0 && <rect x={nutX - 3} y={padT - 8} width={6} height={sh * 5 + 16} rx={2} fill="var(--text)" opacity={0.85} />}
        {bodyFrets.map(f => <line key={f} x1={wireX(f)} x2={wireX(f)} y1={padT - 6} y2={padT + sh * 5 + 6} stroke="var(--rule)" strokeWidth={2} />)}
        {/* Strings */}
        {[0, 1, 2, 3, 4, 5].map(s => (
          <g key={s}>
            <line x1={left ? 6 : labelW + 4} x2={left ? W - labelW - 4 : W - 6} y1={sy(s)} y2={sy(s)} stroke="var(--dash)" strokeWidth={0.8 + (5 - s) * 0.35} />
            {labelStrings && (
              <text x={left ? W - 6 : 6} y={sy(s) + 4} fontSize="11" fontWeight="700" fill="var(--sub)" textAnchor={left ? 'end' : 'start'}>
                {pcName(mod12(tune[s] + capo), settings.accidentals === 'flat' ? 'flat' : 'sharp')}
              </text>
            )}
          </g>
        ))}
        {/* Fret numbers */}
        {bodyFrets.map(f => (
          <text key={f} x={fretX(f)} y={H - 6} textAnchor="middle" fontSize="11" fontWeight={INLAYS.includes(f) || f === 12 ? 800 : 500}
            fill={INLAYS.includes(f) || f === 12 ? 'var(--text)' : 'var(--sub)'}>{f}</text>
        ))}
        {/* Tap targets */}
        {onTap && [0, 1, 2, 3, 4, 5].map(s => [...(from === 0 ? [0] : []), ...bodyFrets].map(f => (
          <rect key={`${s}-${f}`} x={fretX(f) - (f === 0 ? nutW : fw) / 2} y={sy(s) - sh / 2} width={f === 0 ? nutW : fw} height={sh}
            fill="transparent" className="cursor-pointer hover:fill-[var(--fill)]" onClick={() => onTap(s, f)}
            role="button" aria-label={`String ${6 - s}, fret ${f}`} />
        )))}
        {/* Marks */}
        {marks.filter(m => m.f >= (from === 0 ? 0 : from) && m.f <= frets).map((m, i) => {
          const kind = m.kind || 'tone';
          const r = compact ? 10 : 11.5;
          return (
            <g key={i} pointerEvents="none">
              <circle cx={fretX(m.f)} cy={sy(m.s)} r={r} fill={fill[kind]}
                stroke={kind === 'miss' ? 'var(--red)' : kind === 'ghost' ? 'var(--dash)' : kind === 'root' ? 'none' : 'var(--text)'}
                strokeWidth={kind === 'miss' ? 2.4 : kind === 'ghost' ? 1.2 : 1.2} strokeDasharray={kind === 'ghost' ? '3 3' : undefined} />
              {m.label != null && (
                <text x={fretX(m.f)} y={sy(m.s) + 4} textAnchor="middle" fontSize={String(m.label).length > 2 ? 9 : 11} fontWeight="800" fill={textFill[kind]}>{m.label}</text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
