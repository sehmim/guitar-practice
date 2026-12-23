// Pastel design system components. Day theme first; night via the `.night` class on <html>.
// Controls are fully round, cards are frosted glass, one pastel per section.

import { useState, useId, useEffect, useRef } from 'react';
import { ChevronDown, Mic, MicOff, Info } from 'lucide-react';

const cx = (...c) => c.filter(Boolean).join(' ');
export { cx };

/** A page in one section's pastel. tone: mint | coral | lilac | yellow | sky | pink | orange | grey */
export function Page({ tone = 'grey', children, className }) {
  return <div className={cx(`t-${tone}`, 'mx-auto w-full max-w-3xl px-4 pb-36 pt-5 sm:px-6', className)}>{children}</div>;
}

/** Big title with one marked word: <Title>Find the <Mk>notes</Mk></Title> */
export function Title({ children, as: As = 'h1', size = 'title', className }) {
  const s = size === 'hello' ? 'text-hello' : size === 'h2' ? 'text-h2' : size === 'plan' ? 'text-plan-title' : 'text-title';
  return <As className={cx(s, 'text-ink', className)}>{children}</As>;
}

export const Mk = ({ children }) => <span className="mk">{children}</span>;
export const Mkt = ({ children }) => <span className="mkt">{children}</span>;

export function Lead({ children, className }) {
  return <p className={cx('mt-1.5 text-lead text-sub', className)}>{children}</p>;
}

export function Section({ title, children, className, right }) {
  return (
    <section className={cx('mt-6', className)}>
      {(title || right) && (
        <div className="mb-3 flex items-end justify-between gap-3 px-1">
          {title && <h2 className="text-h2 text-ink">{title}</h2>}
          {right}
        </div>
      )}
      {children}
    </section>
  );
}

/** Frosted glass card. */
export function Card({ children, className, as: As = 'div', ...rest }) {
  return (
    <As className={cx('rounded-card border border-edge bg-glass p-4 shadow-shade backdrop-blur-glass', className)} {...rest}>
      {children}
    </As>
  );
}

/** Pastel panel by day; dark glass with pastel accents at night. */
export function Panel({ children, className, as: As = 'div', ...rest }) {
  return (
    <As className={cx('rounded-panel bg-pf p-4 text-pastel-ink dark:border dark:border-edge dark:bg-glass dark:text-ink dark:shadow-shade dark:backdrop-blur-glass', className)} {...rest}>
      {children}
    </As>
  );
}

