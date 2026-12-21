import { mod12 } from '../theory/notes';
import { STANDARD } from './tuning';

export const STRING_SETS = [
  { id: 'top', strings: [3, 4, 5], name: 'Thin strings (G B e)' },
  { id: 'mid', strings: [2, 3, 4], name: 'Middle (D G B)' },
  { id: 'low', strings: [1, 2, 3], name: 'Lower (A D G)' },
  { id: 'bass', strings: [0, 1, 2], name: 'Thick strings (E A D)' },
];

const INVERSION = ['Root on the bottom', 'The 3 on the bottom', 'The 5 on the bottom'];

/**
 * Close-voiced triads on three adjacent strings, low to high on the neck.
 * pcs: [root, third, fifth]. Returns [{ frets: [f,f,f], tones: ['1','3','5'…], inversion, low }]
 */
export function triadShapes(pcs, strings, { maxFret = 15, tuning = STANDARD, labels = ['1', '3', '5'] } = {}) {
  const out = [];
  // Inversions keep the chord-tone order going up: 1-3-5, 3-5-1, 5-1-3.
  for (let inv = 0; inv < 3; inv++) {
    const order = [0, 1, 2].map(k => (inv + k) % 3);
    const base = strings.map((s, k) => mod12(pcs[order[k]] - tuning[s]));
    for (let shift = 0; shift <= maxFret; shift += 12) {
      // Try every octave choice per string that keeps the span small.
      for (const a of [0, 12]) for (const b of [0, 12]) for (const c of [0, 12]) {
        const frets = [base[0] + a + shift, base[1] + b + shift, base[2] + c + shift];
        if (shift && (a || b || c)) continue;
        if (Math.max(...frets) > maxFret) continue;
        const span = Math.max(...frets) - Math.min(...frets);
        if (span > 4) continue;
        const key = frets.join(',');
        if (out.some(o => o.key === key)) continue;
        out.push({ key, frets, strings, tones: order.map(i => labels[i]), inversion: INVERSION[inv], low: Math.min(...frets) });
      }
    }
  }
  return out.sort((x, y) => x.low - y.low);
}

/** The shape nearest to a previous one (smallest total finger movement). */
export function nearestShape(shapes, prev) {
  if (!prev) return shapes[0];
  let best = shapes[0], bestD = Infinity;
  for (const sh of shapes) {
    const d = sh.frets.reduce((a, f, i) => a + Math.abs(f - prev.frets[i]), 0);
    if (d < bestD) { bestD = d; best = sh; }
  }
  return best;
}
