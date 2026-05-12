import { nameOf, ALL_PITCH_CLASSES } from '../../music-theory/notes';
import type { PitchClass } from '../../music-theory/types';

interface Props {
  selected: PitchClass;
  onChange: (pc: PitchClass) => void;
  size?: 'sm' | 'md';
}

export function RootPicker({ selected, onChange, size = 'md' }: Props) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">
        Root
      </span>
      <div className="flex flex-wrap gap-1">
        {ALL_PITCH_CLASSES.map((pc) => {
          const isSel = pc === selected;
          return (
            <button
              key={pc}
              onClick={() => onChange(pc)}
              className={[
                'h-7 rounded-md border font-mono text-[11px] tabular-nums transition',
                size === 'sm' ? 'w-7' : 'w-8',
                isSel
                  ? 'border-warn/60 bg-warn/10 text-warn shadow-glow'
                  : 'border-bg-line bg-bg-raised text-ink-dim hover:border-warn/40 hover:text-warn',
              ].join(' ')}
            >
              {nameOf(pc)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
