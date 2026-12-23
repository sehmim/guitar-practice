// App data kept in memory, saved through storage, shared with React via useStore().
// Keys: fb:items (SRS items), fb:days (minutes per day + routine blocks done),
// fb:changes (one-minute-changes bests), fb:bests (speed records), session_<ts> (logbook entries).

import { useEffect, useState } from 'react';
import storage from '../storage';
import { review, gradeFor } from './srs';

const state = { items: {}, days: {}, changes: {}, bests: {}, log: [], loaded: false };
const listeners = new Set();
let saveTimer = null;
const dirty = new Set();

function emit() { listeners.forEach(fn => fn()); }

function flushSave() {
  clearTimeout(saveTimer);
  const keys = [...dirty];
  dirty.clear();
  // Start every write at once, so they all begin before a closing page goes away.
  return Promise.all(keys.map(k => storage.set(`fb:${k}`, state[k]).catch(() => { /* storage full or blocked */ })));
}

function scheduleSave(key) {
  dirty.add(key);
  clearTimeout(saveTimer);
  saveTimer = setTimeout(flushSave, 400);
}

// Save right away when the page is hidden or closed, so nothing waits on the timer.
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', flushSave);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushSave(); });
}

export async function loadStore() {
  if (state.loaded) return state;
  const [items, days, changes, bests] = await Promise.all(['items', 'days', 'changes', 'bests'].map(k => storage.get(`fb:${k}`).catch(() => null)));
  state.items = items || {};
  state.days = days || {};
  state.changes = changes || {};
  state.bests = bests || {};
  try {
    const keys = await storage.list('session_');
    const entries = (await Promise.all(keys.map(k => storage.get(k)))).filter(Boolean);
    state.log = entries.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  } catch { state.log = []; }
  state.loaded = true;
  emit();
  return state;
}

export function useStore() {
  const [, force] = useState(0);
  useEffect(() => {
    const fn = () => force(n => n + 1);
    listeners.add(fn);
    loadStore();
    return () => listeners.delete(fn);
  }, []);
  return state;
}

const pad = n => String(n).padStart(2, '0');
/** Local calendar date, YYYY-MM-DD. */
export const today = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Record one answer for an item. */
export function recordAnswer(id, correct, ms = null, gradeOpts) {
  const grade = gradeFor(correct, ms, gradeOpts);
  state.items = { ...state.items, [id]: review(state.items[id], grade, Date.now(), ms) };
  scheduleSave('items');
  emit();
}

export function addMinutes(minutes) {
  const d = today();
  const day = state.days[d] || { minutes: 0, done: [] };
  state.days = { ...state.days, [d]: { ...day, minutes: Math.round((day.minutes + minutes) * 10) / 10 } };
  scheduleSave('days');
  emit();
}

export function markBlockDone(blockId, done = true) {
  const d = today();
  const day = state.days[d] || { minutes: 0, done: [] };
  const set = new Set(day.done);
  if (done) set.add(blockId); else set.delete(blockId);
  state.days = { ...state.days, [d]: { ...day, done: [...set] } };
  scheduleSave('days');
  emit();
}

export function saveChanges(pair, count) {
  const prev = state.changes[pair] || { best: 0, history: [] };
  state.changes = {
    ...state.changes,
    [pair]: { best: Math.max(prev.best, count), history: [...prev.history, { date: new Date().toISOString(), count }].slice(-50) },
  };
  scheduleSave('changes');
  emit();
}

/** Keep a personal best (e.g. fastest clean speed). Returns true when it is a new record. */
export function saveBest(key, value, name) {
  const prev = state.bests[key];
  if (prev && prev.value >= value) return false;
  state.bests = { ...state.bests, [key]: { value, name, date: new Date().toISOString() } };
  scheduleSave('bests');
  emit();
  return true;
}

/** Save a finished drill to the logbook. */
export async function logSession(entry) {
  const full = { id: `session_${Date.now()}`, date: new Date().toISOString(), ...entry };
  if (full.total) full.accuracy = Math.round((full.correct / full.total) * 100);
  state.log = [full, ...state.log];
  emit();
  if (full.minutes) addMinutes(full.minutes);
  try { await storage.set(full.id, full); } catch { /* ignore */ }
  return full;
}

export async function deleteSession(id) {
  state.log = state.log.filter(e => e.id !== id);
  emit();
  await storage.delete(id);
}

export async function reloadStore() {
  state.loaded = false;
  await loadStore();
}

/** Days in a row with practice, ending today or yesterday. */
export function streak(days, log) {
  const active = new Set(Object.entries(days).filter(([, v]) => v.minutes > 0 || v.done?.length).map(([k]) => k));
  log.forEach(e => e.date && active.add(today(new Date(e.date))));
  let n = 0;
  const d = new Date();
  if (!active.has(today(d))) d.setDate(d.getDate() - 1);
  while (active.has(today(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
