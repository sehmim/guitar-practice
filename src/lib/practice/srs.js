// Spaced repetition (SM-2, lightly simplified) over small practice items:
// notes on the neck, scale numbers by ear, intervals, chord colours, chord numbers, shapes.

const DAY = 86400000;

export function newItem() {
  return { ease: 2.5, interval: 0, due: 0, reps: 0, lapses: 0, seen: 0, right: 0, ms: null, last: 0 };
}

/** Grade from correctness and answer time: 5 fast, 4 ok, 3 slow, 1 wrong. */
export function gradeFor(correct, ms, { fast = 2500, slow = 6000 } = {}) {
  if (!correct) return 1;
  if (ms == null) return 4;
  if (ms <= fast) return 5;
  if (ms <= slow) return 4;
  return 3;
}

export function review(item, grade, now = Date.now(), ms = null) {
  const it = { ...newItem(), ...item };
  it.seen++;
  it.last = now;
  if (ms != null) it.ms = it.ms == null ? ms : Math.round(it.ms * 0.7 + ms * 0.3);
  if (grade < 3) {
    it.reps = 0;
    it.lapses++;
    it.interval = 0;
    it.due = now + 10 * 60 * 1000; // see it again in this session
  } else {
    it.right++;
    it.reps++;
    it.interval = it.reps === 1 ? 1 : it.reps === 2 ? 3 : Math.round(it.interval * it.ease);
    it.due = now + it.interval * DAY;
  }
  it.ease = Math.max(1.3, it.ease + (0.1 - (5 - grade) * (0.08 + (5 - grade) * 0.02)));
  return it;
}

export const accuracy = it => (it && it.seen ? it.right / it.seen : null);

/**
 * Pick n ids from a pool: due items first (oldest due first), then new ones,
 * then the weakest by accuracy. Never repeats the previous pick back to back.
 */
export function pickItems(pool, items, n = 1, { now = Date.now(), avoid = null } = {}) {
  const scored = pool.map(id => {
    const it = items[id];
    let rank;
    if (!it || !it.seen) rank = 1 + Math.random() * 0.5;           // new
    else if (it.due <= now) rank = 0.99 - Math.min(0.98, (now - it.due) / (30 * DAY)); // due: most overdue first
    else rank = 2 + (accuracy(it) ?? 1) + Math.random() * 0.3;     // not due: weakest first
    return { id, rank };
  });
  scored.sort((a, b) => a.rank - b.rank);
  const out = [];
  for (const s of scored) {
    if (out.length >= n) break;
    if (s.id === avoid && scored.length > 1) continue;
    out.push(s.id);
  }
  return out;
}

export function dueCount(pool, items, now = Date.now()) {
  return pool.filter(id => items[id] && items[id].seen && items[id].due <= now).length;
}
