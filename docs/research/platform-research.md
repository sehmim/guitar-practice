# FretBoard: Platform Research and Roadmap

Date: 2026-12-21 · Scope: code audit, competitor and pedagogy research, positioning, roadmap.

## 0. Summary

- **The core idea is uncommon.** "See `1 6 4 5` in E♭, play it, have the mic check it" (degree-number recall under tempo, verified by listening) is not offered by any major platform found. Ear trainers do it on screen. Lesson apps grade play-along to tabs.
- **Correctness bugs undercut trust.** Chord diagrams draw the wrong shapes. Every flat key is misspelled (F major shows `A#`). The detector accepts wrong chords (Am, Cm and Em all pass as C).
- **The market is split.** Incumbents (Yousician, Fender Play, Ultimate Guitar, Pickup Music) compete on song and video content and on coaching. The fundamentals (fretboard, ears, chord changes, metronome, practice log) are spread across many single-purpose apps. JustinGuitar alone ships three separate practice apps.
- **Positioning: a practice gym for guitar musicianship.** One browser app for 10–20 minutes a day, mic-verified, adaptive, free and private. One spine, the number system, runs through **Hear → Name → Find → Play → Jam**.
- **Build order:** P0 fixes and ♭/♯ spelling → Fretboard Explorer → Ear Training (needs a sound engine) → Changes and Rhythm → Practice Engine (spaced repetition) → Jam mode.

---

## 1. Current state

### 1.1 Strengths to keep

| Asset | Why it matters |
|---|---|
| Degree → chord recall loop with tempo pressure and mic check | This is the differentiator. It trains the Nashville-number reflex that lesson apps skip. |
| Lookahead metronome on `AudioContext.currentTime`, shared with the mic | The right foundation for drills, backing tracks and rhythm grading. |
| No account, client-only, instant start | Low friction. Fits phone-on-music-stand use. Privacy is a selling point. |
| ~2.4k LOC, Vite + React 18 | Small enough to refactor safely now. |
| Genre-grouped progression library with transpose | A content seed for ear training and jam mode. |

### 1.2 Verified defects

Each row was confirmed in a production build (`npm run build`), with a Node script over `src/lib`, and with a Playwright screenshot.

![Voicing diagrams for G major](img/voicing-diagram-bug.png)

*G major in `/voicings`. Notes on the lowest fret are never drawn, so no root dot appears in any shape. The barre floats above the grid. The `3fr`/`10fr`/`5fr` labels sit beside rows that hold the next fret's notes. The strings are mirrored: low E is on the right, and the mute marks fall on the right.*

