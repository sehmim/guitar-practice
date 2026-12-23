import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Check, ChevronRight, Share2, Flame, Guitar, Grid3x3, Ear, Drum, Cable, Gauge, Dumbbell, Footprints, Waves, Link as LinkIcon, X } from 'lucide-react';
import { useStore, today, markBlockDone, streak } from '../lib/practice/store';
import { buildRoutine, encodeRoutine, decodeRoutine } from '../lib/practice/routine';
import { dueCount } from '../lib/practice/srs';
import { Page, Title, Mk, Lead, Card, Panel, Segmented, Section, SecButton, Button, Tile, Badge } from '../components/ui';

const AREA_ICON = { gear: Cable, neck: Grid3x3, ears: Ear, chords: Guitar, beat: Drum, skills: Dumbbell };

const CORNERS = [
  { to: '/chords/play', icon: Guitar, tone: 'lilac', title: 'Chords', text: 'Play chords by number. Learn shapes. Switch fast.' },
  { to: '/neck/look', icon: Grid3x3, tone: 'sky', title: 'Neck', text: 'Find every note on the guitar.' },
  { to: '/ears/home', icon: Ear, tone: 'pink', title: 'Ears', text: 'Hear a note. Know its number.' },
  { to: '/skills/scales', icon: Footprints, tone: 'coral', title: 'Scales', text: 'Learn scale shapes. Play them up and down.' },
  { to: '/skills/legato', icon: Waves, tone: 'coral', title: 'Finger skills', text: 'Hammer-ons, pull-offs, picking and bends.' },
  { to: '/beat/click', icon: Drum, tone: 'orange', title: 'Beat', text: 'Play on time with the click.' },
  { to: '/gear/tuner', icon: Gauge, tone: 'yellow', title: 'Tuner', text: 'Get your strings in tune.' },
  { to: '/gear/pedals', icon: Cable, tone: 'yellow', title: 'Pedals and tone', text: 'What pedals do. How to set your amp.' },
];

export default function TodayView() {
  const store = useStore();
  const loc = useLocation();
  const nav = useNavigate();
  const [minutes, setMinutes] = useState(10);
  const [copied, setCopied] = useState(false);
  const shared = useMemo(() => {
    const m = loc.hash.match(/r=([A-Za-z0-9_-]+)/);
    return m ? decodeRoutine(m[1]) : null;
  }, [loc.hash]);
  const [useShared, setUseShared] = useState(!!shared);
  useEffect(() => setUseShared(!!shared), [shared]);

  const plan = useShared && shared ? shared.blocks : buildRoutine(minutes, store.items);
  const day = store.days[today()] || { minutes: 0, done: [] };
  const done = new Set(day.done);
  const doneCount = plan.filter(b => done.has(b.id)).length;
  const days = streak(store.days, store.log);
  const due = dueCount(Object.keys(store.items), store.items);
  const hour = new Date().getHours();
  const hello = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  const share = async () => {
    const url = `${location.origin}/#r=${encodeRoutine({ name: `${minutes}-minute plan`, blocks: plan })}`;
    try { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { window.prompt('Copy this link', url); }
  };

  return (
    <Page tone="grey">
      <Title size="hello">{hello}. Let’s <Mk>play.</Mk></Title>
      <Lead>A little practice every day beats a lot once a week.</Lead>

      <div className="mt-5 grid grid-cols-3 gap-3">
        <Card className="text-center"><div className="flex items-center justify-center gap-1 text-title text-ink"><Flame size={24} />{days}</div><div className="text-meta text-sub">{days === 1 ? 'day' : 'days'} in a row</div></Card>
        <Card className="text-center"><div className="text-title tabular-nums text-ink">{Math.round(day.minutes)}</div><div className="text-meta text-sub">minutes today</div></Card>
        <Card className="text-center"><div className="text-title tabular-nums text-ink">{due}</div><div className="text-meta text-sub">to review</div></Card>
      </div>

      <Section
        title={<>Today’s <span className="mkt">plan</span></>}
        right={!useShared && <Segmented value={minutes} onChange={setMinutes} options={[10, 20, 30].map(m => ({ value: m, label: `${m} min` }))} />}
      >
        {useShared && shared && (
          <Panel className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-row-title"><LinkIcon size={16} /> Someone sent you “{shared.name}”</span>
            <SecButton onClick={() => { setUseShared(false); nav('/', { replace: true }); }}><X size={16} /> Use my own plan</SecButton>
          </Panel>
        )}
        <Card className="p-2">
          <ol>
            {plan.map((b, i) => {
              const Icon = AREA_ICON[b.area];
              const isDone = done.has(b.id);
              return (
                <li key={b.id + i} className={i ? 'border-t border-line' : ''}>
                  <div className="flex items-center gap-3 px-2 py-2.5">
                    <button onClick={() => markBlockDone(b.id, !isDone)} aria-label={isDone ? `Mark ${b.title} not done` : `Mark ${b.title} done`}
                      className={`flex h-9 w-9 flex-none items-center justify-center rounded-pill border-2 ${isDone ? 'border-mint bg-mint text-pastel-ink' : 'border-ring'}`}>
                      {isDone && <Check size={18} strokeWidth={3} />}
                    </button>
                    <Link to={b.to} className="flex min-w-0 flex-1 items-center gap-3">
                      <Tile icon={Icon} tone={b.color} size={40} />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2">
                          <span className={`text-row-title ${isDone ? 'text-sub line-through' : 'text-ink'}`}>{b.title}</span>
                          {b.focus && <Badge tone="yellow">Focus</Badge>}
                        </span>
                        <span className="block truncate text-meta text-sub">{b.what}</span>
                      </span>
                      <span className="flex-none text-pill text-sub">{b.minutes} min</span>
                      <ChevronRight size={18} className="flex-none text-sub" />
                    </Link>
                  </div>
                </li>
              );
            })}
          </ol>
        </Card>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 px-1">
          <span className="text-meta text-sub">{doneCount} of {plan.length} done{doneCount === plan.length ? '. Amazing!' : ''}</span>
          {!useShared && <SecButton onClick={share}><Share2 size={16} /> {copied ? 'Link copied!' : 'Share this plan'}</SecButton>}
        </div>
      </Section>

      <Section title="Explore">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {CORNERS.map(c => (
            <Link key={c.to} to={c.to} className={`t-${c.tone} group rounded-panel bg-pf p-4 text-pastel-ink transition hover:-translate-y-0.5 dark:border dark:border-edge dark:bg-glass dark:text-ink`}>
              <span className="flex h-10 w-10 items-center justify-center rounded-icon bg-surface text-pastel-ink dark:bg-pf"><c.icon size={20} /></span>
              <span className="mt-3 block text-row-title">{c.title}</span>
              <span className="mt-0.5 block text-meta opacity-80">{c.text}</span>
            </Link>
          ))}
        </div>
      </Section>

      <Section>
        <Card className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-copy text-body">Teachers: make a plan, then share the link. No sign-up needed.</span>
          <Button size="sm" onClick={share}><Share2 size={16} /> {copied ? 'Copied!' : 'Copy plan link'}</Button>
        </Card>
      </Section>
    </Page>
  );
}

