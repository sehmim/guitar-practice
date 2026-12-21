import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Ear, MapPin, ArrowRight } from 'lucide-react';
import { PEDALS, PEDAL_ORDER, FAMILIES, defaultKnobs } from '../../lib/gear/catalog';
import { Card, Panel, Badge, Pill, PillRow, Section, Steps, cx } from '../../components/ui';
import Knob from '../../components/Knob';
import { useSettings } from '../../lib/settings';
import { useRig, Player, PedalArt, Footswitch, CLEAN_AMP } from './gearKit';

const where = rank => (rank <= 2 ? 'near the start of the board' : rank <= 7 ? 'in the middle of the board' : 'near the end of the board');

export default function PedalsView() {
  const { settings } = useSettings();
  const rig = useRig(CLEAN_AMP);
  const [family, setFamily] = useState('all');
  const [sel, setSel] = useState('overdrive');
  const [isOn, setIsOn] = useState(true);
  const [vals, setVals] = useState(() => Object.fromEntries(PEDAL_ORDER.map(id => [id, defaultKnobs(id)])));
  const [pick, setPick] = useState(PEDALS.overdrive.riff);
  const top = useRef(null);
  const p = PEDALS[sel];
  const fam = FAMILIES[p.family];

  // Keep the sound in step with the page.
  useEffect(() => {
    const r = rig.peek();
    if (!r || !rig.source) return;
    r.setBoard([sel], { [sel]: isOn }, { [sel]: vals[sel] });
    Object.entries(vals[sel]).forEach(([k, v]) => r.setPedal(sel, k, v));
  }, [sel, isOn, rig.source]); // eslint-disable-line react-hooks/exhaustive-deps

  const turn = (k, v) => {
    setVals(all => ({ ...all, [sel]: { ...all[sel], [k]: v } }));
    rig.peek()?.setPedal(sel, k, v);
  };

  const choose = id => {
    setSel(id);
    setIsOn(true);
    const riff = PEDALS[id].riff;
    setPick(riff);
    if (rig.source && rig.source !== 'guitar') rig.play(riff);
    top.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const list = PEDAL_ORDER.filter(id => family === 'all' || PEDALS[id].family === family);

  return (
    <div className="mt-5 space-y-4">
      <div ref={top} className="scroll-mt-20" />
      <Card>
        <div className="flex items-start gap-4">
          <PedalArt id={sel} on={isOn} size={92} />
          <div className="min-w-0 flex-1">
            <Badge tone={fam.tone}>{fam.name}</Badge>
            <h2 className="mt-1.5 text-title text-ink">{p.name}</h2>
            <p className="mt-1 text-copy text-body">{p.kid}</p>
          </div>
        </div>

        <ul className="mt-4 space-y-1.5">
          {p.what.map(w => (
            <li key={w} className="flex gap-2.5 text-copy text-body"><span className="mt-2 h-1.5 w-1.5 flex-none rounded-pill bg-[var(--pm)]" />{w}</li>
          ))}
        </ul>

        <Panel className="mt-4 flex items-start gap-2.5">
          <Ear size={18} className="mt-0.5 flex-none" />
          <p className="text-copy"><b>Listen for:</b> {p.listen}</p>
        </Panel>

        {p.knobs.length > 0 && (
          <div className="mt-4 flex flex-wrap justify-center gap-x-6 gap-y-3">
            {p.knobs.map(k => (
              <Knob key={k.id} label={k.label} value={vals[sel][k.id]} onChange={v => turn(k.id, v)} hint={k.kid} tone={fam.tone} />
            ))}
          </div>
        )}

        <div className="mt-5">
          <Player rig={rig} pick={pick} setPick={setPick} label={`Hear the ${p.name}`} />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Footswitch on={isOn} onClick={() => setIsOn(o => !o)} label={`${p.name} on or off`} />
          <p className="text-meta text-sub">Turn it on and off while it plays. Can you hear the change?</p>
        </div>

        <p className="mt-4 flex items-start gap-2 px-1 text-meta text-sub">
          <MapPin size={14} className="mt-0.5 flex-none" />
          <span>It usually goes {where(p.rank)}. <Link to="/gear/board" className="whitespace-nowrap font-bold text-ink underline">See the chain <ArrowRight size={13} className="inline" /></Link></span>
        </p>
      </Card>

      <Section title="All the pedals">
        <PillRow label="Pedal family">
          <Pill on={family === 'all'} onClick={() => setFamily('all')}>All</Pill>
          {Object.entries(FAMILIES).map(([id, f]) => (
            <Pill key={id} on={family === id} onClick={() => setFamily(id)}>{f.name}</Pill>
          ))}
        </PillRow>
        {family !== 'all' && <p className="mt-2 px-1 text-meta text-sub">{FAMILIES[family].kid}</p>}
        <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {list.map(id => {
            const q = PEDALS[id];
            return (
              <button key={id} onClick={() => choose(id)} aria-pressed={sel === id}
                className={cx('flex items-center gap-3 rounded-card border bg-glass p-3 text-left shadow-shade backdrop-blur-glass transition active:scale-[0.98]',
                  sel === id ? 'border-accent ring-1 ring-accent' : 'border-edge')}>
                <PedalArt id={id} on={sel === id ? isOn : false} size={52} />
                <span className="min-w-0">
                  <span className="block text-row-title text-ink">{q.name}</span>
                  <span className="line-clamp-2 text-meta text-sub">{q.kid}</span>
                </span>
              </button>
            );
          })}
        </div>
      </Section>

      <Steps title="How to try a pedal" defaultOpen={settings.showHelp} steps={[
        'Tap a pedal from the list.',
        'Press the Play button.',
        'Tap the switch to turn the pedal off and on. Listen!',
        'Turn the knobs. Drag up or down, or tap the sides.',
      ]} />
    </div>
  );
}
