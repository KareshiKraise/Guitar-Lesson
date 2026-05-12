import { ALL_PITCH_CLASSES, nameOf } from '../../music-theory/notes';
import { INTERVAL_LIST, type IntervalName } from '../../music-theory/intervals';
import { useIntervalStore } from '../../intervals/store';
import { useAppStore } from '../../store/appStore';
import type {
  DifficultyLevel,
  IntervalDirection,
  IntervalDrillKind,
  PositionConstraint,
} from '../../intervals/types';

const DRILL_OPTIONS: { value: IntervalDrillKind; label: string; hint: string }[] = [
  { value: 'find_interval', label: 'Find', hint: 'Find every position of an interval' },
  { value: 'identify_interval', label: 'Identify', hint: 'Name the interval shown' },
  { value: 'interval_sequence', label: 'Sequence', hint: 'Step through a chain of intervals' },
  { value: 'compare_intervals', label: 'Compare', hint: 'Visualize two intervals side by side' },
];

const DIFFICULTY_OPTIONS: { value: DifficultyLevel; label: string }[] = [
  { value: 'beginner', label: 'Beginner' },
  { value: 'intermediate', label: 'Intermediate' },
  { value: 'advanced', label: 'Advanced' },
];

const CONSTRAINT_OPTIONS: { value: PositionConstraint; label: string; hint: string }[] = [
  { value: 'any', label: 'Any', hint: 'Use the full neck' },
  { value: 'one_string', label: 'One string', hint: 'Stay on the root’s string' },
  { value: 'adjacent_strings', label: 'Adjacent', hint: 'Root’s string ± one' },
  { value: 'low_strings', label: 'Low', hint: 'E–A–D' },
  { value: 'high_strings', label: 'High', hint: 'G–B–E' },
];

const DIRECTION_OPTIONS: { value: IntervalDirection; label: string }[] = [
  { value: 'either', label: 'Either' },
  { value: 'up', label: 'Above' },
  { value: 'down', label: 'Below' },
];

