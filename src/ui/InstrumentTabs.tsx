import type { InstrumentId } from '../instruments/types';
import { INSTRUMENT_LIST } from '../instruments/registry';

interface Props {
  value: InstrumentId;
  onChange: (id: InstrumentId) => void;
}

export function InstrumentTabs({ value, onChange }: Props) {
  return (
    <div className="inline-flex items-center gap-0 rounded-md border border-bg-line bg-bg-raised p-0.5">
      {INSTRUMENT_LIST.map((i) => {
        const sel = i.id === value;
        return (
          <button
            key={i.id}
            onClick={() => onChange(i.id)}
            className={[
              'rounded px-3 py-1 font-mono text-[11px] uppercase tracking-widest transition',
              sel ? 'bg-accent/15 text-accent' : 'text-ink-dim hover:text-ink',
            ].join(' ')}
          >
            {i.name}
          </button>
        );
      })}
    </div>
  );
}
