import { SCALE_LIST } from '../../music-theory/scales';

interface Props {
  selected: string;
  onChange: (id: string) => void;
  /** Allow filtering — e.g. only modes for compare. */
  filter?: (id: string) => boolean;
  label?: string;
}

const CATEGORY_ORDER: Record<string, number> = {
  mode: 0,
  minor: 1,
  pentatonic: 2,
  blues: 3,
  major: 4,
};

export function ScalePicker({ selected, onChange, filter, label = 'Scale' }: Props) {
  const items = SCALE_LIST
    .filter((s) => (filter ? filter(s.id) : true))
    .slice()
    .sort((a, b) => (CATEGORY_ORDER[a.category] ?? 9) - (CATEGORY_ORDER[b.category] ?? 9));

  return (
    <div className="flex items-center gap-2">
      <span className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">
        {label}
      </span>
      <select
        value={selected}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-md border border-bg-line bg-bg-raised px-2 py-1 text-xs text-ink hover:border-accent/40 focus:border-accent focus:outline-none"
      >
        <optgroup label="Modes (Major scale)">
          {items
            .filter((s) => s.category === 'mode')
            .map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
        </optgroup>
        <optgroup label="Minor variants">
          {items
            .filter((s) => s.category === 'minor')
            .map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
        </optgroup>
        <optgroup label="Pentatonic / Blues">
          {items
            .filter((s) => s.category === 'pentatonic' || s.category === 'blues')
            .map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
        </optgroup>
      </select>
    </div>
  );
}
