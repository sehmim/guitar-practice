import { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Square, Headphones, Drum, Guitar, AudioLines } from 'lucide-react';
import { Band, GROOVES, STRUMS, grooveById } from '../../lib/audio/band';
import { judgeChord } from '../../lib/audio/chroma';
import { chordFromRoman } from '../../lib/theory/chords';
import { makeKey } from '../../lib/theory/scales';
import { noteName } from '../../lib/theory/notes';
import { voiceProgression, voicingMidis, voicingSpan } from '../../lib/guitar/voicings';
import { useChroma, useWakeLock, useLatest } from '../../lib/hooks';
import { logSession, markBlockDone } from '../../lib/practice/store';
import { useSettings } from '../../lib/settings';
import ChordDiagram from '../../components/ChordDiagram';
import { Card, Section, Button, Pill, PillRow, Label, Choice, Stepper, Toggle, Slider, Badge, Steps, MicStatus, Stat, cx } from '../../components/ui';

const LEVEL = ['', 'Easy', 'Medium', 'Hard'];
const ZONES = [
  { value: 'open', label: 'Open chords', kid: 'Near the top of the neck, with open strings.' },
  { value: 3, label: 'Around fret 3', kid: 'Barre chords low on the neck.' },
  { value: 5, label: 'Around fret 5', kid: 'The middle of the neck.' },
  { value: 8, label: 'Around fret 8', kid: 'Higher up. Smaller frets!' },
  { value: 'close', label: 'Smallest moves', kid: 'Each chord is the closest shape to the last one. Move your hand as little as you can.' },
  { value: 'climb', label: 'Climb each time', kid: 'Each time round, play the chords higher up the neck.' },
];
const CLIMB = ['open', 3, 5, 8, 10];
const zoneAt = (zone, loop) => (zone === 'climb' ? CLIMB[loop % CLIMB.length] : zone);
const zoneName = z => (z === 'open' ? 'open chords' : z === 'close' ? 'smallest moves' : `around fret ${z}`);

