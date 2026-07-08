# 🎸 FretBoard — Guitar Practice App

Practice guitar chord progressions **by ear**. FretBoard generates chord sequences by scale degree, listens to you play through your mic, and gives instant correct/incorrect feedback — all client-side, no server.

**🔴 Live demo: [guitar-practice-nu.vercel.app](https://guitar-practice-nu.vercel.app)**

---

## Why

The goal is to internalize *which chord each scale degree maps to in any key*. You see `1 4 5 1`, and you should just **know** that in G major that's G → C → D7 → G — without thinking. FretBoard drills that with hidden-answer modes, timed metronome pressure, and pitch detection that checks what you actually played.

---

## Features

### 🎸 Chord Practice
- Random chord sequences by scale degree (1–7), length 1–8
- **Mic pitch detection** — autocorrelation + chroma matching against the expected chord, instant green/red feedback
- **Metronome** — sample-accurate Web Audio scheduling, configurable BPM (40–240), time signature (4/4, 3/4, 6/8), beats-per-chord, with 1-bar count-in
- **Display modes**: full chord names → numbers only → hidden (blind recall). Answer revealed after each play as feedback
- **Manual fallback** — "✓ Got it / ✗ Missed it" buttons if mic is denied or unreliable
- Key + scale selectors with **Random** mode (fresh key each round)

### 🎵 Progressions
- Pre-built classic progressions (I–V–vi–IV, ii–V–I, 12-bar blues…) grouped by genre
- Transpose to any key instantly
- Load any progression straight into Practice for timed drills

### #️⃣ Scale Degrees
- Reference table: all 7 degrees, Roman numerals, chord quality
- Timed flashcard drill — 5 seconds per card, multiple choice from the 7 in-scale chords
- Major and natural minor

### 🧱 Guitar Voicings
- CAGED barre shapes — E / A / D root strings — for every key
- Major, minor, dom7, maj7, min7
- Inline SVG fretboard diagrams (root dot highlighted, barre indicator, fret labels)
- Self-graded drill with weak-spot tracking

### 📖 Logbook
- Every session saved: date, duration, key, scale, tempo, rounds, accuracy, self-rated effectiveness
- Summary stats: total practice time, average accuracy, day streak
- Delete individual entries

---

## Tech Stack

| Layer | Choice |
|-------|--------|
| UI | React 18 + React Router 7 |
| Styling | Tailwind CSS (dark, pedalboard aesthetic) |
| Build | Vite 6 |
| Audio | Web Audio API — mic capture, autocorrelation pitch detection, metronome scheduling (no external audio libs) |
| Charts | Recharts |
| Icons | lucide-react |
| Storage | `window.storage` wrapper (client-side persistence) |
| Deploy | Vercel |

No auth, no backend, no external API calls — everything runs in the browser.

---

## How Detection Works

- Mic → `AnalyserNode` (fftSize 8192)
- Per frame: RMS gate rejects silence/noise, then a **12-bin chroma** vector is computed from the FFT
- Detected chroma is scored against the expected chord's root + quality; a stable match above threshold marks the chord correct
- In tempo mode, detection runs continuously during the allotted beats; in free time it waits for a held pitch (~5 stable frames)
- Metronome uses `AudioContext.currentTime` lookahead scheduling (25ms check / 100ms window) — no `setInterval` drift — and shares the same `AudioContext` as the mic

> Root/chord detection from a single mic is hard. Manual mode is always available as a fallback.

---

## Getting Started

```bash
git clone <repo-url>
cd guitar-practicing
npm install
npm run dev        # http://localhost:5173
```

Build & preview production:

```bash
npm run build
npm run preview
```

Grant microphone permission when prompted for pitch detection. Best experience: Chrome/Edge on desktop, or a phone propped on a music stand.

---

## Project Structure

```
src/
├── App.jsx                    # routing, audio context, detection + metronome loops
├── components/                # ChordCard, ChordVoicingDiagram, AudioDetector,
│                              #   BeatIndicator, FrequencyVisualizer, Timer, ...
├── views/                     # HomeView, PracticeView, ProgressionsView,
│                              #   ScalesView, VoicingsView, LogbookView
├── lib/
│   ├── musicTheory.js         # scale harmonization, getChordAtDegree
│   ├── voicings.js            # CAGED shape templates + transposition
│   ├── pitchDetection.js      # chroma, RMS, chord scoring
│   ├── progressionsData.js    # pre-built progressions
│   └── storage.js             # window.storage wrapper
└── state/reducer.js           # useReducer session/logbook state
```

Full product spec in [`PLAN.md`](./PLAN.md). Architecture notes in [`CLAUDE.md`](./CLAUDE.md).

---

## Scale Harmonization Reference

**Major:** I=Maj · ii=min · iii=min · IV=Maj · V=Dom7 · vi=min · vii°=dim
**Minor:** i=min · ii°=dim · III=Maj · iv=min · v=min · VI=Maj · VII=Dom7

---

## Out of Scope

No user accounts, no backing tracks, no music notation, no server/database.

---

## Deploy

Deployed on Vercel — [guitar-practice-nu.vercel.app](https://guitar-practice-nu.vercel.app). Push to the connected branch, or:

```bash
vercel --prod
```
