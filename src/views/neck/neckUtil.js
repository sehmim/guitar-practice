import { TUNINGS } from '../../lib/guitar/tuning';
import { mod12, pcName } from '../../lib/theory/notes';

export function tuningOf(settings) {
  return TUNINGS[settings.tuning]?.midi || TUNINGS.standard.midi;
}

/** Marks for every fret whose pitch class is in `labels` (pc → { label, kind }). */
export function marksFor(tuning, labels, { frets = 15, capo = 0, from = 0 } = {}) {
  const marks = [];
  for (let s = 0; s < 6; s++) {
    for (let f = from; f <= frets; f++) {
      const pc = mod12(tuning[s] + capo + f);
      const l = labels[pc];
      if (l) marks.push({ s, f, label: l.label, kind: l.kind || 'tone' });
    }
  }
  return marks;
}

/** Note name for a pitch class using the user's ♯/♭ choice. For "both", pick one at random (drills). */
export function drillName(pc, pref) {
  if (pref === 'both') return pcName(pc, Math.random() < 0.5 ? 'sharp' : 'flat');
  return pcName(pc, pref);
}

/** "string 6 (low E)" style label for a string index (0 = the thick low string). */
export function stringLabel(s, tuning, pref = 'sharp') {
  const extra = s === 0 ? ', the thickest' : s === 5 ? ', the thinnest' : '';
  return `string ${6 - s} (${pcName(mod12(tuning[s]), pref === 'flat' ? 'flat' : 'sharp')}${extra})`;
}

export const ms = t0 => Math.round(performance.now() - t0);
