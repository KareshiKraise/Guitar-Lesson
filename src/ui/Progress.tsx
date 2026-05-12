import { useAppStore, expectedMidisFor } from '../store/appStore';
import { nameOf } from '../music-theory/notes';

export function Progress() {
  const exercise = useAppStore((s) => s.exercise);
  const progress = useAppStore((s) => s.progress);
  // Read full state via selector so total recomputes when tuning/instrument change.
  const total = useAppStore((s) => expectedMidisFor(s).length);

  if (exercise.kind === 'find_all') {
    const found = progress.completedMidis.length;
    const pct = total > 0 ? (found / total) * 100 : 0;
    return (
      <div className="flex flex-col items-center gap-1.5">
        <div className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">
          Progress
        </div>
        <div className="flex items-baseline gap-2">
          <span className="font-mono text-xl tabular-nums text-ink">{found}</span>
          <span className="font-mono text-sm text-ink-mute">/ {total}</span>
          {progress.done && (
            <span className="ml-1 font-mono text-[10px] uppercase tracking-widest text-ok">
              complete
            </span>
          )}
        </div>
        <div className="h-1 w-44 overflow-hidden rounded-full bg-bg-line">
          <div
            className="h-full bg-ok/80 transition-[width] duration-200 ease-out"
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
    );
  }

  // sequence
  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">
        Sequence
      </div>
      <div className="flex items-center gap-1.5">
        {exercise.steps.map((pc, i) => {
          const done = i < progress.currentStep;
          const current = i === progress.currentStep && !progress.done;
          return (
            <div
              key={i}
              className={[
                'flex h-8 w-9 items-center justify-center rounded-md border font-mono text-xs tabular-nums transition',
                done
                  ? 'border-ok/50 bg-ok/10 text-ok'
                  : current
                    ? 'border-accent/60 bg-accent/10 text-accent shadow-glow'
                    : 'border-bg-line bg-bg-raised text-ink-dim',
              ].join(' ')}
            >
              {nameOf(pc)}
            </div>
          );
        })}
        {progress.done && (
          <span className="ml-2 font-mono text-[10px] uppercase tracking-widest text-ok">
            complete
          </span>
        )}
      </div>
    </div>
  );
}
