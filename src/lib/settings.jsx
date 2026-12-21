import { createContext, useContext, useEffect, useReducer } from 'react';
import storage from './storage';

export const DEFAULT_SETTINGS = {
  theme: 'auto',        // auto | day | night
  accidentals: 'sharp', // sharp | flat | both (used where there is no key)
  leftHanded: false,
  tuning: 'standard',
  showHelp: true,
  latencyMs: 0,         // timing check: your device's sound delay
};

const Ctx = createContext({ settings: DEFAULT_SETTINGS, set: () => {} });

function reducer(state, action) {
  switch (action.type) {
    case 'load': return { ...state, ...action.value };
    case 'set': return { ...state, [action.key]: action.value };
    default: return state;
  }
}

export function SettingsProvider({ children }) {
  const [settings, dispatch] = useReducer(reducer, DEFAULT_SETTINGS);

  useEffect(() => {
    storage.get('fb:settings').then(v => v && dispatch({ type: 'load', value: v })).catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(() => storage.set('fb:settings', settings).catch(() => {}), 300);
    return () => clearTimeout(t);
  }, [settings]);

  // Day / night theme on <html>.
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      const night = settings.theme === 'night' || (settings.theme === 'auto' && mq.matches);
      document.documentElement.classList.toggle('night', night);
      document.documentElement.classList.toggle('day', !night);
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', night ? '#0B0C12' : '#F4F5FB');
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, [settings.theme]);

  const set = (key, value) => dispatch({ type: 'set', key, value });
  return <Ctx.Provider value={{ settings, set }}>{children}</Ctx.Provider>;
}

export const useSettings = () => useContext(Ctx);