| # | Sev | Defect | Location | Evidence |
|---|---|---|---|---|
| B1 | High | Chord diagrams draw the wrong shapes. Notes at the base fret are skipped (`relF < 1`). The barre is drawn half a fret above the grid. Labels are off by one row. Strings are mirrored. This affects every non-open voicing, both in Voicings and in the Practice popups. | `components/ChordVoicingDiagram.jsx:11-13,36,44,53` | Screenshot above |
| B2 | High | Spelling is sharps-only. F major renders `F Gm Am A# C7 Dm Edim`. E♭ major exists only as `D#` (`D# Fm Gm G# A#7 Cm Ddim`). D minor shows `A#`. Every flat key and its relative minor is wrong. | `lib/musicTheory.js:1`, `lib/voicings.js:1-5`, key selectors | Script |
| B3 | High | The detector accepts wrong chords. The score is the mean of the expected chord's tones in the chroma, with a threshold of 0.35. With C expected, playing Am, Cm or Em scores 0.67 and is accepted. With G7 expected, Bdim scores 0.75 and is accepted. The wrong quality is never caught, so accuracy is inflated. | `lib/pitchDetection.js:29-36`, `App.jsx:87` | Script |
| B4 | High | Minor-key progressions named with `V` render as minor `v`. In A minor, the "ii°–V–i", "i–iv–V" and Andalusian cadences produce Em, not E/E7. The data stores degrees only, with no quality per step. | `lib/progressionsData.js:109,116,119,125,142` | Code |
| B5 | Med | The E-shape `min7` template is identical to `minor`, so it plays a plain minor triad. | `lib/voicings.js:35` | Script |
| B6 | Med | The A-shape minor, dom7, maj7 and min7 templates have `barre: null`, so Bm `x24432` shows no barre. Open shapes get `barreFret = 0`, which is drawn over the nut. | `lib/voicings.js:16,21,31,36` | Script |
| B7 | Med | `dim` mixes dim7 (the E and D shapes, 4 notes) with a dim triad (the A shape). | `lib/voicings.js:24-28` | Script |
| B8 | Med | The mic opens with default voice processing (echo cancellation, noise suppression, AGC), which alters sustained instrument tones. Tracks are never stopped, so the mic stays live after a session and each session opens another stream. | `App.jsx:56,71-76` | Code |
| B9 | Med | `SET_DETECTED` is dispatched on every animation frame, so the whole app re-renders about 60×/s while sound is present. | `App.jsx:105` | Code |
| B10 | Med | Logbook duration includes paused time. `roundsCompleted` is saved one low because the final round is not counted. | `views/PracticeView.jsx:132,145`, `state/reducer.js:95` | Code |
| B11 | Low | Free-time mode cannot be reached because the UI has no tempo toggle. If it were enabled: the stability check is a no-op (`stableNoteRef` is overwritten before the compare), and "Missed" soft-locks the round because nothing lets you retry. | `state/reducer.js:9,113-124`, `App.jsx:104,125`, `components/ManualControls.jsx:5` | Code |
| B12 | Low | "Hidden" display mode is implemented but cannot be selected. The tap tempo from the spec is missing. 6/8 is clicked as six beats with no accent on beat 4, so it has no compound feel. | `views/PracticeView.jsx:51-52`, `App.jsx:167` | Code |
| B13 | Low | The count-in → playing transition restarts the scheduler (`roundState` is in the effect deps). This can double a click or shift the grid. | `App.jsx:214` | Code |
| B14 | Low | Content errors: both "12-bar" blues are 8 bars and use triads instead of I7/IV7/V7. Some song attributions are wrong: "Creep" is I–III–IV–iv, not i–iv–VII–III. "Hotel California" and "Smoke on the Water" are not i–VII–VI–VII. Some entries are placeholders ("Funk groove staple"). | `lib/progressionsData.js:33,89,91,108` | Script and review |
| B15 | Low | Docs have drifted. `CLAUDE.md` describes a single-file artifact with YIN detection and no localStorage. The code is a multi-file Vite app with FFT chroma detection and localStorage. `recharts` is a dependency but is never imported. `frequencyToNote` is unused. | `CLAUDE.md`, `package.json`, `lib/musicTheory.js:35` | Code |

### 1.3 Gaps against the goal

- **No fretboard view.** The only neck graphics are 6×5 chord boxes. There are no scales, arpeggios, intervals or note names on the neck.
- **No ear training.** The app never plays a note or chord. In practice, "by ear" means recall by number.
- **"Scales" is not about scales.** It holds degree → chord flashcards. There are no pentatonic, major or mode shapes.
- **Partial CAGED.** Only the E, A and D shapes exist. The C and G shapes are missing, and there are no triads or open-position voicings.
- **No memory of weak spots.** Drill results are not persisted, so there is no adaptivity and no spaced repetition.
- **Not hands-free.** All input is touch or click. There are no keyboard or pedal shortcuts, and the screen can sleep mid-session.
- **No tuner, no tests, no PWA/offline.**

---

## 2. Landscape: what other platforms teach and how

### 2.1 Platforms

Prices are as found in 2025–26 sources and vary by region and promotion.

