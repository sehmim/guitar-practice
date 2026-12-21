// Progressions as roman numerals. Minor keys read against natural minor, so
// "VII" in A minor is G and "V7" is E7 (the strong, harmonic-minor V).
// Song examples are listed only where the progression is a clear, well-known match.

export const PROGRESSIONS = [
  // ---- major ----
  { id: 'pop', mode: 'major', name: 'The pop four', romans: ['I', 'V', 'vi', 'IV'], style: 'Pop', songs: ['Let It Be', 'With or Without You', "Don't Stop Believin'"] },
  { id: 'fifties', mode: 'major', name: '50s song', romans: ['I', 'vi', 'IV', 'V'], style: 'Pop', songs: ['Stand by Me', 'Heart and Soul', 'Earth Angel'] },
  { id: 'three', mode: 'major', name: 'Three chord song', romans: ['I', 'IV', 'V', 'IV'], style: 'Rock', songs: ['La Bamba', 'Twist and Shout', 'Wild Thing'] },
  { id: 'sad-pop', mode: 'major', name: 'Starts sad', romans: ['vi', 'IV', 'I', 'V'], style: 'Pop', songs: [] },
  { id: 'mixo', mode: 'major', name: 'Southern rock', romans: ['I', '♭VII', 'IV', 'I'], style: 'Rock', songs: ['Hey Jude (ending)'] },
  { id: 'creep', mode: 'major', name: 'Borrowed minor four', romans: ['I', 'III', 'IV', 'iv'], style: 'Rock', songs: ['Creep'] },
  { id: 'canon', mode: 'major', name: 'Canon', romans: ['I', 'V', 'vi', 'iii', 'IV', 'I', 'IV', 'V'], style: 'Classical', songs: ['Canon in D'] },
  { id: 'two-five-one', mode: 'major', name: 'Two five one', romans: ['ii7', 'V7', 'Imaj7', 'IVmaj7'], style: 'Jazz', songs: ['Autumn Leaves (first bars)'] },
  { id: 'rhythm', mode: 'major', name: 'Turnaround', romans: ['I', 'vi', 'ii', 'V7'], style: 'Jazz', songs: ['I Got Rhythm'] },
  {
    id: 'blues12', mode: 'major', name: '12-bar blues', style: 'Blues', songs: ['Johnny B. Goode', 'Hound Dog'],
    romans: ['I7', 'I7', 'I7', 'I7', 'IV7', 'IV7', 'I7', 'I7', 'V7', 'IV7', 'I7', 'V7'],
  },
  {
    id: 'blues12q', mode: 'major', name: '12-bar blues, quick change', style: 'Blues', songs: [],
    romans: ['I7', 'IV7', 'I7', 'I7', 'IV7', 'IV7', 'I7', 'I7', 'V7', 'IV7', 'I7', 'V7'],
  },
  // ---- minor ----
  { id: 'watchtower', mode: 'minor', name: 'Climb down', romans: ['i', 'VII', 'VI', 'VII'], style: 'Rock', songs: ['All Along the Watchtower'] },
  { id: 'epic', mode: 'minor', name: 'Epic minor', romans: ['i', 'VI', 'III', 'VII'], style: 'Rock', songs: ['Zombie'] },
  { id: 'andalusian', mode: 'minor', name: 'Spanish steps', romans: ['i', 'VII', 'VI', 'V7'], style: 'Latin', songs: ['Hit the Road Jack', 'Runaway'] },
  { id: 'minor-home', mode: 'minor', name: 'Minor home run', romans: ['i', 'iv', 'V7', 'i'], style: 'Classical', songs: [] },
  { id: 'minor-251', mode: 'minor', name: 'Minor two five one', romans: ['iiø7', 'V7', 'i', 'i'], style: 'Jazz', songs: ['Autumn Leaves (minor bars)'] },
  {
    id: 'minor-blues', mode: 'minor', name: 'Minor blues', style: 'Blues', songs: ['The Thrill Is Gone'],
    romans: ['i', 'i', 'i', 'i', 'iv', 'iv', 'i', 'i', 'VI', 'V7', 'i', 'V7'],
  },
];

export const STYLES = [...new Set(PROGRESSIONS.map(p => p.style))];

export function progressionById(id) {
  return PROGRESSIONS.find(p => p.id === id);
}
