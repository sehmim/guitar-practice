import { useMemo, useState } from 'react';
import { EXERCISES, EXERCISE_IDS, buildExercise } from '../../lib/guitar/exercises';
import { useSettings } from '../../lib/settings';
import { Card, Section, Badge, Stepper, cx } from '../../components/ui';
import { tuningOf } from '../neck/neckUtil';
import Runner from './Runner';

const LEVEL = ['', 'Easy', 'Medium', 'Hard', 'Super hard'];

/** A list of exercises for one part (legato, picking), and the runner for the one you pick. */
export default function ExerciseList({ part, blockId, bpm = 60 }) {
  const { settings } = useSettings();
  const tuning = tuningOf(settings);
  const ids = EXERCISE_IDS.filter(id => EXERCISES[id].part === part);
  const [id, setId] = useState(ids[0]);
  const [pos, setPos] = useState(5);
  const ex = EXERCISES[id];
  const notes = useMemo(() => buildExercise(id, { pos, tuning }), [id, pos, tuning]);

  return (
    <>
      <Section title="Pick an exercise">
        <div className="grid gap-2.5 sm:grid-cols-2">
          {ids.map(k => {
            const e = EXERCISES[k];
            return (
              <button key={k} onClick={() => setId(k)} aria-pressed={id === k}
                className={cx('rounded-card border bg-glass p-3.5 text-left shadow-shade backdrop-blur-glass transition active:scale-[0.99]',
                  id === k ? 'border-accent ring-1 ring-accent' : 'border-edge')}>
                <span className="flex items-center justify-between gap-2">
                  <span className="text-row-title text-ink">{e.name}</span>
                  <Badge>{LEVEL[e.level]}</Badge>
                </span>
                <span className="mt-1 block text-meta text-sub">{e.kid}</span>
              </button>
            );
          })}
        </div>
      </Section>

      {!ex.fixedPos && (
        <Card className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <Stepper label="Start fret (your first finger)" value={pos} onChange={setPos} min={1} max={12} />
          <p className="max-w-xs text-meta text-sub">Higher frets are closer together, so stretches are easier. Start at 5, then move down.</p>
        </Card>
      )}

      <Runner key={`${id}:${pos}:${settings.tuning}`} notes={notes} recordKey={`ex:${id}`} name={ex.name}
        blockId={blockId} defaultSub={ex.sub} defaultBpm={bpm} canFollow={!ex.repeats} />
    </>
  );
}
