# Design system — pastel

FretBoard uses the pastel design system: calm surfaces, frosted cards, one pastel per section, fully round controls. Tokens live in `src/index.css` (CSS variables) and `tailwind.config.js` (names). Components live in `src/components/ui/index.jsx`.

## Themes

- **Day** is the default. **Night** is opt-in (Settings, or the moon button), or follows the device when set to “Like my device”.
- Night is a class on `<html>` (`.night`). Tailwind’s `dark:` variant targets it.

## Colour roles

| Token | Use |
|---|---|
| `bg`, `page`, `surface` | Page background, raised page, solid surface |
| `glass`, `edge`, `shadow-shade` | Frosted cards (`Card`) |
| `tile`, `fill`, `soft` | Control backgrounds, tracks, inset areas |
| `ink` (`--text`), `body`, `sub` | Headline text, body text, secondary text |
| `accent`, `on-accent` | The selected state. Ink by day, near-white by night |
| `mk` | The yellow marker under one word of a title (`<Mk>`) |
| `mint` | Done, in tune, progress |
| `red` | Wrong, or destructive (delete) |
| `chart`, `heat-0…2` | Charts. One validated mint per theme; a low→high ramp for maps |

## One pastel per section

Set with `t-<colour>` on the page (`<Page tone="…">`). It provides `--pf` (fill) and `--pm` (mark).

| Section | Pastel |
|---|---|
| Today | grey |
| Chords | lilac |
| Neck | sky |
| Ears | pink |
| Skills | coral |
| Beat | orange |
| Gear | yellow |
| Progress | mint |
| Settings | grey |

Pedal families in Gear use their own pastels so a pedal looks the same everywhere: helpers grey, squeeze mint, filters orange, dirt coral, wobble lilac, space sky.

## Shape and type

- Cards: radius 20 (`rounded-card`). Panels: 22 (`rounded-panel`). Controls: fully round (`rounded-pill`).
- Primary button 56 px high; secondary 48; round buttons 44. Nothing tappable is under 44 px.
- Figtree for text. Caveat (`font-hand`) only for small hand-drawn accents.
- Sentence case. No emoji in the interface.
- Focus: 2 px accent outline, 2 px offset.

## Words

Write for a 2nd grader:

- Short sentences. One idea each.
- Everyday words: “too low”, “turn it up”, “the echo”. Name the real term once, then explain it (“Tremolo makes the sound go loud-soft-loud-soft”).
- Tell people what to do next: “Tap Start. Pluck one string.”
- Every page has a “How it works” box (`<Steps>`). Settings can start them folded.

## Charts

- Single series: no legend; the title says what is shown. Bars are 24 px max with a 4 px rounded top.
- Text never takes the series colour.
- Every chart has a list view (“Show as a list”) or labelled values.
- Chart colours were checked with the dataviz palette validator on both surfaces (`#1F9E6C` day, `#25B07A` night).
