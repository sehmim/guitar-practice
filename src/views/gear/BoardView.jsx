import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Guitar, Speaker, Ear, ArrowUp, ArrowDown, X, Plus, Wand2, Shuffle, Footprints, ChevronLeft, ChevronRight, Check, Lightbulb } from 'lucide-react';
import { PEDALS, PEDAL_ORDER, BOARDS, ORDER_RULES, defaultKnobs, orderTip, sortBoard } from '../../lib/gear/catalog';
import { Card, Panel, Button, SecButton, Pill, PillRow, Section, Label, Tile, Steps, cx } from '../../components/ui';
import Knob from '../../components/Knob';
import { useSettings } from '../../lib/settings';
import { useRig, Player, PedalArt, Cable, MiniSwitch, CLEAN_AMP } from './gearKit';

const MAX = 8;
const onMap = ids => Object.fromEntries(ids.map(id => [id, true]));

function shuffled(list) {
  if (list.length < 2) return list;
  let out;
  do {
    out = [...list];
    for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  } while (out.join() === list.join());
  return out;
}

/** The step-by-step guide that sits inside the box the sound has reached. */
function FollowBox({ text, k, last, setFollow, extra }) {
  return (
    <div className="border-t border-line px-3 pb-3 pt-3">
      <p className="text-copy text-body">{text}</p>
      {extra}
      <div className="mt-3 flex gap-2">
        <SecButton onClick={() => setFollow(k - 1)} disabled={k === 0}><ChevronLeft size={16} /> Back</SecButton>
        {k < last
          ? <Button size="sm" onClick={() => setFollow(k + 1)}>Next <ChevronRight size={16} /></Button>
          : <Button size="sm" onClick={() => setFollow(null)}><Check size={16} /> Done</Button>}
      </div>
    </div>
  );
}

function Box({ id, hl, children, className }) {
  return (
    <div id={id} className={cx('scroll-mt-24 rounded-card border bg-glass shadow-shade backdrop-blur-glass transition', hl ? 'border-accent ring-2 ring-accent' : 'border-edge', className)}>
      {children}
    </div>
  );
}

