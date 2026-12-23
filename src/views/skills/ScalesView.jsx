import { useMemo, useState } from 'react';
import { SCALES, SCALE_ORDER, makeKey } from '../../lib/theory/scales';
import { noteName, mod12 } from '../../lib/theory/notes';
import { scaleShape, shapeCount, applyPattern, applyTechnique, PATTERNS } from '../../lib/guitar/exercises';
import { useSettings } from '../../lib/settings';
import Fretboard from '../../components/Fretboard';
import { Card, Pill, PillRow, Label, Select, Choice, Steps } from '../../components/ui';
import { tuningOf } from '../neck/neckUtil';
import Runner from './Runner';

const MINORISH = new Set(['minor', 'minorPentatonic', 'blues', 'dorian', 'phrygian', 'locrian', 'harmonicMinor', 'melodicMinor']);
const HOW = [
  { value: 'pick', label: 'Pick every note' },
  { value: 'legato', label: 'Legato (pick once per string)' },
  { value: 'alternate', label: 'Down-up picking' },
];
const SUB = { straight: 2, threes: 3, fours: 4, thirds: 2 };

export default function ScalesView() {
  const { settings } = useSettings();
  const tuning = tuningOf(settings);
  const [pc, setPc] = useState(9);
  const [scaleId, setScaleId] = useState('minorPentatonic');
  const [pos, setPos] = useState(0);
  const [pattern, setPattern] = useState('straight');
  const [how, setHow] = useState('pick');

  const mode = MINORISH.has(scaleId) ? 'minor' : 'major';
  const nameOf = p => noteName(makeKey(p, mode).tonic);
  const count = shapeCount(scaleId);
  const shapePos = Math.min(pos, count - 1);
  const shape = useMemo(() => scaleShape(pc, scaleId, tuning, { position: shapePos }), [pc, scaleId, tuning, shapePos]);
  const notes = useMemo(() => applyTechnique(applyPattern(shape, pattern), how), [shape, pattern, how]);

  // Every note of the scale on the neck, with this shape on top, to show how shapes join up.
  const semis = SCALES[scaleId].semis;
  const inShape = new Set(shape.map(x => `${x.s}:${x.f}`));
  const overview = [];
  for (let s = 0; s < 6; s++) {
    for (let f = 0; f <= 15; f++) {
      const semi = mod12(tuning[s] + f - pc);
      if (!semis.includes(semi)) continue;
      const own = inShape.has(`${s}:${f}`);
      overview.push({ s, f, label: semi === 0 ? '1' : null, kind: own ? (semi === 0 ? 'root' : 'tone') : 'dim' });
    }
  }
  const scaleName = `${nameOf(pc)} ${SCALES[scaleId].name.toLowerCase()}`;

  return (
    <div className="mt-5 space-y-4">
      <Steps defaultOpen={settings.showHelp} steps={[
        'Pick a home note and a scale.',
        'Learn one shape at a time. Shape 1 starts on the home note.',
        'Play it at your pace. The app listens and lights up the next note.',
        'Then turn on the click. Start slow. Speed up when it sounds clean.',
        'The shapes join like puzzle pieces. Learn them all and you can play all over the neck!',
      ]} />

      <Card className="space-y-4">
        <div>
          <Label>Home note</Label>
          <PillRow label="Home note">
            {Array.from({ length: 12 }, (_, p) => (
              <Pill key={p} on={pc === p} onClick={() => setPc(p)}>{nameOf(p)}</Pill>
            ))}
          </PillRow>
        </div>
        <Select label="Scale" value={scaleId} onChange={v => { setScaleId(v); setPos(0); }}>
          {SCALE_ORDER.map(id => <option key={id} value={id}>{SCALES[id].name} · {SCALES[id].kid}</option>)}
        </Select>
        <div>
          <Label>Shape</Label>
          <PillRow label="Shape">
            {Array.from({ length: count }, (_, i) => (
              <Pill key={i} on={shapePos === i} onClick={() => setPos(i)}>Shape {i + 1}</Pill>
            ))}
          </PillRow>
        </div>
        <Choice label="Pattern" value={pattern} onChange={setPattern} options={Object.entries(PATTERNS).map(([v, p]) => ({ value: v, label: p.name }))} />
        <p className="-mt-2 px-1 text-meta text-sub">{PATTERNS[pattern].kid}</p>
        <Choice label="How to play it" value={how} onChange={setHow} options={HOW} />
      </Card>

      <Card>
        <p className="px-1 text-row-title text-ink">{scaleName}: where shape {shapePos + 1} lives</p>
        <p className="px-1 text-meta text-sub">Colored dots are this shape. Empty circles are the same scale in other shapes.</p>
        <div className="mt-2"><Fretboard marks={overview} frets={15} compact ariaLabel={`${scaleName} on the whole neck`} /></div>
      </Card>

      <Runner key={`${pc}:${scaleId}:${shapePos}:${pattern}:${how}`} notes={notes} isScale
        recordKey={`scale:${scaleId}:${shapePos}:${pattern}:${how}`}
        name={`${scaleName}, shape ${shapePos + 1}, ${PATTERNS[pattern].name.toLowerCase()}`}
        blockId="scales" defaultSub={SUB[pattern]} defaultBpm={60} />
    </div>
  );
}
