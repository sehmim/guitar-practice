import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Play, Square, Hand } from 'lucide-react';
import { Metronome, METERS, makeTapper } from '../../lib/audio/metronome';
import { useWakeLock } from '../../lib/hooks';
import { logSession } from '../../lib/practice/store';
import { Card, Panel, Button, SecButton, Choice, Toggle, Stepper, Slider, Steps } from '../../components/ui';

/** Shared metronome settings + the big beat display. Used here and by the timing check. */
export function useMetronome(initial = {}) {
  const [cfg, setCfg] = useState({ bpm: 80, meter: '4/4', subdiv: 1, swing: 0, accent: true, gap: false, play: 2, mute: 2, randomMute: 0, trainer: false, step: 4, every: 4, max: 140, ...initial });
  const [running, setRunning] = useState(false);
  const [tick, setTick] = useState({ beat: -1, sub: 0, bar: 0, muted: false, bpm: cfg.bpm });
  const m = useRef(null);
  const set = (k, v) => setCfg(c => ({ ...c, [k]: v }));
  useWakeLock(running);

  const apply = mm => {
    mm.meter = cfg.meter;
    mm.subdiv = cfg.subdiv;
    mm.swing = cfg.subdiv === 2 ? cfg.swing / 100 : 0;
    mm.accentOne = cfg.accent;
    mm.gap = cfg.gap ? { play: cfg.play, mute: cfg.mute } : null;
    mm.randomMute = cfg.randomMute / 100;
    mm.trainer = cfg.trainer ? { step: cfg.step, everyBars: cfg.every, max: cfg.max } : null;
  };

  useEffect(() => {
    if (!running) return;
    const mm = new Metronome();
    m.current = mm;
    mm.bpm = cfg.bpm;
    apply(mm);
    mm.onTick = t => setTick(t);
    mm.start();
    return () => { mm.stop(); m.current = null; };
  }, [running]); // eslint-disable-line react-hooks/exhaustive-deps

  // Live changes while it plays.
  useEffect(() => { if (m.current) { apply(m.current); } }, [cfg]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (m.current && !cfg.trainer) m.current.bpm = cfg.bpm; }, [cfg.bpm, cfg.trainer]);

  return { cfg, set, running, setRunning, tick, metro: m };
}

export function BeatDisplay({ cfg, tick, running }) {
  const beats = METERS[cfg.meter].beats;
  return (
    <Card className="text-center">
      <div className="text-huge tabular-nums text-ink">{running ? tick.bpm : cfg.bpm}</div>
      <div className="text-meta text-sub">beats a minute{cfg.meter === '6/8' ? ' (big beats)' : ''}</div>
      <div className="mt-4 flex items-center justify-center gap-3" aria-hidden>
        {Array.from({ length: beats }, (_, b) => {
          const on = running && tick.beat === b;
          return (
            <span key={b} className={`flex h-12 w-12 items-center justify-center rounded-pill text-row-title transition ${on ? (tick.muted ? 'bg-fill text-sub ring-2 ring-dash' : b === 0 ? 'bg-mk text-pastel-ink' : 'bg-accent text-on-accent') : 'bg-fill text-sub'} ${on && tick.sub === 0 ? 'animate-beat' : ''}`}>
              {b + 1}
            </span>
          );
        })}
      </div>
      <p className="mt-3 h-5 text-row-title text-ink">{running && tick.muted ? 'Quiet! Keep counting in your head…' : ''}</p>
    </Card>
  );
}

