import { NavLink } from 'react-router-dom';
import { Guitar, BookOpen, Music, Hash, Home } from 'lucide-react';

const NAV = [
  ['/practice', 'Practice', Guitar],
  ['/progressions', 'Progressions', Music],
  ['/scales', 'Scales', Hash],
  ['/logbook', 'Logbook', BookOpen],
];

export default function Header() {
  return (
    <header className="flex items-center justify-between px-4 py-3 border-b border-[#555555] bg-[#3C3C3C]">
      <NavLink to="/" className="flex items-center gap-2 hover:opacity-80 transition-opacity">
        <Guitar size={22} className="text-[#FFB900]"/>
        <span className="font-bold text-lg tracking-wide text-white">FretBoard</span>
      </NavLink>
      <nav className="flex gap-1">
        {NAV.map(([to, label, Icon]) => (
          <NavLink key={to} to={to}
            className={({ isActive }) =>
              `flex items-center gap-1.5 px-2.5 py-1.5 rounded text-sm font-medium transition-colors
              ${isActive ? 'bg-[#FFB900] text-gray-950' : 'text-[#A3A3A3] hover:text-white hover:bg-[#505050]'}`
            }>
            <Icon size={14}/><span className="hidden sm:inline">{label}</span>
          </NavLink>
        ))}
      </nav>
    </header>
  );
}