export function Button({ children, className, size = 'lg', ...rest }) {
  return (
    <button
      className={cx(
        'inline-flex select-none items-center justify-center gap-2 rounded-pill bg-[linear-gradient(180deg,var(--primary-top)_0%,var(--primary-bottom)_100%)] px-6 text-on-accent transition active:scale-[0.98] disabled:opacity-40',
        size === 'lg' ? 'min-h-[56px] text-btn' : 'min-h-[48px] text-btn-sm',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

export function SecButton({ children, className, active, ...rest }) {
  return (
    <button
      className={cx(
        'inline-flex min-h-[48px] select-none items-center justify-center gap-2 rounded-pill border px-[18px] text-btn-sm transition active:scale-[0.98] disabled:opacity-40',
        active ? 'border-accent bg-accent text-on-accent' : 'border-line bg-tile text-ink hover:bg-tile-strong',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

export function RoundButton({ children, className, label, active, ...rest }) {
  return (
    <button
      aria-label={label}
      title={label}
      className={cx(
        'inline-flex h-11 w-11 flex-none items-center justify-center rounded-pill border transition active:scale-95',
        active ? 'border-accent bg-accent text-on-accent' : 'border-line bg-tile text-ink hover:bg-tile-strong',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

/** A choice chip. `on` = selected (ink). `pastel` = filled with the section pastel. */
export function Pill({ children, on, pastel, className, ...rest }) {
  return (
    <button
      aria-pressed={on}
      className={cx(
        'inline-flex min-h-[40px] flex-none items-center gap-1.5 whitespace-nowrap rounded-pill border px-3.5 text-pill transition',
        on ? 'border-accent bg-accent text-on-accent'
          : pastel ? 'border-transparent bg-pf text-pastel-ink dark:border-line dark:bg-tile dark:text-pm'
          : 'border-line bg-tile text-ink hover:bg-tile-strong',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

/** A row of pills that scrolls sideways on small screens. */
export function PillRow({ children, className, label }) {
  const ref = useRef(null);
  const last = useRef(null);
  // When the chosen pill changes and it is hidden off the side, scroll it into the middle.
  useEffect(() => {
    const el = ref.current;
    const on = el?.querySelector('[aria-pressed="true"]');
    const i = on ? [...el.children].indexOf(on) : -1;
    if (i === last.current) return;
    last.current = i;
    if (!on || el.scrollWidth <= el.clientWidth) return;
    const r = on.getBoundingClientRect(), b = el.getBoundingClientRect();
    if (r.left < b.left || r.right > b.right) el.scrollLeft += r.left - b.left - (b.width - r.width) / 2;
  });
  return (
    <div ref={ref} role="group" aria-label={label} className={cx('-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0', className)}>
      {children}
    </div>
  );
}

/** Pick one of a few options. options: [{ value, label }] */
export function Choice({ value, onChange, options, label, className }) {
  return (
    <div className={className}>
      {label && <Label>{label}</Label>}
      <PillRow label={label}>
        {options.map(o => (
          <Pill key={String(o.value)} on={o.value === value} onClick={() => onChange(o.value)}>{o.label}</Pill>
        ))}
      </PillRow>
    </div>
  );
}

export function Segmented({ value, onChange, options, className }) {
  return (
    <div className={cx('inline-flex rounded-pill bg-fill p-1', className)} role="tablist">
      {options.map(o => (
        <button
          key={String(o.value)}
          role="tab"
          aria-selected={o.value === value}
          onClick={() => onChange(o.value)}
          className={cx(
            'min-h-[36px] rounded-pill px-3.5 text-pill transition',
            o.value === value ? 'bg-surface text-ink shadow-shade dark:bg-accent dark:text-on-accent' : 'text-sub',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Label({ children, htmlFor }) {
  return <label htmlFor={htmlFor} className="mb-1.5 block px-1 text-meta font-semibold text-sub">{children}</label>;
}

export function Select({ label, value, onChange, children, className }) {
  const id = useId();
  return (
    <div className={className}>
      {label && <Label htmlFor={id}>{label}</Label>}
      <div className="relative">
        <select
          id={id}
          value={value}
          onChange={e => onChange(e.target.value)}
          className="min-h-[48px] w-full appearance-none rounded-pill border-0 bg-fill py-0 pl-4 pr-10 text-[16px] font-semibold text-ink"
        >
          {children}
        </select>
        <ChevronDown size={18} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sub" />
      </div>
    </div>
  );
}

export function Slider({ label, value, onChange, min = 0, max = 10, step = 1, suffix = '', hint, className }) {
  const id = useId();
  return (
    <div className={className}>
      <div className="mb-1 flex items-baseline justify-between px-1">
        <label htmlFor={id} className="text-meta font-semibold text-sub">{label}</label>
        <span className="text-row-title tabular-nums text-ink">{value}{suffix}</span>
      </div>
      <input id={id} type="range" min={min} max={max} step={step} value={value}
        onChange={e => onChange(Number(e.target.value))} className="h-8 w-full cursor-pointer" />
      {hint && <p className="px-1 text-meta text-sub">{hint}</p>}
    </div>
  );
}

export function Stepper({ label, value, onChange, min = 1, max = 99, step = 1, suffix = '' }) {
  return (
    <div>
      {label && <Label>{label}</Label>}
      <div className="flex items-center gap-2">
        <RoundButton label={`Less ${label || ''}`} onClick={() => onChange(Math.max(min, value - step))}>−</RoundButton>
        <span className="min-w-[3.5rem] text-center text-h2 tabular-nums text-ink">{value}{suffix}</span>
        <RoundButton label={`More ${label || ''}`} onClick={() => onChange(Math.min(max, value + step))}>+</RoundButton>
      </div>
    </div>
  );
}

export function Toggle({ label, checked, onChange, hint }) {
  return (
    <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-4 px-1">
      <span>
        <span className="block text-row-title text-ink">{label}</span>
        {hint && <span className="block text-meta text-sub">{hint}</span>}
      </span>
      <span className="relative inline-flex flex-none">
        <input type="checkbox" className="peer sr-only" checked={checked} onChange={e => onChange(e.target.checked)} />
        <span className="h-7 w-12 rounded-pill bg-fill transition peer-checked:bg-accent peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent" />
        <span className="absolute left-1 top-1 h-5 w-5 rounded-pill bg-surface shadow-shade transition peer-checked:translate-x-5" />
      </span>
    </label>
  );
}

/** A square-ish icon tile in the section pastel. */
export function Tile({ icon: Icon, size = 44, className, tone }) {
  return (
    <span className={cx(tone && `t-${tone}`, 'flex flex-none items-center justify-center rounded-icon bg-pf text-pastel-ink', className)} style={{ width: size, height: size }}>
      <Icon size={Math.round(size * 0.5)} strokeWidth={2.2} />
    </span>
  );
}

export function Badge({ children, className, tone }) {
  return <span className={cx(tone && `t-${tone}`, 'inline-flex items-center gap-1 whitespace-nowrap rounded-pill bg-pf px-2.5 py-[3px] text-badge text-pastel-ink', className)}>{children}</span>;
}

/** "How to play" steps, numbered, in short words. */
export function Steps({ steps, title = 'How it works', defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <Panel className="mt-4">
      <button className="flex w-full items-center justify-between text-left" onClick={() => setOpen(o => !o)} aria-expanded={open}>
        <span className="flex items-center gap-2 text-row-title"><Info size={18} /> {title}</span>
        <ChevronDown size={18} className={cx('transition', open && 'rotate-180')} />
      </button>
      {open && (
        <ol className="mt-3 space-y-2">
          {steps.map((s, i) => (
            <li key={i} className="flex gap-3 text-copy">
              <span className="flex h-6 w-6 flex-none items-center justify-center rounded-pill bg-soft text-badge">{i + 1}</span>
              <span className="pt-0.5">{s}</span>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}

export function Stat({ value, label, className }) {
  return (
    <div className={cx('text-center', className)}>
      <div className="text-title tabular-nums text-ink">{value}</div>
      <div className="text-meta text-sub">{label}</div>
    </div>
  );
}

/** Shows what the mic is doing, in plain words. */
export function MicStatus({ status, raw, onRetry }) {
  if (status === 'on' && raw) {
    return <p className="flex items-center gap-1.5 text-meta text-sub"><Mic size={14} className="text-mint" /> Listening</p>;
  }
  if (status === 'on') {
    return <p className="flex items-center gap-1.5 text-meta text-sub"><Mic size={14} /> Listening. Your browser is cleaning up the sound, so it may miss some notes.</p>;
  }
  if (status === 'asking') return <p className="flex items-center gap-1.5 text-meta text-sub"><Mic size={14} /> Say yes to the mic question…</p>;
  if (status === 'blocked') {
    return (
      <div className="flex items-center gap-2 text-meta text-sub">
        <MicOff size={14} className="text-red" />
        <span>The mic is off. You can still tap the buttons.</span>
        {onRetry && <button className="font-bold text-ink underline" onClick={onRetry}>Try again</button>}
      </div>
    );
  }
  return null;
}

/** Wraps content and flashes green or red when `flash` changes. */
export function Flash({ flash, children, className }) {
  return (
    <div className={cx('relative rounded-card', className)}>
      {children}
      {flash && (
        <span key={flash.id} aria-hidden className={cx('pointer-events-none absolute inset-0 rounded-card', flash.good ? 'animate-good' : 'animate-bad')} />
      )}
    </div>
  );
}

export function Empty({ children }) {
  return <Card className="text-center text-copy text-sub">{children}</Card>;
}

export function Divider() {
  return <div className="my-3 h-px bg-line" />;
}