| Platform | Model | Teaches / tools | Feedback | Price | Takeaway for FretBoard |
|---|---|---|---|---|---|
| **Yousician** | Gamified play-along | Chords, strumming, fingerpicking, "workouts"; GuitarTuna tuner; "June" AI teacher chat | Mic; notes and timing | Subscription, free trial | Reviewers say it caps out past beginner and complain about timing/pickup accuracy. The plateau player is underserved. |
| **Fender Play** | Video lesson paths by genre | Songs, technique; R&B/Soul path (Mar 2026); Practice, Feedback and Jam modes; Samsung TV app (announced for 2026); Fender Studio/Songs apps | Feedback mode; **Play 1:1** human coaching via Blayze (live or async video) | $19.99/mo, $149.99/yr | Coaching is the premium layer. Self-recording is a cheap analog. |
| **JustinGuitar** | Free structured course + satellite apps | One Minute Changes (auto-picks your weakest pairs), Note Trainer ($4.99), Interval Ear Trainer ($1.99) | Mostly self-reported | Free / low cost | The fundamentals are split across three apps. Unifying them is the opening. |
| **Pickup Music** | Curriculum "pathways" | Beginner→Late-Intermediate, CAGED Bootcamp, **Triads pathway** (6 grades, daily plans, assessments), soloing; live-band jams | Video submission feedback | Subscription, 14-day trial | Triads, CAGED and chord tones are the intermediate curriculum. Teach them as drills. |
| **Ultimate Guitar** | Tab catalogue | **Practice Mode**: plays along to 23k+ official tabs, later chords | Mic; accuracy % and rhythm % | Pro tier (~$39.99/yr in one report) | Even tab sites now grade rhythm. Rhythm % is expected. |
| **Rocksmith+** | Real-guitar game | Song library, arrangements | Cable/mic note tracking | From ~$6/mo on discount (Jul 2026 update: small team) | The game model is costly to sustain. Do not compete on licensed songs. |
| **Guitar Tricks / Gibson / Simply Guitar** | Lesson libraries | 11k+ lessons (GT); per-song virtual amp (Gibson); beginner mic feedback (Simply) | Mic (Gibson, Simply) | ~$10–30/mo | Content moats. Avoid. |
| **Moises** | AI audio tools | Stem separation, chord detection (3 levels), capo mode, section looping | n/a | Freemium | Users expect AI chord detection to be good. Our detector must not be lenient. |
| **Soundslice** | Notation synced to audio/video | Pitch-preserving slowdown, gapless loops, **speed training** (auto tempo increase per loop) | n/a | Freemium | Tempo ramps are a standard power tool. Apply them to every drill. |
| **Fretonomy / Fret Pro** | Fretboard trainers | 30+ games (notes, intervals, chords, scales); Fret Pro uses **spaced repetition** for notes | Tap on screen | Freemium; Fret Pro $34.99/yr family | Fretboard drills are mostly off-instrument. Mic-verified on the real neck is the gap. |
| **Functional Ear Trainer / Toned Ear / EarMaster / ToneGym** | Ear training | Tones in key context (Benbassat); scale degree after a progression; progression ID by roman numeral with a guitar answer UI; gamified contests | On-screen answers | Free–paid | Functional (degree-based) ear training matches our number spine. Add "answer by playing". |
| **iReal Pro / Strum Machine** | Backing bands | Any chart, any key or tempo, loops, **auto tempo increase**, scale suggestions; Strum Machine is web-based with real-instrument samples | n/a | Paid / freemium | "Just practice" means a band on demand. It can be synthesized locally. |
| **Gap Click / Soundbrenner** | Metronomes | Click/gap bars (Benny Greb), subdivisions, accents, practice tracker | n/a | $2.99 / freemium | Gap click and subdivisions are expected by serious players. |
| **Duolingo Music** | Gamified theory | Piano-based; guitar modules "planned" via the NextBeat acquisition (no date) | On-screen | Free/Super | A future entrant for casual learners. Stay deeper on the instrument. |
| **New AI coaches** (SoundGate, Soundcheck, Chordie AI) | Listen + tutor | Real-time fretboard mirror, generated routines, chat Q&A | Mic + LLM | Mostly subscription | "Personal routine from your data" is becoming table stakes. A rule-based version is enough to start. |

Market context: 2025 estimates for guitar-learning software range from about $118M to $2.8B depending on definition. Online music education overall is about $3.8–3.9B. Treat these as directional only: definitions differ and the reports are paywalled.

### 2.2 What tutors teach: the curriculum consensus

| Stage | Topics | Where it is taught | FretBoard today |
|---|---|---|---|
| Beginner | Open chords, clean changes, strumming, simple songs | JustinGuitar course + One Minute Changes; Fender Play; Simply Guitar | No changes drill; barre-only voicings |
| Early intermediate | Barre chords, CAGED, pentatonic boxes, numbers/roman numerals, intervals | Pickup CAGED Bootcamp; Fretonomy; Interval Ear Trainer | Numbers ✓; E/A/D shapes only; no pentatonics or intervals |
| Intermediate | Triads by string set, connecting positions, chord tones/arpeggios, modes, functional ear training, improvising over changes, transcription | Pickup Triads and Soloing pathways; Functional Ear Trainer; iReal Pro; TrueFire ear-training course | None |
| All stages | Metronome with tempo ramps, looping/slowdown, practice log | Soundslice, Gap Click, Soundbrenner, practice-journal apps | Metronome ✓ (no ramp, no gap); log ✓ |

### 2.3 Patterns

1. **The incumbents' moat is content** (licensed songs, video courses, instructors). That is expensive to copy and not where a client-only app wins.
2. **Mic feedback is table stakes but narrow.** It grades "play along to this tab". No one grades musicianship recall, such as "play the ♭VII in A without looking".
3. **The fundamentals are split** across chord-change counters, fretboard games, ear trainers, metronomes and journals. Players juggle 4–5 apps.
4. **Personalization is the premium tier**: human coaching (Fender 1:1, Pickup video review) and AI coaches (Yousician June, SoundGate).
5. **Power-user practice tools are expected**: tempo ramps, gap click, loops, transposition, a backing band.
6. **Retention is the industry's main problem.** Fender's CEO has said that about 90% of beginners quit within a year. This is a company claim, and the methodology is unpublished.