/** The strum pattern as arrows. 8 boxes for 8th-note patterns, 16 for 16ths. */
function StrumRow({ pattern, beat }) {
  const sixteen = [...pattern].some((c, i) => c !== '.' && i % 2 === 1);
  const cells = sixteen ? [...pattern] : [...pattern].filter((_, i) => i % 2 === 0);
  const per = sixteen ? 4 : 2;
  const count = sixteen ? ['1', 'e', '&', 'a'] : ['1', '&'];
  return (
    <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${cells.length}, minmax(0, 1fr))` }} aria-label="How to strum">
      {cells.map((c, i) => {
        const on = beat != null && Math.floor(i / per) === beat;
        return (
          <div key={i} className={cx('flex flex-col items-center rounded-inset py-1', on ? 'bg-[var(--mk)] text-[#0D0F1A]' : 'bg-fill')}>
            <span className={cx('h-6 text-[18px] font-extrabold leading-6', c === 'd' && 'text-[14px]')}>{c === 'D' || c === 'd' ? '↓' : c === 'U' ? '↑' : ''}</span>
            <span className={cx('text-[11px] font-bold', on ? '' : 'text-sub')}>{i % per === 0 ? Math.floor(i / per) + 1 : count[i % per]}</span>
          </div>
        );
      })}
    </div>
  );
}

export default function JamView() {
  const { settings } = useSettings();
  const [id, setId] = useState(GROOVES[0].id);
  const groove = grooveById(id);
  const [keyPc, setKeyPc] = useState(groove.key);
  const [bpm, setBpm] = useState(groove.bpm);
  const [zone, setZone] = useState('open');
  const [parts, setParts] = useState({ drums: true, bass: true, guitar: true });
  const [loud, setLoud] = useState(8);
  const [listen, setListen] = useState(false);
  const [running, setRunning] = useState(false);
  const [pos, setPos] = useState({ bar: -1, loop: 0, beat: null });
  const [score, setScore] = useState({ hit: 0, total: 0 });
  const [hitBars, setHitBars] = useState(new Set());
  const band = useRef(null);
  const started = useRef(0);
  const heard = useRef(new Set());
  useWakeLock(running);

  const key = makeKey(keyPc, groove.mode);
  const chords = useMemo(() => groove.romans.map(r => chordFromRoman(key, r)), [groove, keyPc]); // eslint-disable-line react-hooks/exhaustive-deps
  const voicings = useMemo(() => {
    const out = {};
    for (const z of [...new Set([zoneAt(zone, 0), ...(zone === 'climb' ? CLIMB : [])])]) out[z] = voiceProgression(chords, z);
    return out;
  }, [chords, zone]);
  const live = useLatest({ chords, voicings, zone, pos });

  const pick = g => {
    if (running) stop();
    setId(g.id); setKeyPc(g.key); setBpm(g.bpm);
  };

  const start = async () => {
    const b = band.current || (band.current = new Band());
    b.bpm = bpm;
    b.song = { bars: chords.map(c => ({ rootPc: c.rootPc, quality: c.quality })), drums: groove.drums, bass: groove.bass, strum: groove.strum, swing: groove.swing };
    b.voicing = (bar, loop) => {
      const L = live.current;
      const v = L.voicings[zoneAt(L.zone, loop)]?.[bar];
      return v ? voicingMidis(v) : null;
    };
    Object.entries(parts).forEach(([p, on]) => b.setPart(p, on));
    ['drums', 'bass', 'guitar'].forEach(p => b.setVolume(p, (loud / 10) * (p === 'guitar' ? 1.2 : 1)));
    b.onBar = ({ bar, loop }) => {
      const prev = live.current.pos;
      if (prev.bar >= 0) {
        const got = heard.current.has(`${prev.loop}:${prev.bar}`);
        setScore(s => ({ hit: s.hit + (got ? 1 : 0), total: s.total + 1 }));
      }
      if (bar === 0 && loop > 0) setHitBars(new Set());
      setPos({ bar, loop, beat: 0 });
    };
    b.onBeat = ({ bar, loop, beat }) => setPos({ bar, loop, beat });
    heard.current = new Set();
    setHitBars(new Set());
    setScore({ hit: 0, total: 0 });
    setPos({ bar: -1, loop: 0, beat: null });
    started.current = performance.now();
    setRunning(true);
    await b.start();
  };

  function stop() {
    band.current?.stop();
    setRunning(false);
    setPos({ bar: -1, loop: 0, beat: null });
    const minutes = Math.round((performance.now() - started.current) / 600) / 100;
    if (minutes >= 0.3) {
      logSession({ area: 'chords', drill: `Play along: ${groove.name}`, minutes, bpm, ...(listen ? { total: score.total, correct: score.hit } : {}) });
      markBlockDone('jam');
    }
  }
  useEffect(() => () => band.current?.stop(), []);

  // Live changes while the band plays.
  useEffect(() => { if (band.current) band.current.bpm = bpm; }, [bpm]);
  useEffect(() => {
    const b = band.current;
    if (!b) return;
    Object.entries(parts).forEach(([p, on]) => b.setPart(p, on));
    ['drums', 'bass', 'guitar'].forEach(p => b.setVolume(p, (loud / 10) * (p === 'guitar' ? 1.2 : 1)));
  }, [parts, loud]);
  useEffect(() => {
    if (band.current?.song) band.current.song = { ...band.current.song, bars: chords.map(c => ({ rootPc: c.rootPc, quality: c.quality })) };
  }, [chords]);

  const { status, raw } = useChroma(running && listen, chroma => {
    const { pos: p, chords: cs } = live.current;
    if (!chroma || p.bar < 0) return;
    const k = `${p.loop}:${p.bar}`;
    if (heard.current.has(k)) return;
    if (judgeChord(chroma, cs[p.bar]).ok) {
      heard.current.add(k);
      setHitBars(s => new Set(s).add(p.bar));
    }
  });

  const toggleListen = on => {
    setListen(on);
    if (on) setParts(p => ({ ...p, guitar: false })); // the app's own guitar would fool the mic
  };

  const bar = pos.bar;
  const curZone = zoneAt(zone, pos.loop);
  const vs = voicings[curZone] || voicings[zoneAt(zone, 0)];
  const showBar = Math.max(0, bar);
  const cur = chords[showBar], next = chords[(showBar + 1) % chords.length];
  const curV = vs[showBar], nextV = vs[(showBar + 1) % chords.length];

  return (
    <div className="mt-5 space-y-4">
      <Steps defaultOpen={settings.showHelp} steps={[
        'Pick a song. A drummer and a bass player play with you!',
        'Pick where on the neck to play the chords. Try one place, then another.',
        'Press Start. Count 1 2 3 4 with the sticks, then play the chord in the big box.',
        'Watch the small box. That is the next chord. Get your fingers ready.',
        'Too fast? Turn the speed down. Slow and steady wins.',
      ]} />

      <Section title="Pick a song">
        <div className="grid gap-2.5 sm:grid-cols-2">
          {GROOVES.map(g => {
            const k = makeKey(g.key, g.mode);
            return (
              <button key={g.id} onClick={() => pick(g)} aria-pressed={id === g.id}
                className={cx('rounded-card border bg-glass p-3.5 text-left shadow-shade backdrop-blur-glass transition active:scale-[0.99]',
                  id === g.id ? 'border-accent ring-1 ring-accent' : 'border-edge')}>
                <span className="flex items-center justify-between gap-2">
                  <span className="text-row-title text-ink">{g.name}</span>
                  <Badge>{LEVEL[g.level]}</Badge>
                </span>
                <span className="mt-1 block text-meta text-sub">{g.kid}</span>
                <span className="mt-1 block text-meta font-semibold text-sub">{g.romans.map(r => chordFromRoman(k, r).name).filter((n, i, a) => a.indexOf(n) === i).join(' · ')}</span>
              </button>
            );
          })}
        </div>
      </Section>

      <Card className="space-y-4">
        <div>
          <Label>Key</Label>
          <PillRow label="Key">
            {Array.from({ length: 12 }, (_, p) => (
              <Pill key={p} on={keyPc === p} onClick={() => setKeyPc(p)}>{noteName(makeKey(p, groove.mode).tonic)}{groove.mode === 'minor' ? 'm' : ''}</Pill>
            ))}
          </PillRow>
        </div>
        <Choice label="Where to play the chords" value={zone} onChange={setZone} options={ZONES.map(z => ({ value: z.value, label: z.label }))} />
        <p className="-mt-2 px-1 text-meta text-sub">{ZONES.find(z => z.value === zone).kid}</p>
      </Card>

      <Card>
        <div className="flex flex-wrap items-baseline justify-between gap-2" aria-live="polite">
          <p className="text-title text-ink">
            {running && bar < 0 ? `Get ready… ${pos.beat != null ? 4 - pos.beat : 4}` : cur.name}
          </p>
          <p className="text-meta font-semibold text-sub">
            {zone === 'climb' ? `This time: ${zoneName(curZone)}` : ''}{running && bar >= 0 ? `${zone === 'climb' ? ' · ' : ''}Round ${pos.loop + 1}` : ''}
          </p>
        </div>
        <div className="mt-2 flex items-end justify-center gap-6">
          <div className={cx('rounded-inset p-1 transition', running && hitBars.has(showBar) && 'bg-[rgba(43,201,138,0.18)]')}>
            <ChordDiagram voicing={curV} name={cur.name} size={1.5} />
          </div>
          <div className="opacity-60">
            <p className="text-center text-meta font-semibold text-sub">Next</p>
            <ChordDiagram voicing={nextV} name={next.name} size={0.85} />
          </div>
        </div>
        <p className="mt-1 text-center text-meta text-sub">{curV.open ? 'Open chord' : `${curV.shape}, fret ${voicingSpan(curV).lo || 'open'}`}</p>

        <div className="mt-4">
          <Label>Strum like this</Label>
          <StrumRow pattern={STRUMS[groove.strum]} beat={running && bar >= 0 ? pos.beat : null} />
        </div>

        <div className="mt-4">
          <Label>The song ({chords.length} bars, then it starts again)</Label>
          <div className="grid grid-cols-4 gap-1.5">
            {chords.map((c, i) => (
              <div key={i} className={cx('flex min-h-[40px] items-center justify-center rounded-inset text-row-title tabular-nums transition',
                running && i === bar ? 'bg-accent text-on-accent' : hitBars.has(i) ? 'bg-[rgba(43,201,138,0.22)] text-ink' : 'bg-fill text-ink')}>
                {c.name}
              </div>
            ))}
          </div>
        </div>
      </Card>

      <Card className="space-y-4">
        <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
          <Stepper label="Speed" value={bpm} onChange={setBpm} min={40} max={180} step={4} />
          <div>
            <Label>Who plays</Label>
            <PillRow label="Who plays">
              <Pill on={parts.drums} onClick={() => setParts(p => ({ ...p, drums: !p.drums }))}><Drum size={16} /> Drums</Pill>
              <Pill on={parts.bass} onClick={() => setParts(p => ({ ...p, bass: !p.bass }))}><AudioLines size={16} /> Bass</Pill>
              <Pill on={parts.guitar} onClick={() => setParts(p => ({ ...p, guitar: !p.guitar }))}><Guitar size={16} /> Guitar</Pill>
            </PillRow>
          </div>
        </div>
        <Slider label="Band loudness" value={loud} onChange={setLoud} min={1} max={10} />
        <Toggle label="Check my chords" hint="The mic listens. It turns the app’s guitar off so it only hears you. Use headphones!" checked={listen} onChange={toggleListen} />
        <div className="flex flex-wrap items-center gap-3">
          {running ? <Button onClick={stop}><Square size={18} /> Stop</Button> : <Button onClick={start}><Play size={18} /> Start</Button>}
          {listen && (running || score.total > 0) && <Stat value={`${score.hit}/${score.total}`} label="chords heard" className="ml-auto" />}
        </div>
        {listen && running && <MicStatus status={status} raw={raw} />}
        {!listen && <p className="flex items-center gap-1.5 px-1 text-meta text-sub"><Headphones size={14} /> Tip: turn the app’s guitar off once you know the chords. Then it is just you and the band.</p>}
      </Card>
    </div>
  );
}
