import { NavLink } from 'react-router-dom';
import { Guitar, BookOpen, Music, Hash, Layers } from 'lucide-react';

const NAV = [
  ['/practice', 'Practice', Guitar, '#FFB900'],
  ['/progressions', 'Progressions', Music, '#64BFFF'],
  ['/scales', 'Scales', Hash, '#C084FC'],
  ['/voicings', 'Voicings', Layers, '#FF6B6B'],
  ['/logbook', 'Logbook', BookOpen, '#4CAF50'],
];

export default function Header() {
  return (
    <header className="border-b border-[#333333] bg-[#282828]">
      {/* Top bar — logo */}
      <div className="flex items-center px-5 py-3 border-b border-[#333333]">
        <NavLink to="/" className="flex items-center gap-2.5 hover:opacity-80 transition-opacity">
          <Guitar size={24} className="text-[#FFB900]"/>
          <span className="font-black text-xl tracking-wide text-white">FretBoard</span>
        </NavLink>
      </div>

      {/* Nav row */}
      <nav className="flex">
        {NAV.map(([to, label, Icon, color]) => (
          <NavLink key={to} to={to}
            className={({ isActive }) =>
              `flex-1 flex flex-col items-center gap-1 py-3 text-xs font-semibold transition-colors border-b-2 ${
                isActive
                  ? 'border-current text-white'
                  : 'border-transparent text-[#666666] hover:text-[#A3A3A3] hover:bg-[#2F2F2F]'
              }`
            }
            style={({ isActive }) => isActive ? { color, borderColor: color } : {}}>
            <Icon size={18}/>
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </header>
  );
}