---

## 3. Learning science and pedagogy to build on

| Principle | Evidence / source | Product implication |
|---|---|---|
| Functional ear training | Benbassat's method: identify tones relative to a key centre set by a cadence (Functional Ear Trainer). Toned Ear plays a progression and then a single note. | Every ear drill starts with a cadence and is answered as a degree number, which is the same language as Practice. |
| Fretboard memorization | The teacher consensus: natural notes first; one note everywhere (Pickup); one string at a time (LectureOwl, TrueFire); octave shapes link strings (TrueFire, Soundfly); notes repeat above fret 12 | Note Finder levels follow this order: naturals → one string → octave shapes → whole neck. |
| Triads / CAGED as the bridge | Pickup Triads pathway: link to CAGED, move across string sets, flat the 3rd for minor, solo with chord tones | Triad Navigator and target-tone drills. |
| Chord-change fluency | One Minute Changes: clean changes per minute per pair; focus on the worst pairs | Count changes with the mic and auto-pick the weakest pairs. |
| Slow → fast | Soundslice: 50% × 3 clean → +10% until 100%; iReal / Strum Machine auto speed-up | A speed trainer that wraps every drill. |
| Internal time | Benny Greb's Gap Click: alternate click and silence | Gap-click option on the metronome. |
| Spacing | A strong benefit for simple motor tasks (meta-analytic d ≈ 0.76, cited in Wiseheart 2017). **No** benefit at minute-scale lags for piano sequences (Wiseheart 2017). A strong benefit for song learning at 3-week retention (Katz 2021). | Space reviews across **days**, not minutes. An item-level scheduler is justified for retention. |
| Interleaving | Carter & Grahn 2016: interleaved schedules improved clarinetists' later performance, with better focus and error-spotting. A follow-up found the benefit for woodwinds but not brass. | Daily routines mix skills (fretboard, ears, changes) rather than blocking one. |

---

## 4. Positioning

**Practice gym for guitar musicianship.** It is not a song library.

- **Who:** the plateaued player. They know open chords and strum songs, but cannot navigate the neck, play by ear, or improvise. This is where Yousician "caps out", and this player currently juggles single-purpose apps.
- **Promise:** 10–20 focused minutes a day, everything in one place, verified on the real guitar, adapting to weak spots. Free, private, in the browser.
- **Spine:** the number system, used the same way in every pillar.

```
 HEAR (ear training) → NAME (degrees, theory) → FIND (fretboard) → PLAY (mic-verified) → JAM (backing band)
        P2                    existing core            P1                 P0/P3                  P4
                                   └────────── Practice Engine (P5) schedules all of it ──────────┘
```

- **Non-goals:** licensed song catalogues, video courses, social feed, accounts (opt-in at most).

---

## 5. Roadmap by pillar

Effort for one developer: **S** ≤ 2 days · **M** ≤ 2 weeks · **L** > 2 weeks.

### P0: Foundation fixes (do first)

| Item | Change | Effort |
|---|---|---|
| Pitch-class model + ♭/♯ spelling | Integer pitch classes internally; spell at render (§6). | M |
| Diagram rewrite | Low E on the left; draw the base-fret row; gold root dot; barre only when ≥ 2 strings share the fret; left-handed toggle; snapshot tests. | S |
| Voicing templates | Fix E-min7 and the A-shape barres; split dim / dim7; add m7♭5, sus2, sus4, add9, and the C and G CAGED shapes; test that each voicing's pitch content equals its formula. | S |
| Progression model | Roman-numeral strings with quality (`"i iv V7 i"`), harmonic-minor V, real 12-bar (`I7 I7 I7 I7 IV7 IV7 I7 I7 V7 IV7 I7 V7`, plus a quick-change variant), corrected attributions, no placeholders. | S |
| Chord detection v2 | Raw mic constraints, checked with `getSettings()`; 200–400 ms windowed chroma; score all chord templates; accept only if the expected chord wins by a margin; report "root ✓ / quality ✗". | M |
| Mic lifecycle + perf | Stop tracks on end. Move analysis off the React render path (AudioWorklet or a throttled external store). | S |
| Hands-free | Screen Wake Lock during sessions. `Space` / `→` / `PageDown` = got it / next; `←` / `PageUp` = missed. Bluetooth page-turner pedals send these keys. Tap tempo. | S |
| Persistence | Per-item stats for every drill (groundwork for P5). Fix logbook pause time and round count. | S |
| Expose finished work | Hidden mode; free-time toggle (after fixing B11). | S |
| Tests + docs | Vitest (theory, spelling, voicings, progressions), Playwright smoke, CI. Update `CLAUDE.md`. | S |

