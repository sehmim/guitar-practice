import { Link } from 'react-router-dom';
import { Guitar, Music, Hash, BookOpen, Mic, Timer, Shuffle, ChevronRight } from 'lucide-react';

const FEATURES = [
  {
    to: '/practice',
    icon: Guitar,
    title: 'Chord Practice',
    color: '#FFB900',
    tagline: 'Play by numbers, hear what you know',
    bullets: [
      'Random chord sequences by degree (1–7)',
      'Mic pitch detection — instant feedback',
      'Metronome with configurable BPM & time sig',
      'Display modes: full names → numbers → hidden',
    ],
  },
  {
    to: '/progressions',
    icon: Music,
    title: 'Progressions',
    color: '#64BFFF',
    tagline: 'Classic chord progressions to practice',
    bullets: [
      'Pre-built progressions (I–V–vi–IV, ii–V–I, blues…)',
      'Transpose to any key instantly',
      'Load into Practice for timed drills',
    ],
  },
  {
    to: '/scales',
    icon: Hash,
    title: 'Scale Degrees',
    color: '#C084FC',
    tagline: 'Know what "4" or "6" means without thinking',
    bullets: [
      'Reference table: all 7 degrees, Roman numerals, chord quality',
      'Timed flashcard drill — 5 seconds per card',
      'Multiple choice: pick from all 7 chords in the scale',
      'Major and Natural Minor supported',
    ],
  },
  {
    to: '/logbook',
    icon: BookOpen,
    title: 'Logbook',
    color: '#4CAF50',
    tagline: 'See how far you\'ve come',
    bullets: [
      'Every session auto-logged with score + BPM',
      'Accuracy over time at a glance',
      'Delete old entries to keep it clean',
    ],
  },
];

const STATS = [
  { icon: Mic, label: 'Mic detection', sub: 'No clicking required' },
  { icon: Timer, label: '5s drill timer', sub: 'Build instant recall' },
  { icon: Shuffle, label: 'Random sequences', sub: 'No muscle memory shortcuts' },
];

export default function HomeView() {
  return (
    <div className="min-h-[calc(100vh-57px)]">
      {/* Hero */}
      <section className="text-center px-6 py-16 max-w-2xl mx-auto">
        <div className="inline-flex items-center gap-2 bg-[#FFB900]/10 border border-[#FFB900]/30 text-[#FFB900] text-xs font-semibold px-3 py-1 rounded-full mb-6">
          <Guitar size={12}/> Guitar practice tool
        </div>
        <h1 className="text-4xl sm:text-5xl font-black text-white leading-tight mb-4">
          Stop memorizing.<br/>
          <span className="text-[#FFB900]">Start hearing.</span>
        </h1>
        <p className="text-[#A3A3A3] text-lg mb-8 leading-relaxed">
          FretBoard drills chord degrees by number so you internalize the sound of every scale step — not just the shapes.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link to="/practice"
            className="flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#FFB900] text-gray-950 font-semibold text-base hover:bg-[#FFC933] transition-colors">
            Start Practicing <ChevronRight size={16}/>
          </Link>
          <Link to="/scales"
            className="flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#3C3C3C] text-white font-semibold text-base hover:bg-[#505050] transition-colors">
            Drill Scale Degrees
          </Link>
        </div>
      </section>

      {/* Quick stats */}
      <section className="border-y border-[#333333] bg-[#252525]">
        <div className="max-w-2xl mx-auto px-6 py-6 grid grid-cols-3 gap-4">
          {STATS.map(({ icon: Icon, label, sub }) => (
            <div key={label} className="text-center">
              <Icon size={20} className="mx-auto mb-1 text-[#FFB900]"/>
              <div className="text-white text-sm font-semibold">{label}</div>
              <div className="text-[#777777] text-xs">{sub}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Feature cards */}
      <section className="max-w-2xl mx-auto px-4 py-10 space-y-4">
        <h2 className="text-xs font-semibold text-[#777777] uppercase tracking-widest px-1 mb-6">Features</h2>
        {FEATURES.map(({ to, icon: Icon, title, color, tagline, bullets }) => (
          <Link key={to} to={to}
            className="block bg-[#2A2A2A] rounded-xl p-5 border border-[#333333] hover:border-[#555555] hover:bg-[#2F2F2F] transition-all group">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                  style={{ backgroundColor: color + '20', border: `1px solid ${color}40` }}>
                  <Icon size={18} style={{ color }}/>
                </div>
                <div>
                  <div className="font-bold text-white text-base">{title}</div>
                  <div className="text-[#777777] text-xs">{tagline}</div>
                </div>
              </div>
              <ChevronRight size={16} className="text-[#555555] group-hover:text-[#A3A3A3] transition-colors shrink-0 mt-1"/>
            </div>
            <ul className="space-y-1 pl-12">
              {bullets.map(b => (
                <li key={b} className="text-[#A3A3A3] text-sm flex items-start gap-2">
                  <span className="mt-1.5 w-1 h-1 rounded-full shrink-0" style={{ backgroundColor: color }}/>
                  {b}
                </li>
              ))}
            </ul>
          </Link>
        ))}
      </section>

      {/* Footer nudge */}
      <section className="text-center px-6 pb-16 text-[#555555] text-sm">
        All client-side. No account. No tracking.
      </section>
    </div>
  );
}
