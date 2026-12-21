// Persistence goes through window.storage when the host provides it (CLAUDE.md),
// and falls back to localStorage in a plain browser. Values are JSON.

const local = {
  async set(key, value) { localStorage.setItem(key, JSON.stringify(value)); },
  async get(key) {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : null;
  },
  async list(prefix = '') { return Object.keys(localStorage).filter(k => k.startsWith(prefix)); },
  async delete(key) { localStorage.removeItem(key); },
};

function backend() {
  const ws = typeof window !== 'undefined' ? window.storage : null;
  return ws && typeof ws.get === 'function' && typeof ws.set === 'function' ? ws : local;
}

const storage = {
  async set(key, value) {
    const b = backend();
    return b === local ? b.set(key, value) : b.set(key, JSON.stringify(value));
  },
  async get(key) {
    const v = await backend().get(key);
    if (v && typeof v === 'object' && 'value' in v && Object.keys(v).length <= 3 && typeof v.value === 'string') {
      try { return JSON.parse(v.value); } catch { return v.value; }
    }
    return v ?? null;
  },
  async list(prefix = '') {
    const r = await backend().list(prefix);
    const keys = Array.isArray(r) ? r : r?.keys || [];
    return keys.map(k => (typeof k === 'string' ? k : k.key)).filter(k => k && k.startsWith(prefix));
  },
  async delete(key) { return backend().delete(key); },
};

export default storage;

// Every key this app owns. Used by export / import.
export const APP_PREFIXES = ['fb:', 'session_'];

export async function exportAll() {
  const out = {};
  for (const p of APP_PREFIXES) {
    for (const k of await storage.list(p)) out[k] = await storage.get(k);
  }
  return { app: 'fretboard', version: 2, exportedAt: new Date().toISOString(), data: out };
}

export async function importAll(json) {
  if (!json || json.app !== 'fretboard' || typeof json.data !== 'object') throw new Error('This is not a FretBoard backup file.');
  let n = 0;
  for (const [k, v] of Object.entries(json.data)) {
    if (!APP_PREFIXES.some(p => k.startsWith(p))) continue;
    await storage.set(k, v);
    n++;
  }
  return n;
}

/** Remove every key this app owns. */
export async function eraseAll() {
  let n = 0;
  for (const p of APP_PREFIXES) {
    for (const k of await storage.list(p)) { await storage.delete(k); n++; }
  }
  return n;
}
