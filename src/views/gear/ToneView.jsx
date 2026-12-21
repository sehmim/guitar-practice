import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Check, Wand2, Bookmark, Wrench, Sparkles } from 'lucide-react';
import { AMP_KNOBS } from '../../lib/audio/fx';
import { AMP_KNOB_INFO, RECIPES, FIXES, DIAL_STEPS, GOLDEN_RULES, PEDALS } from '../../lib/gear/catalog';
import { markBlockDone } from '../../lib/practice/store';
import { useSettings } from '../../lib/settings';
import { Card, Panel, Button, SecButton, Pill, PillRow, Section, Segmented, Steps, Badge, cx } from '../../components/ui';
import Knob, { clockName } from '../../components/Knob';
import { useRig, Player } from './gearKit';

const NONE = {};
const START = { gain: 5, bass: 5, mid: 5, treble: 5, presence: 5, reverb: 2, volume: 5 };
const clamp = v => Math.max(0, Math.min(10, Math.round(v * 2) / 2));
const DIRT = [{ v: 2, label: 'Clean' }, { v: 5.5, label: 'A little crunchy' }, { v: 8.5, label: 'Heavy' }];
const BANDS = [
  { id: 'low', label: 'Boom', sub: 'low', from: 70, to: 250 },
  { id: 'mid', label: 'Body', sub: 'middle', from: 250, to: 2000 },
  { id: 'high', label: 'Sparkle', sub: 'high', from: 2000, to: 6500 },
];

