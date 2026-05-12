import type { DisplayMode } from '../../instruments/types';

interface Props {
  value: DisplayMode;
  onChange: (m: DisplayMode) => void;
}

const OPTIONS: { value: DisplayMode; label: string }[] = [
  { value: 'name', label: 'Name' },
  { value: 'interval', label: 'Interval' },
  { value: 'degree', label: 'Degree' },
];

export function DisplayModeToggle({ value, onChange }: Props) {
  return (
    <div className="inline-flex items-center gap-0 rounded-md border border-bg-line bg-bg-raised p-0.5">
      {OPTIONS.map((opt) => {
        const sel = opt.value === value;
        return (
          <button
            key={opt.value}
            onClick={() => onChange(opt.value)}
            className={[
              'rounded px-2 py-1 font-mono text-[10px] uppercase tracking-widest transition',
              sel ? 'bg-accent/15 text-accent' : 'text-ink-dim hover:text-ink',
            ].join(' ')}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
