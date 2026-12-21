import { makeKey, hasEnharmonic, keySignatureText, ALL_KEY_PCS } from '../lib/theory/scales';
import { Pill, PillRow, Label, Segmented } from './ui';

/**
 * Pick a key: 12 tonics (circle-of-fifths order), major or minor, with an
 * enharmonic switch (F♯ ↔ G♭ …) where both spellings are used.
 * value: { pc, mode, alt } or { random: true, mode }
 */
export default function KeyPicker({ value, onChange, allowRandom = true, allowModeRandom = false, label = 'Key' }) {
  const mode = value.mode;
  const key = value.random ? null : makeKey(value.pc, mode === 'random' ? 'major' : mode, value.alt);
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <Label>{label}</Label>
        <Segmented
          value={mode}
          onChange={m => onChange({ ...value, mode: m })}
          options={[{ value: 'major', label: 'Major' }, { value: 'minor', label: 'Minor' }, ...(allowModeRandom ? [{ value: 'random', label: 'Mix' }] : [])]}
        />
      </div>
      <PillRow label="Key">
        {allowRandom && <Pill on={!!value.random} onClick={() => onChange({ ...value, random: true })}>Surprise me</Pill>}
        {ALL_KEY_PCS.map(pc => {
          const k = makeKey(pc, mode === 'random' ? 'major' : mode, value.pc === pc && value.alt);
          return (
            <Pill key={pc} on={!value.random && value.pc === pc} onClick={() => onChange({ ...value, random: false, pc, alt: value.pc === pc ? value.alt : false })}>
              {k.short}
            </Pill>
          );
        })}
      </PillRow>
      {key && (
        <div className="mt-2 flex flex-wrap items-center gap-2 px-1 text-meta text-sub">
          <span>{key.name} · {keySignatureText(key)}</span>
          {hasEnharmonic(key.pc, key.mode) && (
            <button className="rounded-pill border border-line bg-tile px-2.5 py-1 font-bold text-ink" onClick={() => onChange({ ...value, alt: !value.alt })}>
              Spell it as {makeKey(key.pc, key.mode, !value.alt).short}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export function resolveKeyChoice(value) {
  const mode = value.mode === 'random' ? (Math.random() < 0.5 ? 'major' : 'minor') : value.mode;
  if (value.random) return makeKey(Math.floor(Math.random() * 12), mode);
  return makeKey(value.pc, mode, value.alt);
}
