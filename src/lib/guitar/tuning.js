// Strings are listed low to high (index 0 = string 6, the thick low one).
export const TUNINGS = {
  standard: { name: 'Standard', midi: [40, 45, 50, 55, 59, 64] },
  halfDown: { name: 'Half step down', midi: [39, 44, 49, 54, 58, 63] },
  dropD:    { name: 'Drop D', midi: [38, 45, 50, 55, 59, 64] },
  dadgad:   { name: 'DADGAD', midi: [38, 45, 50, 55, 57, 62] },
  openG:    { name: 'Open G', midi: [38, 43, 50, 55, 59, 62] },
  openD:    { name: 'Open D', midi: [38, 45, 50, 54, 57, 62] },
};

export const STANDARD = TUNINGS.standard.midi;

/** String number as guitarists say it (6 = low E) from an index (0 = low E). */
export const stringNumber = idx => 6 - idx;
export const stringIndex = num => 6 - num;

export function fretMidi(tuning, stringIdx, fret, capo = 0) {
  return tuning[stringIdx] + capo + fret;
}

/** Every fret on a string (0…maxFret) that sounds a pitch class. */
export function fretsForPc(tuning, stringIdx, pc, maxFret = 15, capo = 0) {
  const out = [];
  for (let f = 0; f <= maxFret; f++) {
    if ((fretMidi(tuning, stringIdx, f, capo) % 12 + 12) % 12 === pc) out.push(f);
  }
  return out;
}
