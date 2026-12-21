import { useEffect, useRef, useState } from 'react';
import { Play, Square, Volume2, Mic } from 'lucide-react';
import { PROGRESSIONS, STYLES } from '../../lib/theory/progressions';
import { progressionChords } from '../../lib/theory/chords';
import { makeKey } from '../../lib/theory/scales';
import { Metronome, METERS } from '../../lib/audio/metronome';
import { strum, voiceChord } from '../../lib/audio/synth';
import { resumeCtx, getCtx } from '../../lib/audio/engine';
import { judgeChord } from '../../lib/audio/chroma';
import { useChroma, useWakeLock } from '../../lib/hooks';
import { logSession, recordAnswer } from '../../lib/practice/store';
import KeyPicker from '../../components/KeyPicker';
import ShapeSheet from '../../components/ShapeSheet';
import { Card, Button, SecButton, Pill, PillRow, Stepper, Toggle, Badge, MicStatus, Steps } from '../../components/ui';

export default function SongsView() {
  const [style, setStyle] = useState('All');
  const [keyChoice, setKeyChoice] = useState({ pc: 7, mode: 'major', alt: false, random: false });
  const [openId, setOpenId] = useState('pop');
  const list = PROGRESSIONS.filter(p => p.mode === keyChoice.mode && (style === 'All' || p.style === style));
  const prog = PROGRESSIONS.find(p => p.id === openId && p.mode === keyChoice.mode) || list[0];

  return (
    <>
      <Steps defaultOpen={false} steps={['Pick a key. Pick a song pattern.', 'Press "Play along". The app plays a click.', 'Play each chord for one bar (4 clicks). Green = you got it.']} />
      <Card className="mt-4 space-y-4">
        <KeyPicker value={keyChoice} onChange={v => setKeyChoice({ ...v, random: false })} allowRandom={false} />
        <PillRow label="Style">
          {['All', ...STYLES].map(s => <Pill key={s} on={style === s} pastel onClick={() => setStyle(s)}>{s}</Pill>)}
        </PillRow>
      </Card>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {list.map(p => {
          const key = makeKey(keyChoice.pc, p.mode, keyChoice.alt);
          const chords = progressionChords(key, p.romans);
          const on = prog?.id === p.id;
          return (
            <button key={p.id} onClick={() => setOpenId(p.id)}
              className={`rounded-card border p-4 text-left transition ${on ? 'border-accent bg-surface shadow-float ring-2 ring-accent' : 'border-edge bg-glass shadow-shade backdrop-blur-glass'}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-row-title text-ink">{p.name}</span>
                <Badge>{p.style}</Badge>
              </div>
              <div className="mt-1 text-meta text-sub">{p.romans.join(' · ')}</div>
              <div className="mt-1 text-[17px] font-extrabold text-ink">{chords.map(c => c.name).join('  ')}</div>
              {p.songs.length > 0 && <div className="mt-1 text-meta text-sub">Like: {p.songs.join(', ')}</div>}
            </button>
          );
        })}
      </div>
      {prog && <SongPlayer key={`${prog.id}-${keyChoice.pc}-${keyChoice.mode}-${keyChoice.alt}`} prog={prog} keyObj={makeKey(keyChoice.pc, prog.mode, keyChoice.alt)} />}
    </>
  );
}

function SongPlayer({ prog, keyObj }) {
  const chords = progressionChords(keyObj, prog.romans);
  const [playing, setPlaying] = useState(false);
  const [bpm, setBpm] = useState(80);
  const [listen, setListen] = useState(true);
  const [pos, setPos] = useState({ idx: -1, beat: -1, countIn: true });
  const [hits, setHits] = useState(() => chords.map(() => null));
  const [sheet, setSheet] = useState(null);
  const posRef = useRef(pos); posRef.current = pos;
  const hitsRef = useRef(hits); hitsRef.current = hits;
  const started = useRef(0);
  const stats = useRef({ total: 0, good: 0 });
  useWakeLock(playing);

  const streak = useRef(0);
  const { status, raw } = useChroma(playing && listen, chroma => {
    const p = posRef.current;
    if (!chroma || p.countIn || p.idx < 0 || hitsRef.current[p.idx] === 'good') { streak.current = 0; return; }
    if (judgeChord(chroma, chords[p.idx]).ok) {
      if (++streak.current >= 3) {
        streak.current = 0;
        setHits(h => { const n = [...h]; n[p.idx] = 'good'; return n; });
      }
    } else streak.current = 0;
  });

  useEffect(() => {
    if (!playing) return;
    const m = new Metronome();
    m.bpm = bpm;
    const beats = METERS['4/4'].beats;
    let n = 0;
    m.onTick = ({ sub, time }) => {
      if (sub !== 0) return;
      if (n < beats) { setPos({ idx: -1, beat: n, countIn: true }); n++; return; }
      const k = n - beats;
      const idx = Math.floor(k / beats) % chords.length;
      const beat = k % beats;
      if (beat === 0) {
        // Score the bar that just ended.
        const prevIdx = (idx - 1 + chords.length) % chords.length;
        if (k > 0) {
          const ok = hitsRef.current[prevIdx] === 'good';
          stats.current.total++; if (ok) stats.current.good++;
          recordAnswer(`song:${prog.id}:${prevIdx}`, ok);
        }
        if (idx === 0 && k > 0) setHits(chords.map(() => null));
      }
      setPos({ idx, beat, countIn: false });
      n++;
    };
    m.start();
    return () => m.stop();
  }, [playing, bpm]); // eslint-disable-line react-hooks/exhaustive-deps

  const start = async () => { await resumeCtx(); stats.current = { total: 0, good: 0 }; started.current = performance.now(); setHits(chords.map(() => null)); setPlaying(true); };
  const stop = () => {
    setPlaying(false);
    setPos({ idx: -1, beat: -1, countIn: true });
    const { total, good } = stats.current;
    if (total) logSession({ area: 'chords', drill: `Song: ${prog.name}`, key: keyObj.name, bpm, minutes: Math.round((performance.now() - started.current) / 600) / 100, total, correct: good });
  };
  const hear = async () => {
    await resumeCtx();
    const t = getCtx().currentTime + 0.05;
    chords.forEach((c, i) => strum(voiceChord(c.pcs), { when: t + i * 1.2, dur: 1.1 }));
  };

  return (
    <Card className="mt-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-plan-title text-ink">{prog.name}</h3>
          <p className="text-meta text-sub">{keyObj.name} · tap a chord to see how to play it</p>
        </div>
        <SecButton onClick={hear}><Volume2 size={18} /> Hear it</SecButton>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {chords.map((c, i) => (
          <button key={i} onClick={() => setSheet(c)}
            className={`flex min-h-[72px] flex-col items-center justify-center rounded-inset border transition ${pos.idx === i ? 'border-accent bg-surface ring-2 ring-accent' : 'border-line bg-tile'} ${hits[i] === 'good' ? '!bg-[rgba(43,201,138,0.2)]' : ''}`}>
            <span className="text-badge text-sub">{prog.romans[i]}</span>
            <span className="text-[22px] font-extrabold text-ink">{c.name}</span>
          </button>
        ))}
      </div>
      {playing && (
        <div className="flex items-center justify-center gap-2" aria-label="Beat">
          {[0, 1, 2, 3].map(b => <span key={b} className={`h-3.5 w-3.5 rounded-pill ${b === pos.beat ? (pos.countIn ? 'bg-mk' : 'bg-accent') : 'bg-fill'}`} />)}
          {pos.countIn && <span className="ml-2 text-pill text-ink">Get ready…</span>}
        </div>
      )}
      <div className="flex flex-wrap items-end gap-4">
        <Stepper label="Speed" value={bpm} onChange={setBpm} min={40} max={200} step={5} />
        <div className="min-w-[200px] flex-1 space-y-1">
          <Toggle label="Listen with the mic" checked={listen} onChange={setListen} />
        </div>
      </div>
      {playing ? <Button className="w-full" onClick={stop}><Square size={18} /> Stop</Button> : <Button className="w-full" onClick={start}><Play size={20} /> Play along</Button>}
      {playing && listen && <MicStatus status={status} raw={raw} />}
      {playing && !listen && <p className="flex items-center gap-1.5 text-meta text-sub"><Mic size={14} /> Mic is off. Just play along.</p>}
      <ShapeSheet chord={sheet} onClose={() => setSheet(null)} />
    </Card>
  );
}