export default function BoardView() {
  const { settings } = useSettings();
  const rig = useRig(CLEAN_AMP);
  const first = BOARDS[0];
  const [boardId, setBoardId] = useState(first.id);
  const [order, setOrder] = useState(first.pedals);
  const [on, setOn] = useState(onMap(first.on));
  const [vals, setVals] = useState(() => Object.fromEntries(PEDAL_ORDER.map(id => [id, defaultKnobs(id)])));
  const [open, setOpen] = useState(null);
  const [follow, setFollow] = useState(null);
  const [pick, setPick] = useState(first.riff);
  const [msg, setMsg] = useState(null);

  const n = order.length;
  const last = n + 2; // guitar, pedals…, amp, ears
  const active = useMemo(() => (follow == null ? order : order.slice(0, Math.min(follow, n))), [follow, order, n]);
  const tip = orderTip(order);

  // Send the sound through the pedals that are on, in this order.
  useEffect(() => {
    const r = rig.peek();
    if (!r || !rig.source) return;
    r.setBoard(active, on, vals);
    active.forEach(id => Object.entries(vals[id]).forEach(([k, v]) => r.setPedal(id, k, v)));
  }, [active, on, rig.source]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (follow == null) return;
    document.getElementById(`chain-${follow}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [follow]);

  const edit = (next, say = null) => { setOrder(next); setBoardId(null); setMsg(say); };
  const move = (i, d) => {
    const j = i + d;
    if (j < 0 || j >= n) return;
    const o = [...order];
    [o[i], o[j]] = [o[j], o[i]];
    edit(o);
  };
  const turn = (id, k, v) => {
    setVals(all => ({ ...all, [id]: { ...all[id], [k]: v } }));
    rig.peek()?.setPedal(id, k, v);
  };
  const loadBoard = b => {
    setBoardId(b.id); setOrder(b.pedals); setOn(onMap(b.on)); setOpen(null); setFollow(null);
    setPick(b.riff);
    setMsg(b.wrong ? 'Uh oh! This board is in a funny order. Press Play and listen. Then tap “Sort my board”.' : null);
    if (rig.source && rig.source !== 'guitar') rig.play(b.riff);
  };
  const sort = () => {
    const s = sortBoard(order);
    edit(s, s.join() === order.join() ? 'It is already in a good order!' : 'Sorted! Now it is in the usual order. Listen again.');
  };

  const followText = k => {
    if (k === 0) return 'You pluck a string. Your guitar makes a small, plain sound. It goes into the cable.';
    if (k <= n) {
      const p = PEDALS[order[k - 1]];
      return on[order[k - 1]] ? `The sound goes into the ${p.name}. ${p.listen} Then it goes on to the next box.` : 'This pedal is off, so the sound skips right past it.';
    }
    if (k === n + 1) return 'The amp makes the sound big and loud. Its knobs shape the sound even more.';
    return 'The speaker pushes the air. The air wiggles into your ears. That is sound!';
  };
  const live = k => !!rig.source && (follow == null || k < follow);
  const dim = k => follow != null && k >= follow;
  const fb = k => follow === k && <FollowBox text={followText(k)} k={k} last={last} setFollow={setFollow} extra={k === n + 1 && (
    <Link to="/gear/tone" className="mt-2 inline-block text-meta font-bold text-ink underline">See the amp knobs</Link>
  )} />;

  return (
    <div className="mt-5 space-y-4">
      <Card>
        <Label>Pick a board</Label>
        <PillRow label="Ready-made boards">
          {BOARDS.map(b => <Pill key={b.id} on={boardId === b.id} onClick={() => loadBoard(b)}>{b.name}</Pill>)}
        </PillRow>
        <div className="mt-4"><Player rig={rig} pick={pick} setPick={setPick} label="Play through my board" /></div>
        <div className="mt-3 flex flex-wrap gap-2">
          <SecButton onClick={sort}><Wand2 size={16} /> Sort my board</SecButton>
          <SecButton onClick={() => edit(shuffled(order), 'All mixed up! Can you fix it? Move pedals up and down.')}><Shuffle size={16} /> Mix it up</SecButton>
          <SecButton active={follow != null} onClick={() => setFollow(f => (f == null ? 0 : null))}><Footprints size={16} /> Follow the sound</SecButton>
        </div>
        <div className={cx('mt-4 flex items-start gap-2.5 rounded-inset p-3 text-copy', tip.ok ? 'bg-[#CEF2E2] text-pastel-ink' : 'bg-pf text-pastel-ink')} aria-live="polite">
          {tip.ok ? <Check size={18} className="mt-0.5 flex-none" strokeWidth={3} /> : <Lightbulb size={18} className="mt-0.5 flex-none" />}
          <span>{msg ? <><b>{msg}</b><br /></> : null}{tip.text}</span>
        </div>
      </Card>

      <Section title="Your board" right={<span className="text-meta text-sub">Sound goes top to bottom</span>}>
        <div className="flex flex-col">
          <Box id="chain-0" hl={follow === 0}>
            <div className="flex items-center gap-3 p-3">
              <span className="flex w-12 justify-center"><Tile icon={Guitar} tone="yellow" /></span>
              <span><span className="block text-row-title text-ink">Your guitar</span><span className="block text-meta text-sub">Makes the sound</span></span>
            </div>
            {fb(0)}
          </Box>

          {order.map((id, i) => {
            const p = PEDALS[id];
            const k = i + 1;
            const isOpen = open === id;
            return (
              <div key={id} className="flex flex-col">
                <span className="ml-3 flex w-12 justify-center"><Cable vertical live={live(i)} dim={dim(i)} /></span>
                <Box id={`chain-${k}`} hl={follow === k} className={cx(!on[id] && 'opacity-70')}>
                  <div className="flex items-center gap-3 p-3">
                    <button className="flex min-h-[48px] min-w-0 flex-1 items-center gap-3 text-left" onClick={() => setOpen(isOpen ? null : id)} aria-expanded={isOpen}>
                      <span className="flex w-12 justify-center"><PedalArt id={id} on={!!on[id]} size={50} /></span>
                      <span className="min-w-0">
                        <span className="block text-row-title text-ink">{k}. {p.name}</span>
                        <span className="line-clamp-2 text-meta text-sub">{on[id] ? p.kid : 'Off. The sound skips it.'}</span>
                      </span>
                    </button>
                    <MiniSwitch on={!!on[id]} onClick={() => setOn(o => ({ ...o, [id]: !o[id] }))} label={`${p.name} ${on[id] ? 'on' : 'off'}`} />
                  </div>
                  {isOpen && follow == null && (
                    <div className="border-t border-line p-3">
                      <div className="flex flex-wrap gap-2">
                        <SecButton onClick={() => move(i, -1)} disabled={i === 0}><ArrowUp size={16} /> Move up</SecButton>
                        <SecButton onClick={() => move(i, 1)} disabled={i === n - 1}><ArrowDown size={16} /> Move down</SecButton>
                        <SecButton onClick={() => { edit(order.filter(x => x !== id)); setOpen(null); }}><X size={16} /> Take off</SecButton>
                      </div>
                      {p.knobs.length > 0 && (
                        <div className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-3">
                          {p.knobs.map(kn => <Knob key={kn.id} label={kn.label} value={vals[id][kn.id]} onChange={v => turn(id, kn.id, v)} size={56} />)}
                        </div>
                      )}
                    </div>
                  )}
                  {fb(k)}
                </Box>
              </div>
            );
          })}

          <span className="ml-3 flex w-12 justify-center"><Cable vertical live={live(n)} dim={dim(n)} /></span>
          <Box id={`chain-${n + 1}`} hl={follow === n + 1}>
            <div className="flex items-center gap-3 p-3">
              <span className="flex w-12 justify-center"><Tile icon={Speaker} tone="yellow" /></span>
              <span><span className="block text-row-title text-ink">The amp</span><span className="block text-meta text-sub">Makes it big and loud</span></span>
            </div>
            {fb(n + 1)}
          </Box>
          <span className="ml-3 flex w-12 justify-center"><Cable vertical live={live(n + 1)} dim={dim(n + 1)} /></span>
          <Box id={`chain-${n + 2}`} hl={follow === n + 2}>
            <div className="flex items-center gap-3 p-3">
              <span className="flex w-12 justify-center"><Tile icon={Ear} tone="yellow" /></span>
              <span><span className="block text-row-title text-ink">Your ears</span><span className="block text-meta text-sub">The end of the trip</span></span>
            </div>
            {fb(n + 2)}
          </Box>
        </div>
        {follow == null && <p className="mt-2 px-1 text-meta text-sub">Tap a pedal to move it, take it off, or turn its knobs.</p>}
      </Section>

      <Section title="Add a pedal">
        {n >= MAX ? <p className="px-1 text-meta text-sub">Your board is full. Take one off to add another.</p> : (
          <PillRow label="Add a pedal">
            {PEDAL_ORDER.filter(id => !order.includes(id)).map(id => (
              <Pill key={id} pastel onClick={() => { edit([...order, id], `${PEDALS[id].name} is at the bottom. Where should it go?`); setOn(o => ({ ...o, [id]: true })); }}>
                <Plus size={15} /> {PEDALS[id].name}
              </Pill>
            ))}
          </PillRow>
        )}
      </Section>

      <Section title="Which order?">
        <Card>
          <ol className="space-y-3">
            {ORDER_RULES.map((r, i) => (
              <li key={r.title} className="flex gap-3">
                <span className="flex h-7 w-7 flex-none items-center justify-center rounded-pill bg-pf text-badge text-pastel-ink">{i + 1}</span>
                <span><span className="block text-row-title text-ink">{r.title}</span><span className="block text-copy text-body">{r.text}</span></span>
              </li>
            ))}
          </ol>
        </Card>
        <Panel className="mt-3">
          <p className="text-row-title">Try this!</p>
          <p className="mt-1 text-copy">Load the wrong-way board. Press Play. Then tap Sort. Hear the echoes go from messy to clean.</p>
          <Button size="sm" className="mt-3" onClick={() => loadBoard(BOARDS.find(b => b.wrong))}>Load the wrong-way board</Button>
        </Panel>
      </Section>

      <Steps title="How to build a board" defaultOpen={settings.showHelp} steps={[
        'Pick a board, or add pedals one by one.',
        'Press Play. The moving lines show the sound going down the cables.',
        'Tap the round switch to turn a pedal on or off.',
        'Tap a pedal to move it up or down. Listen to the change.',
        'Tap “Follow the sound” to see each step. You hear the sound grow as it goes.',
      ]} />
    </div>
  );
}
