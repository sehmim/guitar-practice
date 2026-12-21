import { useEffect, useRef } from 'react';
import { NavLink } from 'react-router-dom';

/** The pills under a section title that switch between its parts. The current one scrolls into view. */
export default function SubNav({ base, items, current }) {
  const nav = useRef(null);
  useEffect(() => {
    const el = nav.current?.querySelector('[aria-current="page"]');
    if (el && nav.current.scrollWidth > nav.current.clientWidth) {
      nav.current.scrollTo({ left: el.offsetLeft - 16, behavior: 'smooth' });
    }
  }, [current]);
  return (
    <nav ref={nav} aria-label="Parts" className="-mx-4 mt-4 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
      {items.map(({ id, label, icon: Icon }) => {
        const on = current === id;
        return (
          <NavLink key={id} to={`${base}/${id}`}
            className={`inline-flex min-h-[44px] flex-none items-center gap-1.5 whitespace-nowrap rounded-pill border px-4 text-pill transition ${on ? 'border-accent bg-accent text-on-accent' : 'border-transparent bg-pf text-pastel-ink dark:border-line dark:bg-tile dark:text-pm'}`}>
            {Icon && <Icon size={16} strokeWidth={2.2} />}
            {label}
          </NavLink>
        );
      })}
    </nav>
  );
}
