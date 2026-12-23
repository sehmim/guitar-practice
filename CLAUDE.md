# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

React guitar practice app (Vite, multi-file). Original spec in `PLAN.md`; research and roadmap in `docs/research/platform-research.md`; design rules in `docs/design-system.md`.

## Commands

- `npm run dev` — dev server
- `npm test` — Vitest unit tests (theory, voicings + CAGED, audio maths, band patterns + grooves, practice engine, gear catalog, exercises)
- `npm run build` — production build

## Stack

- React 18, React Router 7 (lazy routes), Vite 6
- Tailwind utility classes only; keyframes live in `tailwind.config.js`
- `useState` + `useReducer` for state; app data in `src/lib/practice/store.js` (`useStore()`)
- `src/lib/storage.js` for persistence: `window.storage` when present, else `localStorage`. Never call `localStorage` directly
- Web Audio API only (no external audio libs): mic, pitch, chroma, synth, metronome, onset worklet, pedals, amp
- `lucide-react` for icons, `recharts` for charts
- No external API calls — all client-side. Fonts are self-hosted via `@fontsource`

## Architecture

```
App (TopBar, floating TabBar, routes)
├── TodayView            daily plan (routine.js), share link #r=
├── chords/              PlayDrill, QuizDrill, SongsView, ShapesView, SwitchDrill, CagedView (look / walk / quiz), JamView (play along)
├── neck/                Explorer, NoteFinder, FretQuiz, DegreeFinder, Triads
├── ears/                HomeNote, Jumps, Colors, ChordPath, CopyMe
├── skills/              ScalesView, LegatoView, PickingView, BendsView (Runner: fretboard + tab, at my pace / with the click)
├── beat/                ClickView (useMetronome), TimingView, RecordView
├── gear/                TunerView, PedalsView, BoardView, ToneView (gearKit: useRig, Player, PedalArt)
├── ProgressView         charts, neck map, logbook, backup
└── SettingsView
lib/
├── theory/   notes (spelling, ♯/♭), scales (keys, signatures), chords (qualities, roman numerals), progressions
├── guitar/   tuning, voicings (open + movable shapes, CAGED walk, voicing picker by neck zone or smallest move), triads, exercises (scale shapes, patterns, legato, picking, trill and vibrato maths)
├── audio/    engine (shared AudioContext, mic), pitch (YIN), chroma (chord match), synth, metronome, onset, fx, rig, band (drums, bass, guitar; grooves)
├── gear/     catalog (pedals, order rules, boards, amp knobs, recipes, fixes)
└── practice/ srs (SM-2), store, routine
```

## Key decisions

**Spelling**: pitch classes are integers; names come from letter arithmetic, so every key spells correctly (F major → B♭, G♯ major → F𝄪). With no key, use the ♯ / ♭ / both setting.

**Harmony**: the “classic” chord set follows the original spec — Major: 1=Maj, 2=min, 3=min, 4=Maj, 5=Dom7, 6=min, 7=dim. Minor: 1=min, 2=dim, 3=Maj, 4=min, 5=min, 6=Maj, 7=Dom7. Plain triads and full sevenths are also offered.

**Detection**: single notes use YIN on the shared analyser. Chords use peak-picked chroma averaged over ~300 ms, scored against templates; a match needs a margin over rival chords. Mic opens with echoCancellation, noiseSuppression and autoGainControl off and is closed (tracks stopped) when a page stops listening. Always keep a tap / key fallback.

**Timing**: metronome schedules on `AudioContext.currentTime` with look-ahead — never `setInterval` for audio. Mic and metronome share one `AudioContext`.

**Gear**: pedals and the amp are plain Web Audio nodes (`fx.js`), chained by `Rig` (`rig.js`). Pedal pages use a clean amp so the pedal is what you hear. Do not create a Rig (or any AudioContext sound) before a user tap: use `useRig().peek()` to update only an existing rig.

**Skills**: an exercise is a list of `{ s, f, midi, tech, label }` notes (`exercises.js`). `Runner` plays any list: at my pace (the mic matches the exact note, with Next / pedal keys as the fallback) or with the click (cursor per metronome tick after a one-bar count-in). Bends, vibrato and trills read every pitch frame through `usePitch({ onFrame })`. Speed records go to `fb:bests` via `saveBest`.

**Band**: play-alongs are original grooves over common chord patterns (`GROOVES` in `band.js`), played by synth drums, a synth bass and the Karplus–Strong guitar. Patterns are 16 steps a bar with swing; scheduling uses the same look-ahead on `AudioContext.currentTime` as the metronome. The guitar part strums whatever `pickVoicing` chose for the neck zone, so the play-along doubles as a voicing exercise. When the mic checks chords, the app's guitar is turned off so it only hears the player.

**Practice items**: spaced-repetition IDs use prefixes `note:` `deg:` `int:` `qual:` `num:` `quiz:` `shape:` `path:` `copy:` `triad:` `song:` `timing:` `caged:`. Progress and the daily plan read them by prefix.

## UI

Pastel design system (`docs/design-system.md`): day theme default, night via `.night` on `<html>`. One pastel per section (`<Page tone>`), frosted cards, fully round controls, 44 px minimum touch targets, ink accent for the selected state, mint for done, red for wrong. Large readable text. Mobile first; check 390 px wide.

All copy is written for a 2nd grader: short sentences, everyday words, say what to do next.

## Out of scope

No auth, no recorded audio or copyrighted songs (the play-along band is synthesized), no music notation, no server.
