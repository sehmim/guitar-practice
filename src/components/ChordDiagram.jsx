import { useSettings } from '../lib/settings';

/**
 * Chord box. Strings run low E (left) to high E (right), like looking at the guitar
 * standing up in front of you. Left-handed mode mirrors it.
 * The root note is a filled ink dot; other notes are pastel dots.
 */
export default function ChordDiagram({ voicing, name, size = 1, frets: shown = 4, showNames = false, noteNames }) {
  const { settings } = useSettings();
  if (!voicing) return null;
  const left = settings.leftHanded;
  const base = voicing.baseFret;
  const fretted = voicing.frets.filter(f => f !== null && f > 0);
  const rows = Math.max(shown, fretted.length ? Math.max(...fretted) - base + 1 : shown);
  const W = 120, H = 150;
  const padX = 18, top = 34, gapX = (W - padX * 2) / 5, gapY = (H - top - 16) / rows;
  const sx = i => padX + (left ? 5 - i : i) * gapX;
  const fy = f => top + (f - base + 0.5) * gapY;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} width={W * size} height={H * size} role="img"
      aria-label={`${name || 'Chord'}: ${voicing.frets.map(f => (f === null ? 'x' : f)).join(' ')}`} className="text-ink">
      {name && <text x={W / 2} y={12} textAnchor="middle" className="fill-current" fontSize="13" fontWeight="800">{name}</text>}
      {/* Nut or the starting fret number */}
      {base === 1
        ? <rect x={padX - 1} y={top - 4} width={gapX * 5 + 2} height={4} rx={1.5} className="fill-current" />
        : <text x={left ? W - 4 : 4} y={top + gapY * 0.5 + 4} textAnchor={left ? 'end' : 'start'} fontSize="10" fontWeight="700" fill="var(--sub)">{base}</text>}
      {/* Frets */}
      {Array.from({ length: rows + 1 }, (_, i) => (
        <line key={i} x1={padX} x2={W - padX} y1={top + i * gapY} y2={top + i * gapY} stroke="var(--rule)" strokeWidth={1} />
      ))}
      {/* Strings, thicker at the low end */}
      {[0, 1, 2, 3, 4, 5].map(i => (
        <line key={i} x1={sx(i)} x2={sx(i)} y1={top} y2={top + rows * gapY} stroke="var(--dash)" strokeWidth={1.6 - i * 0.18} />
      ))}
      {/* Barre */}
      {voicing.barre && (
        <rect
          x={Math.min(sx(voicing.barre.from), sx(voicing.barre.to)) - 6}
          y={fy(voicing.barre.fret) - 6}
          width={Math.abs(sx(voicing.barre.to) - sx(voicing.barre.from)) + 12}
          height={12} rx={6} fill="var(--pm)" stroke="var(--text)" strokeWidth={1.2}
        />
      )}
      {/* Open / muted markers and dots */}
      {voicing.frets.map((f, i) => {
        const x = sx(i);
        if (f === null) return <text key={i} x={x} y={top - 10} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--sub)">×</text>;
        if (f === 0) return <circle key={i} cx={x} cy={top - 14} r={4} fill="none" stroke={voicing.isRoot[i] ? 'var(--text)' : 'var(--sub)'} strokeWidth={voicing.isRoot[i] ? 2.2 : 1.4} />;
        const onBarre = voicing.barre && f === voicing.barre.fret && i >= voicing.barre.from && i <= voicing.barre.to && !voicing.isRoot[i];
        if (onBarre) return null;
        const root = voicing.isRoot[i];
        return (
          <g key={i}>
            <circle cx={x} cy={fy(f)} r={6.5} fill={root ? 'var(--text)' : 'var(--pm)'} stroke="var(--text)" strokeWidth={root ? 0 : 1.2} />
            {showNames && noteNames && (
              <text x={x} y={fy(f) + 3} textAnchor="middle" fontSize="7" fontWeight="800" fill={root ? 'var(--on-accent)' : '#0D0F1A'}>{noteNames[i]}</text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
