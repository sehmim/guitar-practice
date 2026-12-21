import { Check, X } from 'lucide-react';
import { easiestVoicing } from '../lib/guitar/voicings';
import ChordDiagram from './ChordDiagram';

const cx = (...c) => c.filter(Boolean).join(' ');

/**
 * One chord in a round.
 * show: names | numbers | ear. In numbers/ear mode the name appears after you play it.
 */
export default function ChordCard({ chord, degree, show, result, current, peek, showShape, beatPulse, onOpen }) {
  const done = result === 'good' || result === 'miss';
  const nameVisible = show === 'names' || peek || done;
  const numberVisible = show !== 'ear' || peek || done;
  const v = showShape && nameVisible ? easiestVoicing(chord.rootPc, chord.quality) : null;
  return (
    <button
      onClick={onOpen}
      aria-label={nameVisible ? `${chord.name}, number ${degree}` : numberVisible ? `Number ${degree}` : 'Hidden chord'}
      className={cx(
        'relative flex min-h-[132px] flex-col items-center justify-center gap-1 rounded-card border p-3 text-center transition',
        current ? 'border-accent bg-surface shadow-float ring-2 ring-accent' : 'border-edge bg-glass shadow-shade backdrop-blur-glass',
        result === 'good' && 'bg-[rgba(43,201,138,0.14)]',
        result === 'miss' && 'border-red',
        beatPulse && current && 'animate-beat',
      )}
    >
      {numberVisible && (
        <span className={cx('flex h-8 min-w-[2rem] items-center justify-center rounded-pill px-2 text-row-title', current ? 'bg-accent text-on-accent' : 'bg-pf text-pastel-ink dark:bg-tile dark:text-pm')}>
          {degree}
        </span>
      )}
      {nameVisible
        ? <span className="text-[34px] font-extrabold leading-none tracking-[-1px] text-ink">{chord.name}</span>
        : <span className="text-[34px] font-extrabold leading-none text-dash">?</span>}
      {v && <div className="mt-1"><ChordDiagram voicing={v} size={0.55} /></div>}
      {result === 'good' && <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-pill bg-mint text-pastel-ink"><Check size={15} strokeWidth={3} /></span>}
      {result === 'miss' && <span className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-pill bg-red text-white"><X size={15} strokeWidth={3} /></span>}
    </button>
  );
}
