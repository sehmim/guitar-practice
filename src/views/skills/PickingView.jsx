import { useSettings } from '../../lib/settings';
import { Card, Section, Steps } from '../../components/ui';
import ExerciseList from './ExerciseList';

const TIPS = [
  { t: 'Hold the pick loosely', d: 'Between your thumb and the side of your first finger. Just the tip sticks out.' },
  { t: 'Small moves', d: 'Move the pick just past the string. Big swings are slow.' },
  { t: 'Down on the beat', d: 'Down-picks land on the click. Up-picks go in between.' },
  { t: 'Slow is fast', d: 'Play it slow and clean 3 times. Then add 5 to the speed.' },
];

export default function PickingView() {
  const { settings } = useSettings();
  return (
    <div className="mt-5 space-y-4">
      <Steps defaultOpen={settings.showHelp} steps={[
        'Pick an exercise. Start with Easy.',
        '⊓ means pick down (toward the floor). V means pick up.',
        'Turn on the click. Start slow, so every note is clean.',
        'Got 3 clean loops? Speed up by 5.',
      ]} />
      <ExerciseList part="picking" blockId="picking" bpm={70} />
      <Section title="Picking tips">
        <div className="grid gap-3 sm:grid-cols-2">
          {TIPS.map(x => (
            <Card key={x.t}><p className="text-row-title text-ink">{x.t}</p><p className="mt-1 text-copy text-body">{x.d}</p></Card>
          ))}
        </div>
      </Section>
    </div>
  );
}
