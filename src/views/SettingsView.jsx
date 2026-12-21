import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Sun, Moon, MonitorSmartphone, Keyboard, ShieldCheck, Trash2, Timer, ArrowRight } from 'lucide-react';
import { useSettings, DEFAULT_SETTINGS } from '../lib/settings';
import { TUNINGS } from '../lib/guitar/tuning';
import { pcName } from '../lib/theory/notes';
import { eraseAll } from '../lib/storage';
import { Page, Title, Mk, Lead, Card, Section, Choice, Select, Toggle, SecButton, Divider } from '../components/ui';

const KEYS = [
  ['Space', 'I got it right'],
  ['→  or  Page Down', 'I got it right'],
  ['←  or  Page Up', 'I missed it'],
];

export default function SettingsView() {
  const { settings, set } = useSettings();
  const [erase, setErase] = useState(0);

  const wipe = async () => {
    if (erase < 1) { setErase(1); return; }
    await eraseAll();
    window.location.reload();
  };

  return (
    <Page tone="grey">
      <Title size="hello">Your <Mk>settings</Mk></Title>
      <Lead>Make the app work your way.</Lead>

      <Section title="Look">
        <Card>
          <Choice label="Day or night" value={settings.theme} onChange={v => set('theme', v)} options={[
            { value: 'auto', label: <><MonitorSmartphone size={15} /> Like my device</> },
            { value: 'day', label: <><Sun size={15} /> Day</> },
            { value: 'night', label: <><Moon size={15} /> Night</> },
          ]} />
          <Divider />
          <Toggle label="Show “how it works” boxes" hint="Short help on every page. Turn off to start them folded."
            checked={settings.showHelp} onChange={v => set('showHelp', v)} />
        </Card>
      </Section>

      <Section title="Notes">
        <Card>
          <Choice label="Black-key names" value={settings.accidentals} onChange={v => set('accidentals', v)} options={[
            { value: 'sharp', label: `♯ Sharps (${pcName(1, 'sharp')})` },
            { value: 'flat', label: `♭ Flats (${pcName(1, 'flat')})` },
            { value: 'both', label: `Both (${pcName(1, 'both')})` },
          ]} />
          <p className="mt-2 px-1 text-meta text-sub">
            The note between C and D has two names: C♯ (“C sharp”) and D♭ (“D flat”). Same sound! Inside a key, the app always uses the right name for that key.
          </p>
        </Card>
      </Section>

      <Section title="Guitar">
        <Card>
          <Toggle label="Left-handed" hint="Flips the guitar neck and chord pictures." checked={settings.leftHanded} onChange={v => set('leftHanded', v)} />
          <Divider />
          <Select label="Tuning" value={settings.tuning} onChange={v => set('tuning', v)}>
            {Object.entries(TUNINGS).map(([id, t]) => <option key={id} value={id}>{t.name}</option>)}
          </Select>
          <p className="mt-2 px-1 text-meta text-sub">Used by the tuner and the neck pages.</p>
        </Card>
      </Section>

      <Section title="Timing">
        <Card>
          <div className="flex items-start gap-3">
            <Timer size={20} className="mt-0.5 flex-none text-sub" />
            <div className="flex-1">
              <p className="text-row-title text-ink">Sound delay: {settings.latencyMs} ms</p>
              <p className="text-meta text-sub">Every phone and computer is a tiny bit late with sound. The “On time?” page can measure it, so your score is fair.</p>
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link to="/beat/timing" className="inline-flex min-h-[48px] items-center gap-2 rounded-pill border border-line bg-tile px-[18px] text-btn-sm text-ink">Measure it <ArrowRight size={16} /></Link>
            {settings.latencyMs !== DEFAULT_SETTINGS.latencyMs && <SecButton onClick={() => set('latencyMs', 0)}>Reset to 0</SecButton>}
          </div>
        </Card>
      </Section>

      <Section title="Hands-free">
        <Card>
          <div className="flex items-start gap-3">
            <Keyboard size={20} className="mt-0.5 flex-none text-sub" />
            <p className="text-copy text-body">Hands busy with the guitar? Use a keyboard, or a Bluetooth page-turner pedal, to answer in the chord drills.</p>
          </div>
          <dl className="mt-3 divide-y divide-line">
            {KEYS.map(([k, v]) => (
              <div key={k} className="flex items-center justify-between gap-3 py-2.5">
                <dt><kbd className="rounded-[8px] border border-line bg-tile px-2 py-1 font-sans text-pill text-ink">{k}</kbd></dt>
                <dd className="text-copy text-body">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-2 px-1 text-meta text-sub">The screen stays awake while a drill, the tuner or the click is running.</p>
        </Card>
      </Section>

      <Section title="Your data">
        <Card>
          <div className="flex items-start gap-3">
            <ShieldCheck size={20} className="mt-0.5 flex-none text-mint" />
            <p className="text-copy text-body">Everything stays on this device. No account. Nothing is sent anywhere. The mic is only used while a page says “Listening”.</p>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link to="/progress" className="inline-flex min-h-[48px] items-center gap-2 rounded-pill border border-line bg-tile px-[18px] text-btn-sm text-ink">Save a backup <ArrowRight size={16} /></Link>
            <button onClick={wipe} onBlur={() => setErase(0)}
              className={`inline-flex min-h-[48px] items-center gap-2 rounded-pill border px-[18px] text-btn-sm transition ${erase ? 'border-red bg-red text-white' : 'border-line bg-tile text-red'}`}>
              <Trash2 size={16} /> {erase ? 'Tap again to erase everything' : 'Erase everything'}
            </button>
          </div>
        </Card>
      </Section>
    </Page>
  );
}
