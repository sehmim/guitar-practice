# FretBoard — guitar practice

A practice app for guitar players of any age. It listens through your mic, plays sounds back to you, and gives you a short plan each day. Everything runs in the browser: no account, no server, nothing sent anywhere.

**Live demo: [guitar-practice-nu.vercel.app](https://guitar-practice-nu.vercel.app)**

The words in the app are written so a 2nd grader can follow them.

---

## What is in it

| Section | Parts |
|---|---|
| **Today** | A 10, 20 or 30 minute plan, built from what you need most. Share a plan as a link (`#r=…`). |
| **Chords** | Play by number (mic checks the chord) · Number quiz · Song chords (famous progressions in any key) · Chord shapes · Quick changes (one-minute changes) · CAGED (the five shapes on the neck, walk up the neck with the click, shape and chord quiz) · Play along (6 grooves with synth drums and bass; pick where on the neck to voice the chords, smallest moves, or climb each time; optional mic check) |
| **Neck** | Look around (any scale or chord, any key, capo, tunings) · Find notes (mic) · Tap quiz · Find numbers · Little chords (triads on string sets) |
| **Ears** | Hear the numbers (scale degrees after a cadence) · Note jumps (intervals) · Chord colors (qualities) · Chord path (progressions by ear) · Copy me (call and response) |
| **Skills** | Scales (every shape of 12 scales in any key, 4 patterns, picked / legato / down-up) · Legato (hammer-ons, pull-offs, slides, trill challenge) · Picking (down-up, finger spider, string crossing and skipping) · Bends and vibrato (bend-to-pitch meter, vibrato wave). Play at your pace or with the click; speed records saved |
| **Beat** | Click (meters, subdivisions, swing, gap click, random mute, speed trainer, tap tempo) · On time? (onset timing vs the click, latency check) · Record me |
| **Gear** | Tuner · What pedals do (15 pedals you can hear) · Build a board (signal chain you can reorder, bypass and follow step by step) · Dial a tone (amp knobs, 6-step method, recipes, fix-it buttons, before/after) |
| **Progress** | Minutes per day, accuracy by area, neck map, ear map, quick-change bests, speed records, logbook, backup file |
| **Settings** | Day / night, ♯ / ♭ / both, left-handed, tuning, sound delay, hands-free keys |

Sharps and flats are spelled by key (F major has B♭, G♯ major has F𝄪). Outside a key you choose ♯, ♭ or both.

Hands-free: Space, → or Page Down = “got it”; ← or Page Up = “missed”. Works with Bluetooth page-turner pedals. The screen stays awake during drills.

---

## Getting started

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # Vitest unit tests
npm run build && npm run preview
```

Say yes to the mic when asked. Use headphones for the Gear pages if you route your own guitar through the virtual pedals.

---

## How it works

- **Theory** — pitch classes as numbers, note names spelled by letter. Keys, scales (12 kinds), 12 chord qualities, Roman-numeral progressions. `src/lib/theory/`
- **Guitar** — tunings, movable CAGED-style voicings plus open chords (checked against each chord’s notes in tests), triad shapes on string sets. `src/lib/guitar/`
- **Listening** — one shared `AudioContext`. Mic opened with echo cancelling, noise suppression and auto gain off. Single notes: YIN. Chords: a peak-picked chroma over ~300 ms, scored against chord templates with a margin. Timing: an `AudioWorklet` onset detector. `src/lib/audio/`
- **Sound** — Karplus–Strong plucked strings, look-ahead metronome on `AudioContext.currentTime`, pedals and an amp built from plain Web Audio nodes. `src/lib/audio/fx.js`, `rig.js`
- **Practice** — spaced repetition (SM-2) on small items (`note:`, `deg:`, `int:`, `qual:`, `num:` …), daily plan builder. `src/lib/practice/`
- **Storage** — `window.storage` when the host provides it, `localStorage` otherwise. Backup and restore as a JSON file.

## Project structure

```
src/
├── App.jsx                 top bar, floating tab bar, routes
├── components/             ui kit (pastel design system), Fretboard, ChordDiagram,
│                           ChordCard, Knob, KeyPicker, ShapeSheet, SubNav
├── views/                  TodayView, ProgressView, SettingsView
│   ├── chords/  neck/  ears/  skills/  beat/  gear/
└── lib/
    ├── theory/             notes, scales, chords, progressions
    ├── guitar/             tuning, voicings, triads, exercises
    ├── audio/              engine, pitch, chroma, synth, metronome, onset, fx, rig, band
    ├── gear/               pedal, amp and tone-recipe catalog
    ├── practice/           srs, store, routine
    ├── hooks.js  settings.jsx  storage.js
```

Design tokens and rules: [`docs/design-system.md`](./docs/design-system.md). Research and roadmap: [`docs/research/platform-research.md`](./docs/research/platform-research.md). Original spec: [`PLAN.md`](./PLAN.md).

## Out of scope

No user accounts, no recorded audio or copyrighted songs (the play-along band is synthesized), no music notation, no server or database.

## Deploy

Deployed on Vercel. Push to the connected branch, or run `vercel --prod`.
