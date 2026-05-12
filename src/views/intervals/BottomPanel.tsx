import { DetectedNote } from '../../ui/DetectedNote';
import {
  selectIntervalStats,
  useIntervalStore,
} from '../../intervals/store';
import { intervalByName } from '../../music-theory/intervals';

export function IntervalBottomPanel() {
  const drill = useIntervalStore((s) => s.drill);
  const progress = useIntervalStore((s) => s.progress);
  const stats = useIntervalStore(selectIntervalStats);
  const speedMode = useIntervalStore((s) => s.speedMode);

  return (
    <div className="grid grid-cols-1 items-center gap-4 md:grid-cols-2">
      <DetectedNote />
      <div className="flex flex-wrap items-center justify-end gap-4">
        <DrillProgress />
        {speedMode && stats.total > 0 && (
          <SpeedStats average={stats.averageMs} best={stats.bestMs} accuracy={stats.correct} total={stats.total} />
        )}
      </div>
    </div>
  );

  function DrillProgress() {
    if (drill.kind === 'find_interval') {
      const total = progress.completedMidis.length;
      const done = progress.done;
      return (
        <div className="flex flex-col items-end gap-1">
          <span className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">
            Found
          </span>
          <span className="font-mono text-xl tabular-nums text-ink">{total}</span>
          {done && (
            <span className="font-mono text-[10px] uppercase tracking-widest text-ok">
              complete
            </span>
          )}
        </div>
      );
    }

    if (drill.kind === 'interval_sequence') {
      return (
        <div className="flex items-center gap-1.5">
          {drill.steps.map((stepName, i) => {
            const def = intervalByName(stepName);
            const done = i < progress.currentStep;
            const current = i === progress.currentStep && !progress.done;
            return (
              <div
                key={i}
                className={[
                  'flex h-9 min-w-[2.5rem] flex-col items-center justify-center rounded-md border px-1.5 font-mono text-[10px] tabular-nums transition',
                  done
                    ? 'border-ok/50 bg-ok/10 text-ok'
                    : current
                      ? 'border-accent/60 bg-accent/10 text-accent shadow-glow'
                      : 'border-bg-line bg-bg-raised text-ink-dim',
                ].join(' ')}
              >
                <span className="font-mono text-[10px]">{def.short}</span>
              </div>
            );
          })}
        </div>
      );
    }

    if (drill.kind === 'identify_interval') {
      return (
        <div className="flex flex-col items-end gap-1">
          <span className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">
            Status
          </span>
          <span
            className={[
              'font-mono text-sm uppercase tracking-widest',
              progress.done ? 'text-ok' : 'text-ink-dim',
            ].join(' ')}
          >
            {progress.done ? 'Correct' : 'Awaiting answer'}
          </span>
        </div>
      );
    }

    return (
      <div className="flex flex-col items-end gap-1">
        <span className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">
          Mode
        </span>
        <span className="font-mono text-sm uppercase tracking-widest text-ink-dim">
          Comparison
        </span>
      </div>
    );
  }
}

function SpeedStats({
  average,
  best,
  accuracy,
  total,
}: {
  average: number | null;
  best: number | null;
  accuracy: number;
  total: number;
}) {
  return (
    <div className="flex items-end gap-4">
      <Stat label="Avg" value={average == null ? '—' : `${average} ms`} />
      <Stat label="Best" value={best == null ? '—' : `${best} ms`} />
      <Stat label="Acc" value={`${accuracy}/${total}`} />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col items-end">
      <span className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">
        {label}
      </span>
      <span className="font-mono text-sm tabular-nums text-ink">{value}</span>
    </div>
  );
}
