import type { AppMode } from '../store/appStore';

interface Props {
  value: AppMode;
  onChange: (m: AppMode) => void;
}

const TABS: { value: AppMode; label: string; hint: string }[] = [
  { value: 'practice', label: 'Practice', hint: 'Mic-driven exercises' },
  { value: 'explore', label: 'Explore', hint: 'Theory & fretboard study' },
  { value: 'intervals', label: 'Intervals', hint: 'Interval & fretboard fluency' },
  { value: 'caged', label: 'CAGED', hint: 'Shape system & neck navigation' },
];

export function ModeTabs({ value, onChange }: Props) {
  return (
    <div className="inline-flex items-center gap-0 rounded-md border border-bg-line bg-bg-raised p-0.5">
      {TABS.map((t) => {
        const sel = t.value === value;
        return (
          <button
            key={t.value}
            onClick={() => onChange(t.value)}
            title={t.hint}
            className={[
              'rounded px-3 py-1 font-mono text-[11px] uppercase tracking-widest transition',
              sel ? 'bg-accent/15 text-accent' : 'text-ink-dim hover:text-ink',
            ].join(' ')}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}
