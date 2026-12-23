import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, NavLink, Link, useLocation } from 'react-router-dom';
import { Sun, Guitar, Grid3x3, Ear, Drum, Cable, Dumbbell, Star, Moon, Settings } from 'lucide-react';
import { SettingsProvider, useSettings } from './lib/settings';

const TodayView = lazy(() => import('./views/TodayView'));
const ChordsView = lazy(() => import('./views/chords/ChordsView'));
const NeckView = lazy(() => import('./views/neck/NeckView'));
const EarsView = lazy(() => import('./views/ears/EarsView'));
const BeatView = lazy(() => import('./views/beat/BeatView'));
const GearView = lazy(() => import('./views/gear/GearView'));
const SkillsView = lazy(() => import('./views/skills/SkillsView'));
const ProgressView = lazy(() => import('./views/ProgressView'));
const SettingsView = lazy(() => import('./views/SettingsView'));

export const TABS = [
  { to: '/', label: 'Today', icon: Sun, tone: 'grey', end: true },
  { to: '/chords', label: 'Chords', icon: Guitar, tone: 'lilac' },
  { to: '/neck', label: 'Neck', icon: Grid3x3, tone: 'sky' },
  { to: '/ears', label: 'Ears', icon: Ear, tone: 'pink' },
  { to: '/skills', label: 'Skills', icon: Dumbbell, tone: 'coral' },
  { to: '/beat', label: 'Beat', icon: Drum, tone: 'orange' },
  { to: '/gear', label: 'Gear', icon: Cable, tone: 'yellow' },
];

function TopBar() {
  const { settings, set } = useSettings();
  const night = settings.theme === 'night' || (settings.theme === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  return (
    <header className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-4 pt-4 sm:px-6">
      <Link to="/" className="flex items-center gap-2.5" aria-label="FretBoard home">
        <span className="flex h-10 w-10 items-center justify-center rounded-pill bg-[linear-gradient(180deg,#FFFFFF_0%,#E4E6EE_100%)] text-pastel-ink shadow-shade">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden>
            <rect x="3" y="5" width="18" height="14" rx="3" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M3 10h18M3 14h18M9 5v14M15 5v14" stroke="currentColor" strokeWidth="1.4" />
            <circle cx="12" cy="12" r="2.2" fill="currentColor" />
          </svg>
        </span>
        <span className="text-[19px] font-extrabold tracking-[-0.4px] text-ink">FretBoard</span>
      </Link>
      <div className="flex items-center gap-2">
        <NavLink to="/progress" aria-label="Your progress" title="Your progress"
          className={({ isActive }) => `inline-flex h-11 w-11 items-center justify-center rounded-pill border ${isActive ? 'border-accent bg-accent text-on-accent' : 'border-line bg-tile text-ink'}`}>
          <Star size={19} />
        </NavLink>
        <button aria-label={night ? 'Day look' : 'Night look'} title={night ? 'Day look' : 'Night look'}
          onClick={() => set('theme', night ? 'day' : 'night')}
          className="inline-flex h-11 w-11 items-center justify-center rounded-pill border border-line bg-tile text-ink">
          {night ? <Sun size={19} /> : <Moon size={19} />}
        </button>
        <NavLink to="/settings" aria-label="Settings" title="Settings"
          className={({ isActive }) => `inline-flex h-11 w-11 items-center justify-center rounded-pill border ${isActive ? 'border-accent bg-accent text-on-accent' : 'border-line bg-tile text-ink'}`}>
          <Settings size={19} />
        </NavLink>
      </div>
    </header>
  );
}

function TabBar() {
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-3 pb-[max(12px,env(safe-area-inset-bottom))]">
      <div className="flex w-full max-w-xl gap-1 rounded-pill border border-edge bg-glass-strong p-[5px] shadow-float backdrop-blur-glass-strong">
        {TABS.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end}
            className={({ isActive }) => `flex min-h-[56px] flex-1 flex-col items-center justify-center gap-[3px] rounded-pill text-tab transition ${isActive ? 'bg-tint text-ink' : 'text-sub hover:text-ink'}`}>
            <Icon size={22} strokeWidth={2} />
            {label}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}

function Loading() {
  return <div className="mx-auto max-w-3xl px-6 py-16 text-center text-copy text-sub">Getting ready…</div>;
}

function Shell() {
  const loc = useLocation();
  return (
    <div className="min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-pill focus:bg-surface focus:px-4 focus:py-2">Skip to content</a>
      <TopBar />
      <main id="main" key={loc.pathname.split('/')[1]}>
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={<TodayView />} />
            <Route path="/chords/:tab?" element={<ChordsView />} />
            <Route path="/neck/:tab?" element={<NeckView />} />
            <Route path="/ears/:tab?" element={<EarsView />} />
            <Route path="/beat/:tab?" element={<BeatView />} />
            <Route path="/gear/:tab?" element={<GearView />} />
            <Route path="/skills/:tab?" element={<SkillsView />} />
            <Route path="/progress" element={<ProgressView />} />
            <Route path="/settings" element={<SettingsView />} />
            {/* Old addresses */}
            <Route path="/practice" element={<Navigate to="/chords/play" replace />} />
            <Route path="/progressions" element={<Navigate to="/chords/songs" replace />} />
            <Route path="/scales" element={<Navigate to="/chords/quiz" replace />} />
            <Route path="/voicings" element={<Navigate to="/chords/shapes" replace />} />
            <Route path="/logbook" element={<Navigate to="/progress" replace />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>
      <TabBar />
    </div>
  );
}

export default function App() {
  return (
    <SettingsProvider>
      <Shell />
    </SettingsProvider>
  );
}
