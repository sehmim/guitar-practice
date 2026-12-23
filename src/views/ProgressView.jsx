import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { Flame, Clock, BookOpen, Star, Trash2, Download, Upload, ArrowRight, Trophy } from 'lucide-react';
import { useStore, today, streak, deleteSession, reloadStore } from '../lib/practice/store';
import { exportAll, importAll } from '../lib/storage';
import { useSettings } from '../lib/settings';
import { pcName, INTERVALS } from '../lib/theory/notes';
import { QUALITIES } from '../lib/theory/chords';
import { stringNumber } from '../lib/guitar/tuning';
import { Page, Title, Mk, Lead, Card, Section, Badge, SecButton, Empty, cx } from '../components/ui';

const AREAS = [
  { prefix: ['note:'], label: 'Notes on the neck', tone: 'sky', to: '/neck/find' },
  { prefix: ['deg:'], label: 'Hearing numbers', tone: 'pink', to: '/ears/home' },
  { prefix: ['int:'], label: 'Note jumps', tone: 'pink', to: '/ears/jumps' },
  { prefix: ['qual:'], label: 'Chord colors', tone: 'pink', to: '/ears/colors' },
  { prefix: ['path:'], label: 'Chord path', tone: 'pink', to: '/ears/path' },
  { prefix: ['num:', 'quiz:'], label: 'Chords by number', tone: 'lilac', to: '/chords/play' },
  { prefix: ['shape:'], label: 'Chord shapes', tone: 'lilac', to: '/chords/shapes' },
  { prefix: ['caged:'], label: 'CAGED shapes', tone: 'lilac', to: '/chords/caged' },
  { prefix: ['song:'], label: 'Song chords', tone: 'lilac', to: '/chords/songs' },
  { prefix: ['timing:'], label: 'On time', tone: 'orange', to: '/beat/timing' },
];
const AREA_TONE = { chords: 'lilac', neck: 'sky', ears: 'pink', beat: 'orange', gear: 'yellow', skills: 'coral' };
const DEG_ORDER = ['1', '♭2', '2', '♭3', '3', '4', '♯4', '♭5', '5', '♭6', '6', '♭7', '7'];

function tally(items, prefixes) {
  let seen = 0, right = 0;
  for (const [k, v] of Object.entries(items)) {
    if (prefixes.some(p => k.startsWith(p)) && v.seen) { seen += v.seen; right += v.right; }
  }
  return { seen, right, acc: seen ? right / seen : null };
}

/** 0 not tried, 1 needs work, 2 getting there, 3 got it */
const level = it => (!it || !it.seen ? 0 : it.right / it.seen < 0.5 ? 1 : it.right / it.seen < 0.8 ? 2 : 3);
const HEAT = [
  { bg: 'transparent', fg: 'var(--sub)', label: 'Not tried' },
  { bg: 'var(--heat-0)', fg: 'var(--heat-ink-1)', label: 'Needs work' },
  { bg: 'var(--heat-1)', fg: 'var(--heat-ink-1)', label: 'Getting there' },
  { bg: 'var(--heat-2)', fg: 'var(--heat-ink-2)', label: 'Got it' },
];

function HeatLegend() {
  return (
    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 px-1">
      {HEAT.map((h, i) => (
        <span key={h.label} className="flex items-center gap-1.5 text-meta text-sub">
          <span className={cx('h-3.5 w-3.5 rounded-[4px]', i === 0 && 'border border-dashed border-dash')} style={{ background: h.bg }} />
          {h.label}
        </span>
      ))}
    </div>
  );
}

function Chip({ label, sub, it, onClick, on }) {
  const lv = level(it);
  return (
    <button onClick={onClick} aria-pressed={on}
      className={cx('flex min-h-[44px] min-w-[52px] flex-col items-center justify-center rounded-inset px-2 py-1 transition', lv === 0 && 'border border-dashed border-dash', on && 'ring-2 ring-accent')}
      style={{ background: HEAT[lv].bg, color: HEAT[lv].fg }}>
      <span className="text-row-title leading-none">{label}</span>
      {sub && <span className="mt-0.5 text-badge leading-none opacity-80">{sub}</span>}
    </button>
  );
}

function DayTip({ active, payload }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-inset border border-edge bg-surface px-3 py-2 text-meta text-ink shadow-shade">
      <div className="font-semibold">{d.long}</div>
      <div className="text-sub">{d.minutes} min</div>
    </div>
  );
}

