import { CHORDS_BY_CATEGORY, type ChordCategory } from '../../music-theory/chords';

interface Props {
  selected: string;
  onChange: (id: string) => void;
}

const CATEGORY_LABELS: Record<ChordCategory, string> = {
  major: 'Major',
  minor: 'Minor',
  dominant: 'Dominant',
  diminished: 'Diminished',
  suspended: 'Suspended',
  augmented: 'Augmented',
};

const CATEGORY_ORDER: ChordCategory[] = [
  'major',
  'minor',
  'dominant',
  'diminished',
  'suspended',
  'augmented',
];

export function ChordPicker({ selected, onChange }: Props) {
  return (
    <div className="flex items-center gap-2">
      <span className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">
        Chord
      </span>
      <select
        value={selected}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-md border border-bg-line bg-bg-raised px-2 py-1 text-xs text-ink hover:border-accent/40 focus:border-accent focus:outline-none"
      >
        {CATEGORY_ORDER.map((cat) => {
          const items = CHORDS_BY_CATEGORY[cat];
          if (items.length === 0) return null;
          return (
            <optgroup key={cat} label={CATEGORY_LABELS[cat]}>
              {items.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                  {c.symbol ? ` (${c.symbol})` : ''}
                </option>
              ))}
            </optgroup>
          );
        })}
      </select>
    </div>
  );
}
