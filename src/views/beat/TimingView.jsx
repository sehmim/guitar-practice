import { useEffect, useRef, useState } from 'react';
import { Play, Square, Crosshair } from 'lucide-react';
import { Metronome } from '../../lib/audio/metronome';
import { makeOnsetDetector, offsetsToGrid, timingSummary } from '../../lib/audio/onset';
import { useMic, useWakeLock } from '../../lib/hooks';
import { useSettings } from '../../lib/settings';
import { logSession, recordAnswer } from '../../lib/practice/store';
import { Card, Panel, Button, SecButton, Stepper, Choice, Steps, MicStatus, Stat } from '../../components/ui';

export default function TimingView() {
  const { settings, set } = useSettings();
  const [bpm, setBpm] = useState(80);
  const [subdiv, setSubdiv] = useState(1);
  const [running, setRunning] = useState(false);
  const [offsets, setOffsets] = useState([]);
  const [calib, setCalib] = useState(false);
  const { status, raw, micRef } = useMic(running);
  const grid = useRef({ t0: 0, step: 0.75 });
  const hits = useRef([]);
  const started = useRef(0);
  useWakeLock(running);

  useEffect(() => {
    if (!running || status !== 'on') return;
    const m = new Metronome();
    m.bpm = bpm; m.subdiv = subdiv; m.accentOne = true;
    let det = null;
    let dead = false;
    hits.current = [];
    m.start().then(t0 => {
      grid.current = { t0, step: 60 / bpm / subdiv };
      makeOnsetDetector(micRef.current.source, t => {
        const { t0: g0, step } = grid.current;
        if (t < g0 - step / 2) return; // before the first click
        hits.current.push(t);
        const n = Math.round((t - g0) / step);
        const nearest = [g0 + (n - 1) * step, g0 + n * step, g0 + (n + 1) * step];
        const o = offsetsToGrid([t], nearest, calib ? 0 : settings.latencyMs);
        if (o.length) setOffsets(prev => [...prev.slice(-63), o[0]]);
      }).then(d => { if (dead) d.dispose(); else det = d; });
    });
    return () => { dead = true; m.stop(); det?.dispose(); };
  }, [running, status, bpm, subdiv, calib]); // eslint-disable-line react-hooks/exhaustive-deps

  const sum = timingSummary(offsets);
  const stop = () => {
    setRunning(false);
    if (calib && sum && sum.count >= 6) {
      set('latencyMs', Math.max(0, Math.round(sum.mean)));
      setCalib(false);
      setOffsets([]);
      return;
    }
    if (sum && sum.count >= 4) {
      recordAnswer(`timing:${bpm}`, sum.tight >= 70);
      logSession({ area: 'beat', drill: 'On time?', bpm, minutes: Math.round((performance.now() - started.current) / 600) / 100, total: sum.count, correct: Math.round((sum.tight / 100) * sum.count), timing: sum });
    }
  };

  const verdict = !sum ? null
    : Math.abs(sum.mean) <= 12 ? 'Right on the click. Wow!'
    : sum.mean < 0 ? `You are a little early (${-sum.mean} ms). Wait for the click.`
    : `You are a little late (${sum.mean} ms). Play right with the click.`;

  return (
    <>
      <Steps steps={['Wear headphones if you can, or turn the volume down.', 'Press Start. Play one short note on every click.', 'Dots on the left are early. Dots on the right are late. Aim for the middle!']} />
      <div className="mt-4 space-y-4">
        <Card className="space-y-4">
          <div className="flex flex-wrap items-end gap-4">
            <Stepper label="Speed" value={bpm} onChange={setBpm} min={40} max={200} step={5} />
            <Choice label="Notes per click" value={subdiv} onChange={setSubdiv} options={[{ value: 1, label: '1' }, { value: 2, label: '2' }]} />
          </div>
          {running
            ? <Button className="w-full" onClick={stop}><Square size={18} /> Stop</Button>
            : <Button className="w-full" onClick={() => { setOffsets([]); started.current = performance.now(); setRunning(true); }}><Play size={20} /> Start</Button>}
          {running && <MicStatus status={status} raw={raw} />}
          {calib && <Panel className="text-row-title">Setting up: clap or tap your guitar right on 8 clicks, then press Stop.</Panel>}
        </Card>

        <Card>
          <TimingStrip offsets={offsets} />
          {sum ? (
            <div className="mt-4 grid grid-cols-3 gap-2">
              <Stat value={`${sum.mean > 0 ? '+' : ''}${sum.mean}`} label="ms early/late" />
              <Stat value={`${sum.spread}`} label="ms wobble" />
              <Stat value={`${sum.tight}%`} label="close to the click" />
            </div>
          ) : <p className="mt-3 text-center text-copy text-sub">Your notes will show up here.</p>}
          {verdict && <p className="mt-3 text-center text-row-title text-ink">{verdict}</p>}
        </Card>

        <Card className="space-y-2">
          <h3 className="text-row-title text-ink">Is it measuring right?</h3>
          <p className="text-copy text-body">Phones and computers add a tiny delay to sound. Set it up once, so “right on” really means right on.</p>
          <p className="text-meta text-sub">Delay now: {settings.latencyMs} ms</p>
          <div className="flex flex-wrap gap-2">
            <SecButton onClick={() => { set('latencyMs', 0); setCalib(true); setOffsets([]); started.current = performance.now(); setRunning(true); }} disabled={running}><Crosshair size={16} /> Set it up</SecButton>
            {settings.latencyMs !== 0 && <SecButton onClick={() => set('latencyMs', 0)}>Reset</SecButton>}
          </div>
        </Card>
      </div>
    </>
  );
}

function TimingStrip({ offsets }) {
  const W = 320, H = 70, range = 120;
  const x = o => W / 2 + Math.max(-1, Math.min(1, o / range)) * (W / 2 - 10);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Your notes, early to late">
      <rect x={W / 2 - 25 / range * (W / 2 - 10)} y={8} width={(50 / range) * (W / 2 - 10)} height={H - 28} rx={8} fill="rgba(43,201,138,0.18)" />
      <line x1={W / 2} x2={W / 2} y1={6} y2={H - 18} stroke="var(--text)" strokeWidth={2} />
      <text x={8} y={H - 4} fontSize="11" fontWeight="700" fill="var(--sub)">Early</text>
      <text x={W / 2} y={H - 4} fontSize="11" fontWeight="700" fill="var(--text)" textAnchor="middle">On the click</text>
      <text x={W - 8} y={H - 4} fontSize="11" fontWeight="700" fill="var(--sub)" textAnchor="end">Late</text>
      {offsets.map((o, i) => (
        <circle key={i} cx={x(o)} cy={14 + ((i * 7) % (H - 40))} r={i === offsets.length - 1 ? 6 : 4}
          fill={Math.abs(o) <= 25 ? 'var(--mint)' : 'var(--pm)'} stroke="var(--text)" strokeWidth={i === offsets.length - 1 ? 1.5 : 0.5} opacity={0.35 + 0.65 * ((i + 1) / offsets.length)} />
      ))}
    </svg>
  );
}