const fmtMin = m => (m >= 10 ? Math.round(m) : Math.round(m * 10) / 10);

export default function ProgressView() {
  const store = useStore();
  const { settings } = useSettings();
  const [pickNote, setPickNote] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [backupMsg, setBackupMsg] = useState(null);
  const file = useRef(null);
  const { items, days, log, changes, bests = {} } = store;

  const chart = useMemo(() => {
    const out = [];
    const d = new Date();
    d.setDate(d.getDate() - 13);
    for (let i = 0; i < 14; i++) {
      const key = today(d);
      out.push({
        key,
        short: i === 13 ? 'Today' : d.toLocaleDateString(undefined, { weekday: 'narrow' }),
        long: d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' }),
        minutes: fmtMin(days[key]?.minutes || 0),
      });
      d.setDate(d.getDate() + 1);
    }
    return out;
  }, [days]);

  const week = chart.slice(7).reduce((a, b) => a + b.minutes, 0);
  const strong = Object.values(items).filter(it => it.seen >= 3 && it.right / it.seen >= 0.8).length;
  const areas = AREAS.map(a => ({ ...a, ...tally(items, a.prefix) }));
  const tried = areas.filter(a => a.seen >= 5);
  const weakest = tried.length ? tried.reduce((w, a) => (a.acc < w.acc ? a : w)) : null;

  const BASE = { major: ['1', '2', '3', '4', '5', '6', '7'], minor: ['1', '2', '♭3', '4', '5', '♭6', '♭7'] };
  const degs = ['major', 'minor'].map(mode => ({
    mode,
    list: DEG_ORDER.filter(l => BASE[mode].includes(l) || items[`deg:${mode}:${l}`]).map(l => ({ l, it: items[`deg:${mode}:${l}`] })),
  }));

  const doExport = async () => {
    const data = await exportAll();
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `fretboard-backup-${today()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setBackupMsg('Saved a backup file. Keep it safe!');
  };
  const doImport = async e => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    try {
      const n = await importAll(JSON.parse(await f.text()));
      await reloadStore();
      setBackupMsg(`Done! Loaded ${n} saved things.`);
    } catch (err) {
      setBackupMsg(err.message || 'That file did not work.');
    }
  };

  const sharpOrFlat = settings.accidentals;
  const strings = [5, 4, 3, 2, 1, 0];
  const pcs = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  const picked = pickNote && items[`note:${pickNote.s}:${pickNote.pc}`];
  const pairs = Object.entries(changes).sort((a, b) => b[1].best - a[1].best);
  const records = Object.entries(bests).sort((a, b) => (b[1].date || '').localeCompare(a[1].date || ''));

  return (
    <Page tone="mint">
      <Title size="hello">Your <Mk>progress</Mk></Title>
      <Lead>See what you practiced. See what to work on next.</Lead>

      <Card className="mt-5 grid grid-cols-2 gap-y-4 sm:grid-cols-4">
        {[
          { icon: Flame, v: streak(days, log), l: 'days in a row' },
          { icon: Clock, v: Math.round(week), l: 'minutes this week' },
          { icon: BookOpen, v: log.length, l: 'practice times' },
          { icon: Star, v: strong, l: 'things you know well' },
        ].map(({ icon: Icon, v, l }) => (
          <div key={l} className="flex flex-col items-center text-center">
            <Icon size={18} className="text-sub" />
            <div className="text-title tabular-nums text-ink">{v}</div>
            <div className="text-meta text-sub">{l}</div>
          </div>
        ))}
      </Card>

      {weakest && weakest.acc < 0.9 && (
        <Link to={weakest.to} className="mt-3 flex items-center gap-3 rounded-panel bg-pf p-4 text-pastel-ink dark:border dark:border-edge dark:bg-glass dark:text-ink">
          <span className="flex-1"><span className="block text-meta font-semibold opacity-80">Work on this next</span><span className="block text-row-title">{weakest.label}</span></span>
          <ArrowRight size={20} />
        </Link>
      )}

      <Section title="Minutes each day">
        <Card>
          <p className="px-1 text-meta text-sub">The last two weeks. Today: {chart[13].minutes} min.</p>
          {chart.some(d => d.minutes > 0) ? (
            <div className="mt-2 h-48" role="img" aria-label={`Minutes practiced each day. ${chart.map(d => `${d.long}: ${d.minutes}`).join('. ')}`}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chart} margin={{ top: 8, right: 4, bottom: 0, left: -12 }} barCategoryGap={4}>
                  <CartesianGrid vertical={false} stroke="var(--rule)" strokeWidth={1} />
                  <XAxis dataKey="short" tickLine={false} axisLine={{ stroke: 'var(--rule)' }} tick={{ fill: 'var(--sub)', fontSize: 11 }} interval={0} />
                  <YAxis allowDecimals={false} tickLine={false} axisLine={false} tick={{ fill: 'var(--sub)', fontSize: 11 }} width={36} />
                  <Tooltip content={<DayTip />} cursor={{ fill: 'var(--fill)' }} />
                  <Bar dataKey="minutes" fill="var(--chart)" radius={[4, 4, 0, 0]} maxBarSize={24} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : <p className="mt-3 px-1 text-copy text-body">No minutes yet. Practice a little, and your bars will grow here.</p>}
          <details className="mt-2 px-1 text-meta text-sub">
            <summary className="min-h-[44px] cursor-pointer py-3 font-semibold">Show as a list</summary>
            <ul className="grid grid-cols-2 gap-x-6 gap-y-1 pb-2 sm:grid-cols-3">
              {chart.map(d => <li key={d.key} className="flex justify-between"><span>{d.long}</span><span className="tabular-nums text-ink">{d.minutes}</span></li>)}
            </ul>
          </details>
        </Card>
      </Section>

      <Section title="How you are doing">
        <Card>
          <ul className="space-y-3">
            {areas.map(a => (
              <li key={a.label}>
                <Link to={a.to} className="flex items-center gap-3">
                  <span className="w-36 flex-none leading-tight sm:w-44">
                    <span className="block text-pill text-ink">{a.label}</span>
                    <span className="block text-badge text-sub">{a.seen ? `${a.seen} tries` : 'Not tried yet'}</span>
                  </span>
                  <span className="h-3 flex-1 overflow-hidden rounded-pill bg-fill">
                    {a.acc != null && <span className="block h-full rounded-pill bg-[var(--chart)]" style={{ width: `${Math.max(4, a.acc * 100)}%` }} />}
                  </span>
                  <span className="w-11 flex-none text-right text-pill tabular-nums text-ink">{a.acc != null ? `${Math.round(a.acc * 100)}%` : '—'}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-3 px-1 text-meta text-sub">Percent = how many you got right.</p>
        </Card>
      </Section>

      <Section title="Your neck map">
        <Card>
          <p className="px-1 text-meta text-sub">Every note on every string. Tap a square to see how you did.</p>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-[300px] border-separate border-spacing-[3px]">
              <thead>
                <tr>
                  <th className="w-7" />
                  {pcs.map(pc => <th key={pc} scope="col" className="text-center text-badge font-semibold text-sub">{pcName(pc, sharpOrFlat === 'both' ? 'sharp' : sharpOrFlat)}</th>)}
                </tr>
              </thead>
              <tbody>
                {strings.map(s => (
                  <tr key={s}>
                    <th scope="row" className="text-left text-badge font-semibold text-sub">{stringNumber(s)}</th>
                    {pcs.map(pc => {
                      const it = items[`note:${s}:${pc}`];
                      const lv = level(it);
                      const on = pickNote?.s === s && pickNote?.pc === pc;
                      return (
                        <td key={pc} className="p-0">
                          <button onClick={() => setPickNote(on ? null : { s, pc })}
                            aria-label={`String ${stringNumber(s)}, ${pcName(pc, sharpOrFlat)}: ${HEAT[lv].label}`}
                            className={cx('block h-7 w-full min-w-[20px] rounded-[6px]', lv === 0 && 'border border-dashed border-dash', on && 'ring-2 ring-accent')}
                            style={{ background: HEAT[lv].bg }} />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-2 min-h-[24px] px-1 text-copy text-body" aria-live="polite">
            {pickNote && `String ${stringNumber(pickNote.s)}, ${pcName(pickNote.pc, sharpOrFlat)}: ${picked?.seen ? `${picked.right} of ${picked.seen} right.` : 'not tried yet.'}`}
          </p>
          <HeatLegend />
        </Card>
      </Section>

      <Section title="Your ears">
        <Card>
          {degs.map(({ mode, list }) => (
            <div key={mode} className="mb-4">
              <p className="mb-2 px-1 text-meta font-semibold text-sub">Numbers in a {mode} key</p>
              <div className="flex flex-wrap gap-1.5">
                {list.map(({ l, it }) => <Chip key={l} label={l} it={it} />)}
              </div>
            </div>
          ))}
          <p className="mb-2 px-1 text-meta font-semibold text-sub">Note jumps</p>
          <div className="flex flex-wrap gap-1.5">
            {INTERVALS.filter(i => i.semis > 0).map(i => <Chip key={i.semis} label={i.short} sub={`${i.semis} fret${i.semis > 1 ? 's' : ''}`} it={items[`int:${i.semis}`]} />)}
          </div>
          <p className="mb-2 mt-4 px-1 text-meta font-semibold text-sub">Chord colors</p>
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(QUALITIES).filter(([q]) => items[`qual:${q}`] || ['maj', 'min', '7', 'dim'].includes(q)).map(([q, Q]) => (
              <Chip key={q} label={Q.kid} sub={Q.name} it={items[`qual:${q}`]} />
            ))}
          </div>
          <HeatLegend />
        </Card>
      </Section>

      {pairs.length > 0 && (
        <Section title="Quick changes">
          <Card>
            <ul className="divide-y divide-line">
              {pairs.map(([pair, v]) => (
                <li key={pair} className="flex items-center justify-between py-2.5">
                  <span className="text-row-title text-ink">{pair.replace('|', ' and ')}</span>
                  <span className="text-meta text-sub">Best: <b className="text-ink tabular-nums">{v.best}</b> in a minute</span>
                </li>
              ))}
            </ul>
          </Card>
        </Section>
      )}

      {records.length > 0 && (
        <Section title="Speed records">
          <Card>
            <ul className="divide-y divide-line">
              {records.map(([key, v]) => (
                <li key={key} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="flex min-w-0 items-center gap-2 text-row-title text-ink"><Trophy size={16} className="flex-none text-sub" /> <span className="truncate">{v.name || key}</span></span>
                  <span className="flex-none text-meta text-sub"><b className="text-ink tabular-nums">{v.value}</b> {key.startsWith('trill:') ? 'notes' : 'beats a minute'}</span>
                </li>
              ))}
            </ul>
          </Card>
        </Section>
      )}

      <Section title="Logbook">
        {log.length === 0 ? <Empty>Nothing here yet. Finish a drill and it will show up here.</Empty> : (
          <Card className="p-2">
            <ul className="divide-y divide-line">
              {log.slice(0, 40).map(e => (
                <li key={e.id} className="flex items-center gap-3 px-2 py-2.5">
                  <Badge tone={AREA_TONE[e.area] || 'grey'} className="capitalize">{e.area || 'practice'}</Badge>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-row-title text-ink">{e.drill || e.mode || 'Practice'}</span>
                    <span className="block text-meta text-sub">
                      {e.date ? new Date(e.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : ''}
                      {e.minutes ? ` · ${fmtMin(e.minutes)} min` : ''}
                      {e.accuracy != null ? ` · ${e.accuracy}% right` : ''}
                      {e.bpm ? ` · ${e.bpm} bpm` : ''}
                    </span>
                  </span>
                  {confirm === e.id ? (
                    <button onClick={() => { deleteSession(e.id); setConfirm(null); }} className="min-h-[44px] rounded-pill bg-red px-3 text-pill text-white">Delete</button>
                  ) : (
                    <button onClick={() => setConfirm(e.id)} aria-label="Delete this entry" className="flex h-11 w-11 flex-none items-center justify-center rounded-pill text-sub hover:bg-tile">
                      <Trash2 size={17} />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        )}
      </Section>

      <Section title="Keep it safe">
        <Card>
          <p className="text-copy text-body">Everything stays on this device. Save a backup file to move it to another device, or to keep it safe.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <SecButton onClick={doExport}><Download size={16} /> Save a backup</SecButton>
            <SecButton onClick={() => file.current?.click()}><Upload size={16} /> Load a backup</SecButton>
            <input ref={file} type="file" accept="application/json,.json" className="hidden" onChange={doImport} />
          </div>
          {backupMsg && <p className="mt-2 px-1 text-meta text-sub" aria-live="polite">{backupMsg}</p>}
        </Card>
      </Section>
    </Page>
  );
}