export function MetronomeControls({ cfg, set, running, compact }) {
  const tap = useRef(makeTapper());
  return (
    <Card className="space-y-5">
      <div className="flex flex-wrap items-end gap-4">
        <Stepper label="Speed" value={cfg.bpm} onChange={v => set('bpm', v)} min={30} max={260} step={cfg.bpm >= 100 ? 5 : 2} />
        <SecButton onClick={() => { const b = tap.current(); if (b) set('bpm', b); }}><Hand size={16} /> Tap the speed</SecButton>
      </div>
      <Slider label="Speed" value={cfg.bpm} min={30} max={260} onChange={v => set('bpm', v)} />
      <Choice label="Beats in a bar" value={cfg.meter} onChange={v => set('meter', v)} options={Object.entries(METERS).map(([k, m]) => ({ value: k, label: `${m.label} · ${m.kid}` }))} />
      {!compact && (
        <>
          {cfg.meter !== '6/8' && (
            <Choice label="Clicks per beat" value={cfg.subdiv} onChange={v => set('subdiv', v)} options={[
              { value: 1, label: '1 (beats)' }, { value: 2, label: '2 (eighths)' }, { value: 3, label: '3 (triplets)' }, { value: 4, label: '4 (sixteenths)' },
            ]} />
          )}
          {cfg.subdiv === 2 && cfg.meter !== '6/8' && <Slider label="Swing" value={cfg.swing} min={0} max={40} step={5} suffix="%" onChange={v => set('swing', v)} hint="Swing makes it bounce: long-short, long-short." />}
          <Toggle label="Loud beat 1" checked={cfg.accent} onChange={v => set('accent', v)} />
          <Panel className="space-y-3">
            <Toggle label="Quiet bars (gap click)" hint="The click stops for a bit. Can you stay on time?" checked={cfg.gap} onChange={v => set('gap', v)} />
            {cfg.gap && (
              <div className="grid grid-cols-2 gap-4">
                <Stepper label="Bars with click" value={cfg.play} onChange={v => set('play', v)} min={1} max={8} />
                <Stepper label="Quiet bars" value={cfg.mute} onChange={v => set('mute', v)} min={1} max={8} />
              </div>
            )}
            <Slider label="Surprise quiet bars" value={cfg.randomMute} min={0} max={50} step={5} suffix="%" onChange={v => set('randomMute', v)} />
          </Panel>
          <Panel className="space-y-3">
            <Toggle label="Speed up as I go" hint={running ? 'Stop and start again to begin from your speed.' : 'Start slow. It gets a little faster every few bars.'} checked={cfg.trainer} onChange={v => set('trainer', v)} />
            {cfg.trainer && (
              <div className="grid grid-cols-3 gap-3">
                <Stepper label="Add" value={cfg.step} onChange={v => set('step', v)} min={1} max={20} />
                <Stepper label="Every bars" value={cfg.every} onChange={v => set('every', v)} min={1} max={16} />
                <Stepper label="Stop at" value={cfg.max} onChange={v => set('max', v)} min={40} max={260} step={5} />
              </div>
            )}
          </Panel>
        </>
      )}
    </Card>
  );
}

export default function ClickView() {
  const [params] = useSearchParams();
  const { cfg, set, running, setRunning, tick } = useMetronome(params.get('gap') ? { gap: true } : {});
  const started = useRef(0);
  const toggle = () => {
    if (running) {
      const minutes = Math.round((performance.now() - started.current) / 600) / 100;
      if (minutes >= 0.25) logSession({ area: 'beat', drill: cfg.gap ? 'Gap click' : cfg.trainer ? 'Speed trainer' : 'Click', minutes, bpm: tick.bpm });
    } else started.current = performance.now();
    setRunning(r => !r);
  };
  return (
    <>
      <Steps defaultOpen={false} steps={['Set the speed. Slow is good!', 'Press Start. Play one strum on each click.', 'Try quiet bars. Keep counting when the click stops.']} />
      <div className="mt-4 space-y-4">
        <BeatDisplay cfg={cfg} tick={tick} running={running} />
        <Button className="w-full" onClick={toggle}>{running ? <><Square size={18} /> Stop</> : <><Play size={20} /> Start</>}</Button>
        <MetronomeControls cfg={cfg} set={set} running={running} />
      </div>
    </>
  );
}
