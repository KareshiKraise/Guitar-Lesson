import type { ExploreView } from '../../explore/types';

interface Props {
  value: ExploreView;
  onChange: (v: ExploreView) => void;
}

const TABS: { value: ExploreView; label: string }[] = [
  { value: 'scale', label: 'Scale' },
  { value: 'chord', label: 'Chord' },
  { value: 'compare', label: 'Compare' },
];

export function ViewTabs({ value, onChange }: Props) {
  return (
    <div className="inline-flex items-center gap-0 rounded-md border border-bg-line bg-bg-raised p-0.5">
      {TABS.map((t) => {
        const sel = t.value === value;
        return (
          <button
            key={t.value}
            onClick={() => onChange(t.value)}
            className={[
              'rounded px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest transition',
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
