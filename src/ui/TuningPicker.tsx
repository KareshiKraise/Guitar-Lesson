import { TUNING_LIST } from '../instruments/guitar/tunings';

interface Props {
  value: string;
  onChange: (id: string) => void;
}

export function TuningPicker({ value, onChange }: Props) {
  return (
    <div className="flex items-center gap-2">
      <span className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">
        Tuning
      </span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-md border border-bg-line bg-bg-raised px-2 py-1 text-xs text-ink hover:border-accent/40 focus:border-accent focus:outline-none"
        title="Guitar tuning"
      >
        {TUNING_LIST.map((t) => (
          <option key={t.id} value={t.id}>
            {t.name}
            {t.id !== 'standard' ? `  (${t.labels.join('')})` : ''}
          </option>
        ))}
      </select>
    </div>
  );
}