/** Three bars that show how much boom, body and sparkle the sound has right now. */
function SoundMeter({ peek, running }) {
  const bars = useRef([]);
  useEffect(() => {
    const r = peek();
    if (!running || !r) { bars.current.forEach(b => b && (b.style.transform = 'scaleX(0)')); return; }
    const an = r.analyser;
    const data = new Float32Array(an.frequencyBinCount);
    const hz = r.ctx.sampleRate / an.fftSize;
    const smooth = [0, 0, 0];
    let raf;
    const loop = () => {
      raf = requestAnimationFrame(loop);
      an.getFloatFrequencyData(data);
      BANDS.forEach((b, i) => {
        const a = Math.max(1, Math.floor(b.from / hz)), z = Math.min(data.length - 1, Math.ceil(b.to / hz));
        let sum = 0;
        for (let j = a; j <= z; j++) sum += Math.pow(10, data[j] / 10);
        const dB = 10 * Math.log10(sum / (z - a + 1) + 1e-12);
        const level = Math.max(0, Math.min(1, (dB + 95) / 65));
        smooth[i] = smooth[i] * 0.8 + level * 0.2;
        if (bars.current[i]) bars.current[i].style.transform = `scaleX(${smooth[i].toFixed(3)})`;
      });
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, [peek, running]);
  return (
    <div className="space-y-2" aria-hidden>
      {BANDS.map((b, i) => (
        <div key={b.id} className="flex items-center gap-3">
          <span className="w-20 flex-none text-right leading-tight"><span className="block text-pill text-ink">{b.label}</span><span className="block text-badge text-sub">{b.sub}</span></span>
          <span className="h-4 flex-1 overflow-hidden rounded-pill bg-fill">
            <span ref={el => (bars.current[i] = el)} className="block h-full origin-left rounded-pill bg-[var(--pm)]" style={{ transform: 'scaleX(0)' }} />
          </span>
        </div>
      ))}
    </div>
  );
}

export default function ToneView() {
  const { settings } = useSettings();
  const rig = useRig(START);
  const [amp, setAmp] = useState(START);
  const [pick, setPick] = useState('chug');
  const [last, setLast] = useState('gain');
  const [step, setStep] = useState(null);
  const [recipeId, setRecipeId] = useState(null);
  const [fixMsg, setFixMsg] = useState(null);
  const [saved, setSaved] = useState(null);
  const [hear, setHear] = useState('now');
  const recipe = RECIPES.find(r => r.id === recipeId);
  const useSaved = hear === 'saved' && saved;
  const heardAmp = useSaved ? saved.amp : amp;
  const heardPedals = useSaved ? saved.pedals : recipe?.pedals || NONE;

  // Amp knobs → the rig.
  useEffect(() => {
    const r = rig.peek();
    if (r && rig.source) AMP_KNOBS.forEach(k => r.amp.set(k, heardAmp[k]));
  }, [heardAmp, rig.source]); // eslint-disable-line react-hooks/exhaustive-deps

  // A recipe's pedals → the rig.
  useEffect(() => {
    const r = rig.peek();
    if (!r || !rig.source) return;
    const ids = Object.keys(heardPedals);
    r.setBoard(ids, Object.fromEntries(ids.map(id => [id, true])), heardPedals);
    ids.forEach(id => Object.entries(heardPedals[id]).forEach(([k, v]) => r.setPedal(id, k, v)));
  }, [heardPedals, rig.source]); // eslint-disable-line react-hooks/exhaustive-deps

  const counted = useRef(false);
  const turn = (k, v) => {
    setAmp(a => ({ ...a, [k]: v }));
    setLast(k);
    setHear('now');
    if (!counted.current) { counted.current = true; markBlockDone('tone'); }
  };
  const lit = step != null ? DIAL_STEPS[step].knobs : [];
  const matched = recipe ? AMP_KNOBS.filter(k => Math.abs(amp[k] - recipe.amp[k]) <= 0.5).length : 0;
  const info = AMP_KNOB_INFO[last];

  const chooseRecipe = r => {
    if (recipeId === r.id) { setRecipeId(null); return; }
    setRecipeId(r.id);
    setPick(r.riff);
    if (rig.source && rig.source !== 'guitar') rig.play(r.riff);
  };
  const fix = f => {
    setAmp(a => {
      const next = { ...a };
      Object.entries(f.change).forEach(([k, d]) => { next[k] = clamp(a[k] + d); });
      return next;
    });
    setHear('now');
    setFixMsg(f.say);
  };

  return (
    <div className="mt-5 space-y-4">
      <Card>
        <Player rig={rig} pick={pick} setPick={setPick} label="Play through the amp" />

        <Panel className="mt-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-row-title">Your amp</span>
            {recipe && <Badge className="bg-surface">{matched} of 7 match</Badge>}
          </div>
          <div className="mt-3 grid grid-cols-4 gap-y-4 sm:grid-cols-7">
            {AMP_KNOBS.map(k => (
              <Knob key={k} label={AMP_KNOB_INFO[k].label} value={amp[k]} onChange={v => turn(k, v)} size={60}
                ghost={recipe ? recipe.amp[k] : undefined} highlight={lit.includes(k)} />
            ))}
          </div>
        </Panel>

        <p className="mt-3 min-h-[44px] px-1 text-copy text-body" aria-live="polite">
          <b className="text-ink">{info.label}</b> is at {clockName(amp[last]).toLowerCase() === 'noon' ? 'noon' : clockName(amp[last])}. {info.kid} {info.tooMuch}
        </p>

        <div className="mt-2">
          <SoundMeter peek={rig.peek} running={!!rig.source} />
          {!rig.source && <p className="mt-2 px-1 text-meta text-sub">Press Play to see the sound bars move.</p>}
        </div>
      </Card>

      <Section title="Dial it in, step by step">
        {step == null ? (
          <Card>
            <p className="text-copy text-body">Six easy steps. One knob at a time. The knobs you need will light up.</p>
            <Button className="mt-3" size="sm" onClick={() => setStep(0)}>Start the steps</Button>
          </Card>
        ) : (
          <Card>
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 flex-none items-center justify-center rounded-pill bg-pf text-row-title text-pastel-ink">{step + 1}</span>
              <h3 className="text-row-title text-ink">{DIAL_STEPS[step].title}</h3>
              <span className="ml-auto text-meta text-sub">{step + 1} of {DIAL_STEPS.length}</span>
            </div>
            <p className="mt-2 text-copy text-body">{DIAL_STEPS[step].text}</p>
            {DIAL_STEPS[step].action === 'noon' && (
              <SecButton className="mt-3" onClick={() => { setAmp({ gain: 5, bass: 5, mid: 5, treble: 5, presence: 5, reverb: 5, volume: 5 }); setLast('gain'); }}>
                <Wand2 size={16} /> Put them all at noon
              </SecButton>
            )}
            {DIAL_STEPS[step].action === 'gain' && (
              <PillRow className="mt-3" label="How dirty?">
                {DIRT.map(d => <Pill key={d.label} on={amp.gain === d.v} onClick={() => turn('gain', d.v)}>{d.label}</Pill>)}
              </PillRow>
            )}
            <div className="mt-4 flex gap-2">
              <SecButton onClick={() => setStep(s => (s > 0 ? s - 1 : null))}><ChevronLeft size={16} /> Back</SecButton>
              {step < DIAL_STEPS.length - 1
                ? <Button size="sm" onClick={() => setStep(s => s + 1)}>Next <ChevronRight size={16} /></Button>
                : <Button size="sm" onClick={() => setStep(null)}><Check size={16} /> I made my sound!</Button>}
            </div>
          </Card>
        )}
        <Card className="mt-3">
          <p className="mb-2 flex items-center gap-2 text-row-title text-ink"><Sparkles size={16} /> Golden rules</p>
          <ul className="space-y-1.5">
            {GOLDEN_RULES.map(g => <li key={g} className="flex gap-2.5 text-copy text-body"><span className="mt-2 h-1.5 w-1.5 flex-none rounded-pill bg-[var(--pm)]" />{g}</li>)}
          </ul>
        </Card>
      </Section>

      <Section title="Sound recipes">
        <p className="-mt-1 mb-3 px-1 text-copy text-sub">Pick one. Yellow dots show where each knob should go. Turn the knobs to match!</p>
        <PillRow label="Sound recipes">
          {RECIPES.map(r => <Pill key={r.id} on={recipeId === r.id} onClick={() => chooseRecipe(r)}>{r.name}</Pill>)}
        </PillRow>
        {recipe && (
          <Card className="mt-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-row-title text-ink">{recipe.name}</h3>
                <p className="text-copy text-body">{recipe.kid}</p>
              </div>
              {matched === 7 && <Badge tone="mint"><Check size={12} strokeWidth={3} /> Matched!</Badge>}
            </div>
            <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-4">
              {AMP_KNOBS.map(k => (
                <div key={k} className={cx('flex justify-between gap-2 text-meta', Math.abs(amp[k] - recipe.amp[k]) <= 0.5 ? 'text-ink' : 'text-sub')}>
                  <span className="font-semibold">{AMP_KNOB_INFO[k].label}</span>
                  <span className="tabular-nums">{clockName(recipe.amp[k])}</span>
                </div>
              ))}
            </div>
            {Object.keys(recipe.pedals).length > 0 && (
              <p className="mt-3 text-meta text-sub">
                Pedals on: {Object.keys(recipe.pedals).map(id => PEDALS[id].name).join(' and ')}.
              </p>
            )}
            <SecButton className="mt-3" onClick={() => { setAmp({ ...recipe.amp }); setHear('now'); }}><Wand2 size={16} /> Show me</SecButton>
          </Card>
        )}
      </Section>

      <Section title="Fix my sound">
        <p className="-mt-1 mb-3 px-1 text-copy text-sub">Something sounds wrong? Tap what you hear.</p>
        <div className="flex flex-wrap gap-2">
          {FIXES.map(f => <SecButton key={f.id} onClick={() => fix(f)}><Wrench size={15} /> {f.label}</SecButton>)}
        </div>
        {fixMsg && <Panel className="mt-3 text-copy" aria-live="polite">{fixMsg}</Panel>}
      </Section>

      <Section title="Before and after">
        <Card>
          <p className="text-copy text-body">Save your sound. Change some knobs. Then flip back and forth. Which do you like?</p>
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <SecButton onClick={() => { setSaved({ amp: { ...amp }, pedals: recipe?.pedals || {} }); setHear('now'); }}>
              <Bookmark size={16} /> {saved ? 'Save again' : 'Save this sound'}
            </SecButton>
            {saved && (
              <Segmented value={hear} onChange={setHear} options={[{ value: 'saved', label: 'Saved' }, { value: 'now', label: 'Now' }]} />
            )}
          </div>
          {saved && hear === 'saved' && <p className="mt-2 px-1 text-meta text-sub">You are hearing your saved sound. Tap Now to hear the knobs again.</p>}
        </Card>
      </Section>

      <Section title="Your guitar has knobs too">
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            { t: 'Volume knob', d: 'Turn it down a bit. A crunchy amp gets cleaner. Turn it up for more crunch.' },
            { t: 'Tone knob', d: 'Turn it down for a softer, darker sound. Great for jazz and slow songs.' },
            { t: 'Pickup switch', d: 'Neck pickup = warm and round. Bridge pickup = bright and biting. Try both!' },
          ].map(c => (
            <Panel key={c.t}><p className="text-row-title">{c.t}</p><p className="mt-1 text-copy">{c.d}</p></Panel>
          ))}
        </div>
        <p className="mt-3 px-1 text-meta text-sub">Want pedals too? <Link to="/gear/board" className="font-bold text-ink underline">Build a board</Link>.</p>
      </Section>

      <Steps title="How to use the amp" defaultOpen={settings.showHelp} steps={[
        'Press Play. You hear a guitar through the amp.',
        'Turn a knob: drag up or down, or tap its left or right side.',
        'Read the words under the amp. They say what that knob does.',
        'Watch the bars. Bass moves Boom. Treble moves Sparkle.',
      ]} />
    </div>
  );
}