### P1: Fretboard Explorer

| Feature | What it does | Edge over others | Effort |
|---|---|---|---|
| Neck component | SVG neck 0–22 frets; labels for note / interval / degree; ♯ / ♭ / both; left-handed; alternate tunings; capo | The base for every overlay | M |
| Overlays | Major, minor, pentatonic, blues, 7 modes, harmonic/melodic minor; arpeggios; CAGED zones; triads by string set; intervals from a root | Overlays labelled in **degrees of the current key**, not only note names | M |
| **Note Finder (mic)** | "Play every B♭ on string 3" → "…anywhere". Timed and pitch-detected. | Fretboard trainers found are tap-only. Single-note detection is reliable. | M |
| Fret Quiz (off-guitar) | Tap the fret for a named note, for practice away from the guitar | Requested by Fret Pro reviewers | S |
| Degree Finder | Key + degree → play it ("♭7 in A", "3 of E♭") | Extends the number spine onto the neck | S |
| Triad Navigator | Play I–IV–V triads on a string set; the mic checks pitch classes | Pickup teaches this on video. No mic-verified drill found. | M |
| Neck heatmap | Accuracy and latency per string/fret; feeds the scheduler | Visible mastery | S |

### P2: Ear Training

| Feature | What it does | Edge | Effort |
|---|---|---|---|
| Sound engine | Karplus–Strong plucked string plus simple pad, bass and drum synths in Web Audio. No samples, no external libs. | Prerequisite for P2 and P4 | M |
| Functional degrees | Cadence (I–IV–V–I), then a tone. Answer by number **or by playing it** (mic). | Benbassat's method with guitar input | M |
| Progression dictation | Hear 3–4 chords in a key, then name or play the degrees. This is the inverse of today's Practice mode. | EarMaster does it on screen. FretBoard can require it on the guitar. | M |
| Intervals and qualities | Melodic and harmonic intervals with the shape revealed on the neck; maj / min / 7 / maj7 / m7 / dim / sus | Table stakes | S |
| Call and response | The app plays a 2–6 note phrase; you answer on the guitar; the mic grades the sequence | The most direct "play by ear" transfer | M |
| Adaptive levels | Grow the degree set 1-3-5 → diatonic → chromatic; vary register and tempo | Keeps the learner at the edge of their ability | S |

### P3: Changes and Rhythm

| Feature | What it does | Edge | Effort |
|---|---|---|---|
| One Minute Changes (mic) | Counts clean changes per minute per pair, keeps your best per pair, auto-picks the weakest pairs | JustinGuitar's app relies on manual counting | M |
| Speed trainer | Wraps any drill: start BPM, +n after k clean reps, ceiling | Others ramp playback, not drills | S |
| Gap click | x bars of click, y bars of silence; random mutes | Greb method | S |
| Metronome 2.0 | Subdivisions, accents, swing, true 6/8 (2 dotted beats); click timbre outside the analysis band | Parity | S |
| Timing accuracy | Onset detection vs the grid; ms offsets; rhythm % | Matches UG Practice Mode's rhythm score | M |

### P4: Jam and Improvise ("just practice")

| Feature | What it does | Edge | Effort |
|---|---|---|---|
| Backing band | Generated from any roman-numeral progression; styles (rock 8ths, shuffle, funk 16ths, ballad, bossa); key, tempo, loop, auto speed-up | Synthesized locally, so still no server. Requires dropping "no backing tracks" from the non-goals. | L |
| Follow overlay | The neck shows the current chord's tones and scale live, bar by bar | iReal suggests scales as text. A live on-neck view is rarer. | M |
| Target-tone game | Land on the 3rd or 7th of each chord on beat 1; mic-verified | Makes chord-tone soloing measurable | M |
| Random jam | Genre-weighted random progressions; "hidden" variant where you name degrees by ear while comping | Merges ear training and jam | S |
| Looper | Record, loop and layer via MediaRecorder | Practice utility | M |

### P5: Practice Engine (retention)

| Feature | What it does | Edge | Effort |
|---|---|---|---|
| Daily routine | 10/20/30-minute sessions; interleaved blocks across pillars, built from weak items | Replaces 4–5 apps | M |
| Scheduler | Item-level spaced repetition (SM-2 / FSRS-lite) over notes, degrees, voicings, intervals and chord pairs; reviews spaced across days | Fret Pro does this for notes only | M |
| Skill map | Keys × degrees grid, neck heatmap, chord-pair matrix, interval matrix | Visible progress | M |
| Logbook 2.0 | Per-skill trends (recharts is already a dependency); JSON export/import | Works without accounts | S |
| Self-recording | Record a take, replay it, tag it | Cheap analog of Fender 1:1 / Pickup video review | S |
| Share a routine | Encode the routine in the URL hash, so a teacher can send it to a student with no server | Teacher channel | S |