export function IntervalToolbar() {
  const drill = useIntervalStore((s) => s.drill);
  const drillKind = useIntervalStore((s) => s.drillKind);
  const setDrillKind = useIntervalStore((s) => s.setDrillKind);
  const selectedInterval = useIntervalStore((s) => s.selectedInterval);
  const setInterval = useIntervalStore((s) => s.setInterval);
  const difficulty = useIntervalStore((s) => s.difficulty);
  const setDifficulty = useIntervalStore((s) => s.setDifficulty);
  const constraint = useIntervalStore((s) => s.constraint);
  const setConstraint = useIntervalStore((s) => s.setConstraint);
  const direction = useIntervalStore((s) => s.direction);
  const setDirection = useIntervalStore((s) => s.setDirection);
  const hidden = useIntervalStore((s) => s.hidden);
  const setHidden = useIntervalStore((s) => s.setHidden);
  const speedMode = useIntervalStore((s) => s.speedMode);
  const setSpeedMode = useIntervalStore((s) => s.setSpeedMode);
  const setRoot = useIntervalStore((s) => s.setRoot);
  const nextDrill = useIntervalStore((s) => s.nextDrill);
  const restartDrill = useIntervalStore((s) => s.restartDrill);

  const instrument = useAppStore((s) => s.instrument);
  const showConstraint = instrument === 'guitar';

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-bg-line bg-bg-panel/60 px-5 py-2.5">
      {/* Drill kind */}
      <Pillbox<IntervalDrillKind>
        label="Drill"
        value={drillKind === 'auto' ? 'find_interval' : drillKind}
        options={DRILL_OPTIONS}
        onChange={(v) => setDrillKind(v)}
      />

      <Divider />

      {/* Interval picker */}
      <div className="flex items-center gap-1.5">
        <span className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">
          Interval
        </span>
        <select
          value={selectedInterval ?? ''}
          onChange={(e) => setInterval((e.target.value || null) as IntervalName | null)}
          className="rounded-md border border-bg-line bg-bg-raised px-2 py-1 text-xs text-ink hover:border-accent/40 focus:border-accent focus:outline-none"
        >
          <option value="">Random</option>
          {INTERVAL_LIST.filter((iv) => iv.id !== 'unison').map((iv) => (
            <option key={iv.id} value={iv.id}>
              {iv.name} ({iv.short})
            </option>
          ))}
        </select>
      </div>

      <Divider />

      {/* Root */}
      <div className="flex items-center gap-1.5">
        <span className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">
          Root
        </span>
        <select
          value={drill.rootPc}
          onChange={(e) => setRoot(Number(e.target.value) as (typeof ALL_PITCH_CLASSES)[number])}
          className="rounded-md border border-warn/40 bg-warn/5 px-2 py-1 font-mono text-xs text-warn focus:border-warn focus:outline-none"
        >
          {ALL_PITCH_CLASSES.map((pc) => (
            <option key={pc} value={pc}>
              {nameOf(pc)}
            </option>
          ))}
        </select>
      </div>

      <Divider />

      {/* Difficulty */}
      <Pillbox<DifficultyLevel>
        label="Level"
        value={difficulty}
        options={DIFFICULTY_OPTIONS}
        onChange={(v) => setDifficulty(v)}
      />

      <Divider />

      {/* Direction (find / sequence) */}
      {(drill.kind === 'find_interval' || drill.kind === 'interval_sequence') && (
        <Pillbox<IntervalDirection>
          label="Dir"
          value={direction}
          options={DIRECTION_OPTIONS}
          onChange={(v) => setDirection(v)}
        />
      )}

      {/* Position constraint — guitar only */}
      {showConstraint && drill.kind === 'find_interval' && (
        <>
          <Divider />
          <Pillbox<PositionConstraint>
            label="Where"
            value={constraint}
            options={CONSTRAINT_OPTIONS}
            onChange={(v) => setConstraint(v)}
          />
        </>
      )}

      <div className="flex-1" />

      {/* Modes */}
      <Toggle
        label="Hidden"
        hint="Memory mode — hide target highlights"
        on={hidden}
        onChange={setHidden}
      />
      <Toggle
        label="Speed"
        hint="Show response time + accuracy"
        on={speedMode}
        onChange={setSpeedMode}
      />

      <Divider />

      <button
        onClick={restartDrill}
        className="rounded-md border border-bg-line bg-bg-raised px-3 py-1.5 text-xs text-ink-dim transition hover:border-accent/40 hover:text-accent"
      >
        Restart
      </button>
      <button
        onClick={nextDrill}
        className="rounded-md border border-accent/40 bg-accent/10 px-3 py-1.5 text-xs font-medium text-accent transition hover:bg-accent/15"
      >
        Next
      </button>
    </div>
  );
}

function Divider() {
  return <div className="hidden h-4 w-px bg-bg-line sm:block" />;
}

function Pillbox<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string; hint?: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex items-center gap-1.5">
      <span className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">
        {label}
      </span>
      <div className="inline-flex items-center gap-0 rounded-md border border-bg-line bg-bg-raised p-0.5">
        {options.map((opt) => {
          const sel = opt.value === value;
          return (
            <button
              key={opt.value}
              title={opt.hint}
              onClick={() => onChange(opt.value)}
              className={[
                'rounded px-2.5 py-1 font-mono text-[11px] uppercase tracking-widest transition',
                sel ? 'bg-accent/15 text-accent' : 'text-ink-dim hover:text-ink',
              ].join(' ')}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Toggle({
  label,
  hint,
  on,
  onChange,
}: {
  label: string;
  hint?: string;
  on: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      title={hint}
      onClick={() => onChange(!on)}
      className={[
        'rounded-md border px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest transition',
        on
          ? 'border-accent/50 bg-accent/10 text-accent'
          : 'border-bg-line bg-bg-raised text-ink-dim hover:border-accent/40 hover:text-accent',
      ].join(' ')}
    >
      {label}
    </button>
  );
}
