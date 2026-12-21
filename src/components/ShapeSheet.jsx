import { useEffect, useState } from 'react';
import { X, Volume2 } from 'lucide-react';
import { getVoicings } from '../lib/guitar/voicings';
import { STANDARD } from '../lib/guitar/tuning';
import { strum } from '../lib/audio/synth';
import { resumeCtx } from '../lib/audio/engine';
import ChordDiagram from './ChordDiagram';
import { RoundButton, SecButton } from './ui';

export function playVoicing(v) {
  resumeCtx().then(() => strum(v.frets.map((f, i) => (f === null ? null : STANDARD[i] + f)).filter(m => m !== null)));
}

/** Bottom sheet with every way to play a chord. */
export default function ShapeSheet({ chord, onClose }) {
  const [i, setI] = useState(0);
  const voicings = chord ? getVoicings(chord.rootPc, chord.quality) : [];
  useEffect(() => {
    const h = e => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [onClose]);
  if (!chord) return null;
  const v = voicings[i];
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-[rgba(13,15,26,0.35)] p-3 sm:items-center" onClick={onClose} role="dialog" aria-modal aria-label={`${chord.name} shapes`}>
      <div className="w-full max-w-md rounded-sheet border border-edge bg-glass-strong p-5 shadow-float backdrop-blur-glass-strong" onClick={e => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-plan-title text-ink">{chord.name}</h2>
            <p className="text-meta text-sub">Notes: {chord.toneNames.join(' · ')}</p>
          </div>
          <RoundButton label="Close" onClick={onClose}><X size={18} /></RoundButton>
        </div>
        <div className="mt-3 flex flex-col items-center">
          <ChordDiagram voicing={v} size={1.6} />
          <p className="mt-1 text-row-title text-ink">{v.open ? 'Open chord' : v.shape}{v.barre ? ' · with a barre' : ''}</p>
          <p className="text-meta text-sub">Way {i + 1} of {voicings.length}. Black dot = the home note.</p>
        </div>
        <div className="mt-4 flex items-center justify-center gap-2">
          <SecButton onClick={() => setI((i - 1 + voicings.length) % voicings.length)} disabled={voicings.length < 2}>Back</SecButton>
          <SecButton onClick={() => playVoicing(v)}><Volume2 size={18} /> Hear it</SecButton>
          <SecButton onClick={() => setI((i + 1) % voicings.length)} disabled={voicings.length < 2}>Next way</SecButton>
        </div>
      </div>
    </div>
  );
}