### Later / moonshots

- **ML polyphonic detection.** Spotify Basic Pitch has a TypeScript port, runs in the browser, is Apache-2.0, and was trained partly on GuitarSet. Its authors say it works best on sparse polyphony. Benchmark it against DSP v2 on the fixture set before adopting it, and lazy-load the model.
- **Avoid essentia.js in closed-source code.** It is AGPL-3.0 unless separately licensed.
- **Web MIDI input** for MIDI pickups, which give exact per-string note data.
- **PWA**: installable and offline, so it can sit on the home screen at the music stand.
- **AI coach.** Start rule-based ("weakest: degree 6 in E♭; string 5, frets 7–10"). Add an opt-in LLM later.
- **Optional sync/accounts**, strictly opt-in. They conflict with the "no server" principle.

---

## 6. Flats and sharps: spec

**Model:** integer pitch classes (0–11) everywhere: detection, voicings, fretboard, scheduler. Note names exist only at render time.

**Spelling by letter arithmetic.** Each scale degree takes the next letter, so accidentals follow from the key:

```js
const LETTERS = ['C','D','E','F','G','A','B'];
const NATURAL_PC = [0, 2, 4, 5, 7, 9, 11];
const ACC = { '-2': '𝄫', '-1': '♭', '0': '', '1': '♯', '2': '𝄪' };

// tonic = { letter: 3, pc: 5 } for F;  intervals = [0,2,4,5,7,9,11] for major
function spellDegree(tonic, intervals, degree) {
  const letter = (tonic.letter + degree - 1) % 7;
  const pc = (tonic.pc + intervals[degree - 1]) % 12;
  const acc = ((pc - NATURAL_PC[letter] + 18) % 12) - 6;   // -2 … +2
  return LETTERS[letter] + ACC[acc];
}
// F major, degree 4 → letter B, pc 10, natural 11 → acc -1 → "B♭"
```

| Key (now → after) | Chords, degrees 1–7 |
|---|---|
| F major, now | `F Gm Am A# C7 Dm Edim` |
| F major, after | `F Gm Am B♭ C7 Dm E°` |
| "D#" major, now | `D# Fm Gm G# A#7 Cm Ddim` |
| E♭ major, after | `E♭ Fm Gm A♭ B♭7 Cm D°` |

**Key list** (default to the fewest accidentals; offer an enharmonic toggle where noted):

| Major | Signature | Relative minor |
|---|---|---|
| C | none | Am |
| G · D · A · E · B | 1♯ · 2♯ · 3♯ · 4♯ · 5♯ | Em · Bm · F♯m · C♯m · G♯m |
| F♯ / G♭ (toggle) | 6♯ / 6♭ | D♯m / E♭m |
| D♭ (alt C♯) | 5♭ (7♯) | B♭m (A♯m) |
| A♭ · E♭ · B♭ · F | 4♭ · 3♭ · 2♭ · 1♭ | Fm · Cm · Gm · Dm |

**UI**
- A key chip with its signature, e.g. `E♭ major · 3♭ (B♭ E♭ A♭)`.
- Where there is no key (free fretboard, tuner), a user preference: ♯ / ♭ / both (`A♯/B♭`).
- Unicode ♭ ♯ for display; ASCII `b` and `#` accepted as input.
- A new micro-drill: enharmonics, key signatures, circle of fifths.

**Tests:** table-driven over all 30 conventional key names × 7 degrees, plus the theoretical keys (G♯ major → F𝄪).

---

## 7. Architecture changes

| Area | Now | Proposed |
|---|---|---|
| Pitch model | Note-name strings, sharps only | Pitch-class ints + spelling layer |
| Mono pitch | None (`frequencyToNote` unused) | YIN or MPM in an AudioWorklet → tuner, Note Finder, call and response |
| Chord check | 1-frame chroma; mean of chord tones ≥ 0.35 | 200–400 ms window after onset; harmonic-weighted log-frequency chroma; cosine against all templates; top-1 plus margin |
| Onsets | None | Spectral-flux onsets → change counting, timing accuracy |
| Scheduler | Inside a React effect, restarted on state changes | Standalone scheduler class (metronome, count-in, band); React subscribes to beat events |
| Render load | Dispatch per frame | Worklet → throttled external store (`useSyncExternalStore`) |
| Mic | `{audio: true}`, tracks never stopped | `echoCancellation/noiseSuppression/autoGainControl: false`, verified with `getSettings()`; level calibration; `track.stop()` |
| Storage | localStorage, session entries only | Versioned schema `{v, settings, items{id: stats}, sessions[]}`; IndexedDB; export/import |
| Tests | None | Vitest + Playwright + **recorded audio fixtures** (correct chord, wrong quality, relative minor, single notes, click bleed) run through the detector in CI |
| Delivery | SPA | PWA + Wake Lock + keyboard/pedal input |

