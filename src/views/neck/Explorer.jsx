import { useState } from 'react';
import { Volume2 } from 'lucide-react';
import { SCALES, SCALE_ORDER, spellScale, makeKey, degreeLabel } from '../../lib/theory/scales';
import { QUALITIES, QUALITY_ORDER, makeChord } from '../../lib/theory/chords';
import { pcName, mod12, noteName } from '../../lib/theory/notes';
import { TUNINGS } from '../../lib/guitar/tuning';
import { useSettings } from '../../lib/settings';
import { playSequence } from '../../lib/audio/synth';
import Fretboard from '../../components/Fretboard';
import { Card, Panel, SecButton, Pill, PillRow, Label, Segmented, Select, Stepper, Choice } from '../../components/ui';
import { marksFor, tuningOf } from './neckUtil';

const MINORISH = new Set(['minor', 'minorPentatonic', 'blues', 'dorian', 'phrygian', 'locrian', 'harmonicMinor', 'melodicMinor']);

export default function Explorer() {
  const { settings, set } = useSettings();
  const [what, setWhat] = useState('scale');
  const [pc, setPc] = useState(9);
  const [alt, setAlt] = useState(false);
  const [scaleId, setScaleId] = useState('minorPentatonic');
  const [quality, setQuality] = useState('maj');
  const [labels, setLabels] = useState('names');
  const [capo, setCapo] = useState(0);
  const [area, setArea] = useState('all');
  const tuning = tuningOf(settings);

  const tonic = makeKey(pc, MINORISH.has(scaleId) && what === 'scale' ? 'minor' : 'major', alt).tonic;
  const altTonic = makeKey(pc, MINORISH.has(scaleId) && what === 'scale' ? 'minor' : 'major', !alt).tonic;
  const canFlip = noteName(tonic) !== noteName(altTonic);

  let marksMap = {};
  let notesText = '';
  if (what === 'scale') {
    const notes = spellScale(tonic, scaleId);
    notes.forEach((n, i) => { marksMap[n.pc] = { label: labels === 'names' ? n.name : labels === 'numbers' ? n.label : null, kind: i === 0 ? 'root' : 'tone' }; });
    notesText = notes.map(n => n.name).join(' ');
  } else if (what === 'chord') {
    const c = makeChord(tonic, quality);
    const degs = QUALITIES[quality].tones.map(([d, s]) => ({ d, s }));
    c.pcs.forEach((p, i) => {
      const { d, s } = degs[i];
      marksMap[p] = { label: labels === 'names' ? c.toneNames[i] : labels === 'numbers' ? degreeLabel(d, s) : null, kind: i === 0 ? 'root' : 'tone' };
    });
    notesText = `${c.name}: ${c.toneNames.join(' ')}`;
  } else {
    for (let p = 0; p < 12; p++) marksMap[p] = { label: labels === 'off' ? null : pcName(p, settings.accidentals === 'both' ? 'sharp' : settings.accidentals), kind: p === pc ? 'root' : pcName(p).length > 1 ? 'dim' : 'tone' };
    notesText = 'Every note. Black keys are grey.';
  }

  const range = area === 'all' ? { from: 0, frets: 15 } : { from: Number(area), frets: Math.min(17, Number(area) + 4) };
  const marks = marksFor(tuning, marksMap, { capo, frets: range.frets, from: range.from });

  const hear = () => {
    let notes;
    if (what === 'scale') notes = spellScale(tonic, scaleId).map(n => n.pc);
    else if (what === 'chord') notes = makeChord(tonic, quality).pcs;
    else return;
    const base = 52 + mod12(notes[0] - 52);
    const up = notes.map(p => base + mod12(p - notes[0]));
    playSequence([...up, base + 12].map(m => ({ midi: m, beats: 0.5 })), { bpm: 120 });
  };

  return (
    <>
      <Card className="mt-4 space-y-4">
        <Segmented value={what} onChange={setWhat} options={[{ value: 'scale', label: 'A scale' }, { value: 'chord', label: 'A chord' }, { value: 'all', label: 'All notes' }]} />
        <div>
          <Label>Home note</Label>
          <PillRow>
            {Array.from({ length: 12 }, (_, p) => {
              const t = makeKey(p, MINORISH.has(scaleId) && what === 'scale' ? 'minor' : 'major', p === pc && alt).tonic;
              return <Pill key={p} on={pc === p} onClick={() => { setPc(p); setAlt(false); }}>{noteName(t)}</Pill>;
            })}
          </PillRow>
          {canFlip && what !== 'all' && (
            <button className="mt-2 rounded-pill border border-line bg-tile px-3 py-1 text-meta font-bold text-ink" onClick={() => setAlt(a => !a)}>
              Spell it as {noteName(altTonic)}
            </button>
          )}
        </div>
        {what === 'scale' && (
          <Select label="Scale" value={scaleId} onChange={setScaleId}>
            {SCALE_ORDER.map(id => <option key={id} value={id}>{SCALES[id].name} · {SCALES[id].kid}</option>)}
          </Select>
        )}
        {what === 'chord' && (
          <div>
            <Label>Kind of chord</Label>
            <PillRow>{QUALITY_ORDER.map(q => <Pill key={q} pastel on={quality === q} onClick={() => setQuality(q)}>{QUALITIES[q].name}</Pill>)}</PillRow>
          </div>
        )}
        <Choice label="Dots show" value={labels} onChange={setLabels} options={[
          { value: 'names', label: 'Note names' }, ...(what !== 'all' ? [{ value: 'numbers', label: 'Numbers (1, 3, 5…)' }] : []), { value: 'off', label: 'Nothing' },
        ]} />
      </Card>

      <Panel className="mt-4 flex flex-wrap items-center justify-between gap-2">
        <span className="text-row-title">{notesText}</span>
        {what !== 'all' && <SecButton onClick={hear}><Volume2 size={16} /> Hear it</SecButton>}
      </Panel>

      <Card className="mt-3 px-2 py-3 sm:px-4">
        <Fretboard marks={marks} frets={range.frets} from={range.from} capo={capo} ariaLabel={`Neck showing ${notesText}`} />
        <p className="mt-2 px-2 text-meta text-sub">Black dot = home note. The top line is the thin string. Swipe to see more frets.</p>
      </Card>

      <Card className="mt-3 space-y-4">
        <Choice label="Part of the neck" value={area} onChange={setArea} options={[
          { value: 'all', label: 'All of it' }, { value: '0', label: 'Frets 0–4' }, { value: '3', label: '3–7' }, { value: '5', label: '5–9' }, { value: '7', label: '7–11' }, { value: '9', label: '9–13' }, { value: '12', label: '12–16' },
        ]} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Select label="Tuning" value={settings.tuning} onChange={v => set('tuning', v)}>
            {Object.entries(TUNINGS).map(([id, t]) => <option key={id} value={id}>{t.name}</option>)}
          </Select>
          <Stepper label="Capo on fret" value={capo} onChange={setCapo} min={0} max={9} />
        </div>
      </Card>
    </>
  );
}
