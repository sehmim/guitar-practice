import { useRef } from 'react';

const cx = (...c) => c.filter(Boolean).join(' ');

/** 0–10 knob. 0 points to 7 o'clock, 5 straight up (noon), 10 to 5 o'clock. */
export function knobAngle(v) { return -135 + (v / 10) * 270; }

/** "Noon", "2 o'clock" … for a 0–10 value. */
export function clockName(v) {
  const hour = 7 + (v / 10) * 10; // 7 … 17
  const h = Math.round(hour);
  if (h === 12) return 'Noon';
  const h12 = ((h - 1) % 12) + 1;
  return `${h12} o'clock`;
}

/**
 * Drag up or down, scroll, tap the − / + sides, or use arrow keys.
 * `ghost` puts a yellow dot on the ring where the knob should go (e.g. a recipe's target).
 */
export default function Knob({ label, value, onChange, size = 64, hint, ghost, className, tone, highlight }) {
  const drag = useRef(null);
  const set = v => onChange(Math.max(0, Math.min(10, Math.round(v * 2) / 2)));
  const onPointerDown = e => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { y: e.clientY, v: value };
  };
  const onPointerMove = e => {
    if (!drag.current) return;
    set(drag.current.v + (drag.current.y - e.clientY) / 18);
  };
  const end = () => { drag.current = null; };
  const onKey = e => {
    if (['ArrowUp', 'ArrowRight'].includes(e.key)) { e.preventDefault(); set(value + 0.5); }
    if (['ArrowDown', 'ArrowLeft'].includes(e.key)) { e.preventDefault(); set(value - 0.5); }
    if (e.key === 'Home') set(0);
    if (e.key === 'End') set(10);
  };
  const a = knobAngle(value);
  const r = size / 2;
  return (
    <div className={cx('flex flex-col items-center gap-1', tone && `t-${tone}`, className)}>
      <div
        role="slider" tabIndex={0} aria-label={label} aria-valuemin={0} aria-valuemax={10} aria-valuenow={value}
        aria-valuetext={`${value} (${clockName(value)})`}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={end} onPointerCancel={end}
        onWheel={e => set(value + (e.deltaY < 0 ? 0.5 : -0.5))}
        onKeyDown={onKey}
        className={cx('relative touch-none cursor-ns-resize rounded-pill', highlight && 'outline outline-[3px] outline-offset-4 outline-accent')}
        style={{ width: size, height: size }}
      >
        <svg viewBox="-50 -50 100 100" width={size} height={size}>
          {/* Scale ticks */}
          {Array.from({ length: 11 }, (_, i) => {
            const t = (knobAngle(i) * Math.PI) / 180;
            return <line key={i} x1={Math.sin(t) * 44} y1={-Math.cos(t) * 44} x2={Math.sin(t) * 48} y2={-Math.cos(t) * 48} stroke="var(--sub)" strokeWidth={i === 5 ? 3 : 1.5} />;
          })}
          <circle r={38} fill="var(--surface)" stroke="var(--rule)" strokeWidth={1.5} />
          <circle r={30} fill="var(--pf)" />
          {ghost != null && (
            <circle cx={0} cy={-44} r={6} fill="var(--mk)" stroke="#0D0F1A" strokeWidth={2} transform={`rotate(${knobAngle(ghost)})`} />
          )}
          <line x1={0} y1={-6} x2={0} y2={-34} stroke="#0D0F1A" strokeWidth={5} strokeLinecap="round" transform={`rotate(${a})`} />
          <circle r={5} fill="#0D0F1A" />
        </svg>
        <button type="button" tabIndex={-1} aria-hidden className="absolute bottom-0 left-0 h-1/3 w-1/3" onClick={() => set(value - 1)} />
        <button type="button" tabIndex={-1} aria-hidden className="absolute bottom-0 right-0 h-1/3 w-1/3" onClick={() => set(value + 1)} />
      </div>
      <div className="text-center leading-tight">
        <div className="text-pill text-ink">{label}</div>
        <div className="text-badge font-semibold tabular-nums text-sub">{value}</div>
        {hint && <div className="mt-0.5 max-w-[8rem] text-badge font-medium text-sub">{hint}</div>}
      </div>
    </div>
  );
}
