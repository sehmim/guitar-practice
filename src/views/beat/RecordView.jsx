import { useEffect, useRef, useState } from 'react';
import { Circle, Square, Download, Trash2, Drum } from 'lucide-react';
import { openMic, closeMic } from '../../lib/audio/engine';
import { Metronome } from '../../lib/audio/metronome';
import { logSession } from '../../lib/practice/store';
import { Card, Panel, Button, SecButton, Toggle, Stepper, Steps, Pill } from '../../components/ui';

const TAGS = ['Good one!', 'Okay', 'Try again'];

export default function RecordView() {
  const [takes, setTakes] = useState([]);
  const [rec, setRec] = useState(false);
  const [secs, setSecs] = useState(0);
  const [click, setClick] = useState(false);
  const [bpm, setBpm] = useState(80);
  const [err, setErr] = useState(null);
  const recorder = useRef(null);
  const chunks = useRef([]);
  const metro = useRef(null);
  const t0 = useRef(0);

  useEffect(() => () => {
    // Leaving the page: stop and free everything.
    if (recorder.current?.state === 'recording') recorder.current.stop();
    metro.current?.stop();
  }, []);

  useEffect(() => () => takes.forEach(t => URL.revokeObjectURL(t.url)), []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!rec) return;
    const id = setInterval(() => setSecs(Math.floor((performance.now() - t0.current) / 1000)), 250);
    return () => clearInterval(id);
  }, [rec]);

  const start = async () => {
    setErr(null);
    if (typeof MediaRecorder === 'undefined') { setErr('This browser cannot record. Try Chrome, Edge, Firefox or Safari.'); return; }
    let m;
    try { m = await openMic(); } catch { setErr('The mic is off. Allow the mic to record.'); return; }
    chunks.current = [];
    const r = new MediaRecorder(m.stream);
    r.ondataavailable = e => e.data.size && chunks.current.push(e.data);
    r.onstop = () => {
      const blob = new Blob(chunks.current, { type: r.mimeType || 'audio/webm' });
      const seconds = Math.round((performance.now() - t0.current) / 1000);
      setTakes(t => [{ id: Date.now(), url: URL.createObjectURL(blob), blob, seconds, tag: null, at: new Date() }, ...t]);
      closeMic();
      logSession({ area: 'beat', drill: 'Record me', minutes: Math.round(seconds / 6) / 10 });
    };
    recorder.current = r;
    r.start();
    t0.current = performance.now();
    setSecs(0);
    setRec(true);
    if (click) { const mm = new Metronome(); mm.bpm = bpm; mm.start(); metro.current = mm; }
  };

  const stop = () => {
    recorder.current?.stop();
    metro.current?.stop();
    metro.current = null;
    setRec(false);
  };

  const ext = t => (t.blob.type.includes('ogg') ? 'ogg' : t.blob.type.includes('mp4') ? 'm4a' : 'webm');

  return (
    <>
      <Steps defaultOpen={false} steps={['Press the red button. Play something.', 'Press stop. Listen back.', 'What do you hear? Buzzy notes? Rushing? Mark it and try again.']} />
      <Card className="mt-4 space-y-4 text-center">
        <div className="text-huge tabular-nums text-ink">{Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')}</div>
        {rec
          ? <Button className="w-full" onClick={stop}><Square size={18} /> Stop</Button>
          : <Button className="w-full !bg-none !bg-red !text-white" onClick={start}><Circle size={18} fill="currentColor" /> Record</Button>}
        {err && <p className="text-meta text-red">{err}</p>}
        <div className="text-left">
          <Toggle label="Play a click while I record" checked={click} onChange={setClick} />
          {click && <div className="mt-2"><Stepper label="Click speed" value={bpm} onChange={setBpm} min={40} max={200} step={5} /></div>}
        </div>
      </Card>
      <div className="mt-4 space-y-3">
        {takes.length === 0 && <Panel className="text-copy">Your takes show up here. They stay until you close this page, so save the good ones.</Panel>}
        {takes.map((t, i) => (
          <Card key={t.id} className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-row-title text-ink">Take {takes.length - i} · {t.seconds}s</span>
              <div className="flex gap-2">
                <a href={t.url} download={`fretboard-take-${takes.length - i}.${ext(t)}`} className="inline-flex h-11 w-11 items-center justify-center rounded-pill border border-line bg-tile text-ink" aria-label="Save to my device"><Download size={18} /></a>
                <button onClick={() => { URL.revokeObjectURL(t.url); setTakes(x => x.filter(y => y.id !== t.id)); }} className="inline-flex h-11 w-11 items-center justify-center rounded-pill border border-line bg-tile text-red" aria-label="Delete take"><Trash2 size={18} /></button>
              </div>
            </div>
            <audio controls src={t.url} className="w-full" />
            <div className="flex flex-wrap gap-1.5">
              {TAGS.map(tag => <Pill key={tag} pastel on={t.tag === tag} onClick={() => setTakes(x => x.map(y => (y.id === t.id ? { ...y, tag } : y)))}>{tag}</Pill>)}
            </div>
          </Card>
        ))}
      </div>
      {!rec && takes.length > 0 && <p className="mt-3 flex items-center gap-1.5 px-1 text-meta text-sub"><Drum size={14} /> Tip: listen for the beat first, then for clean notes.</p>}
    </>
  );
}