Proposed layout:

```
src/lib/theory/    pc · spell · scales · chords · harmonize · roman
src/lib/guitar/    tuning · fretboard · voicings
src/lib/audio/     engine · scheduler · synth/{pluck,drums,click} · detect/{yin,chroma,chords,onset} · worklet
src/lib/practice/  items · srs · routine · stats
src/store/         settings · session · progress (versioned)
src/views/         Practice · Fretboard · Ear · Changes · Jam · Progress
```

---

## 8. Sequencing

| Phase | Scope | Exit criteria |
|---|---|---|
| **Now** | P0 | Every voicing passes the pitch-content tests; all key spellings pass; false accepts < 5% on the fixture set |
| **Next** | P1 core (neck, overlays, Note Finder, Degree Finder) + P2 core (sound engine, functional degrees, progression dictation) + tuner | One 15-minute routine spans three pillars |
| **Then** | P3 (One Minute Changes, speed trainer, gap click, timing) + P5 (routine builder, scheduler, skill map) | 7-day return rate is measurable locally |
| **Later** | P4 jam, ML detection experiment, PWA polish, shared routines | n/a |

## 9. Metrics (local-first)

- **Detection quality:** false-accept and false-reject rates on the fixture set. Track these in CI.
- **Habit:** sessions per week, minutes per session, streaks. Stored locally.
- **Learning:** median note-find latency per neck cell; ear accuracy per degree; changes per minute per pair; BPM ceiling per drill.
- **Analytics:** if added, opt-in and anonymous. The home page promises "No tracking."

---

## 10. Sources

**Platforms**
- Yousician: [American Songwriter review](https://americansongwriter.com/yousician-review/) · [Tom's Guide](https://www.tomsguide.com/opinion/ive-used-this-app-to-learn-guitar-and-it-really-works) · [App Store](https://apps.apple.com/gb/app/yousician-learn-instruments/id959883039) · [AI Guitar Teacher (June)](https://apps.apple.com/us/app/id1640426327)
- Fender: [Play 1:1 with Blayze](https://www.fender.com/newsroom/270321-fender-unveils-fender-play-1-1-adding-personalized-instruction-to-the-fender-play-platform-in-partnership-with-blayze/) · [Samsung TV app](https://www.guitarworld.com/gear/plugins-apps/fender-play-on-samsung-tvs) · [Subscription pricing](https://www.fender.com/en-US/digital-products/fender-play/fender-play-subscription/fender-play-annual-subscription.html) · [R&B/Soul path](https://guitargirlmag.com/?p=57403) · [Fender Studio](https://www.fender.com/newsroom/270248-introducing-fender-studio-record-jam-and-create-with-the-authentic-sound-of-fender-amps-and-effects/) · [Fender Songs](https://www.fender.com/newsroom/271233-fender-launches-new-app-fender-songs-offers-immersive-playing-experience-with-apple-music/) · [90% quit claim (MusicRadar)](https://www.musicradar.com/news/90-of-beginner-guitar-players-give-up-within-a-year-says-fender)
- JustinGuitar: [One Minute Changes](https://apps.apple.com/app/id778908544) · [Note Trainer](https://apps.apple.com/us/app/id6761114951) · [Interval Ear Trainer](https://apps.apple.com/us/app/id559753482)
- Pickup Music: [Triads pathway](https://www.pickupmusic.com/guitar/guitar-classes/triads-learning-pathway) · [CAGED Bootcamp](https://pickupmusic.com/master-classes/caged-bootcamp) · [Fretboard notes](https://www.pickupmusic.com/blog/guitar-fretboard-notes) · [App](https://apps.apple.com/app/id6503952069)
- Ultimate Guitar: [What is UG Practice Mode](https://help.ultimate-guitar.com/en/articles/14588372-what-is-ug-practice-mode) · [Launch](https://www.mu.se/post/ultimate-guitar-launches-practice-mode) · [TechRadar](https://www.techradar.com/computing/websites-apps/ultimate-guitar)
- Rocksmith+: [Dev team update](https://www.ubisoft.com/en-gb/game/rocksmith/plus/news-updates/6QLRU2tVz1xa2X2qFNS9b/rocksmith-dev-team-update-where-we-are-whats-next-and-where-we-stand)
- Guitar Tricks / Gibson / Simply Guitar: [Preply](https://preply.com/en/blog/best-electric-guitar-learning-apps/) · [American Songwriter](https://americansongwriter.com/best-guitar-learning-app/) · [Gibson App](https://apps.apple.com/us/app/gibson-learn-to-play-guitar/id1116032929)
- Moises: [Advanced chord detection](https://moises.ai/blog/latest/advanced-chord-detection/) · [Capo mode](https://moises.ai/features/guitar-capo-mode/)
- Soundslice: [Speed training](https://www.soundslice.com/help/en/player/basic/286/speed-training/) · [Slowdown and looping](https://www.soundslice.com/blog/199/introducing-enhanced-slowdown-and-perfect-looping/)
- Fretboard trainers: [Fretonomy](https://apps.apple.com/us/app/fretonomy-learn-fretboard/id1279576225) · [Fret Pro](https://apps.apple.com/us/app/fret-pro-guitar-notes-trainer/id1519679458)
- Ear trainers: [Functional Ear Trainer](https://apps.apple.com/app/id1088761926) · [Toned Ear](https://apps.apple.com/kg/app/toned-ear/id1353082892) · [EarMaster](https://earmaster.com/products/ear-training-sight-singing/earmaster-software.html) · [ToneGym (MusicRadar)](https://musicradar.com/news/tonegym-is-an-online-ear-training-platform-that-could-help-you-to-master-music-theory-and-write-better-songs) · [TrueFire ear training](https://learn.truefire.com/ear-training)
- Practice tools: [iReal Pro](https://apps.apple.com/app/id298206806) · [Strum Machine](https://strummachine.com) · [Gap Click](https://apps.apple.com/app/id1443682940) · [Soundbrenner](https://apps.apple.com/us/app/the-metronome-by-soundbrenner/id1048954353)
- Others: [Duolingo Music launch](https://investors.duolingo.com/news-releases/news-release-details/duolingo-launches-music-and-math-its-flagship-app) · [Duolingo guitar plans (Fast Company)](https://www.fastcompany.com/91382293/duolingo-wants-to-make-music-lessons-more-addictive) · [SoundGate Guitar](https://producthunt.com/products/soundgate-guitar-app) · [Soundcheck](https://apps.apple.com/app/id6780280432)
- Market: [Mordor Intelligence](https://mordorintelligence.com/industry-reports/online-music-education-market) · [Intel Market Research](https://www.intelmarketresearch.com/guitar-learning-solutions-market-56826) · [Wise Guy Reports](https://www.wiseguyreports.com/reports/guitar-learning-platform-market)

**Pedagogy and learning science**
- Fretboard methods: [TrueFire](https://learn.truefire.com/how-to-memorize-the-guitar-fretboard) · [Soundfly](https://flypaper.soundfly.com/play/how-to-learn-the-note-names-in-every-fret-on-the-guitar/) · [LectureOwl](https://lectureowl.squarespace.com/lessons/2021/3/9/the-guitar-fretboard-notes)
- [Carter & Grahn 2016, interleaving](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC4989027/) · [Wiseheart et al. 2017, spacing in piano learning](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5553926/) · [Katz et al. 2021, spacing in song retention](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC8665960/)

**Web platform and audio**
- Mic processing: [Chrome: disabling hardware noise suppression](https://developer.chrome.com/blog/disabling-hardware-noise-suppression/) · [addpipe: getUserMedia audio constraints](https://blog.addpipe.com/audio-constraints-getusermedia/) · [WebKit bug 179411](https://bugs.webkit.org/show_bug.cgi?id=179411)
- [Screen Wake Lock in all browsers (web.dev)](https://web.dev/blog/screen-wake-lock-supported-in-all-browsers) · [caniuse](https://caniuse.com/wake-lock)
- Page-turner pedals (keyboard modes): [PageFlip Butterfly](https://www.sweetwater.com/store/detail/Butterfly) · [iRig BlueTurn](https://www.guitarcenter.com/IK-Multimedia/BlueTurn-Wireless-PageTurner-Footswitch.gc) · [AirTurn BT-105 manual](https://www.mcgill.ca/library/files/library/bt_105_manual.pdf)
- [Basic Pitch TS (Apache-2.0)](https://github.com/spotify/basic-pitch-ts) · [Spotify: Meet Basic Pitch](https://engineering.atspotify.com/meet-basic-pitch/) · [essentia.js README (AGPL-3.0)](https://unpkg.com/essentia.js@0.1.1/README.md)
