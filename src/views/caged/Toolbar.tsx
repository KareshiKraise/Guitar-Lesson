import { ALL_PITCH_CLASSES, nameOf } from '../../music-theory/notes';
import type { PitchClass } from '../../music-theory/types';
import { CAGED_ORDER, type CagedShapeId } from '../../music-theory/caged';
import { SCALE_LIST } from '../../music-theory/scales';
import { useCagedStore } from '../../caged/store';
import type {
  CagedDisplayMode,
  CagedExerciseKind,
  CagedViewMode,
  ChordToneFilter,
} from '../../caged/types';

const VIEW_OPTIONS: { value: CagedViewMode; label: string; hint: string }[] = [
  { value: 'shape', label: 'Shape', hint: 'Only the chord tones of the active shape' },
  { value: 'shape_scale', label: '+ Scale', hint: 'Overlay a scale around the shape' },
  { value: 'connection', label: 'Connect', hint: 'This shape connecting into the next' },
  { value: 'compare', label: 'Compare', hint: 'Same shape with a wider scale region for comparison' },
];

const DISPLAY_OPTIONS: { value: CagedDisplayMode; label: string }[] = [
  { value: 'interval', label: 'Intervals' },
  { value: 'name', label: 'Notes' },
  { value: 'degree', label: 'Degrees' },
];

const TONE_OPTIONS: { value: ChordToneFilter; label: string; hint: string }[] = [
  { value: 'all', label: 'All', hint: 'All chord tones' },
  { value: 'R', label: 'R', hint: 'Roots only' },
  { value: '3', label: '3', hint: '3rds only' },
  { value: '5', label: '5', hint: '5ths only' },
];

const EXERCISE_OPTIONS: { value: CagedExerciseKind | 'off'; label: string; hint: string }[] = [
  { value: 'off', label: 'Off', hint: 'Pure visualization' },
  { value: 'find_roots', label: 'Roots', hint: 'Play every root in the shape' },
  { value: 'find_thirds', label: '3rds', hint: 'Play every major 3rd in the shape' },
  { value: 'find_fifths', label: '5ths', hint: 'Play every 5th in the shape' },
  { value: 'play_scale', label: 'Scale', hint: 'Traverse the overlaid scale through the region' },
  { value: 'shape_transition', label: 'Connect', hint: 'Play the next shape\'s tones to transition' },
];

export function CagedToolbar() {
  const rootPc = useCagedStore((s) => s.rootPc);
  const setRoot = useCagedStore((s) => s.setRoot);
  const shapeId = useCagedStore((s) => s.shapeId);
  const setShape = useCagedStore((s) => s.setShape);
  const cycleNext = useCagedStore((s) => s.cycleShapeNext);
  const cyclePrev = useCagedStore((s) => s.cycleShapePrev);
  const viewMode = useCagedStore((s) => s.viewMode);
  const setViewMode = useCagedStore((s) => s.setViewMode);
  const displayMode = useCagedStore((s) => s.displayMode);
  const setDisplayMode = useCagedStore((s) => s.setDisplayMode);
  const scaleId = useCagedStore((s) => s.scaleId);
  const setScale = useCagedStore((s) => s.setScale);
  const toneFilter = useCagedStore((s) => s.toneFilter);
  const setToneFilter = useCagedStore((s) => s.setToneFilter);
  const exerciseKind = useCagedStore((s) => s.exerciseKind);
  const setExerciseKind = useCagedStore((s) => s.setExerciseKind);
  const hidden = useCagedStore((s) => s.hidden);
  const setHidden = useCagedStore((s) => s.setHidden);
  const speedMode = useCagedStore((s) => s.speedMode);
  const setSpeedMode = useCagedStore((s) => s.setSpeedMode);
  const restartExercise = useCagedStore((s) => s.restartExercise);
  const nextExercise = useCagedStore((s) => s.nextExercise);

  const showScalePicker = viewMode === 'shape_scale' || viewMode === 'compare' || exerciseKind === 'play_scale';
  const showToneFilter = viewMode === 'shape';
  const exerciseActive = exerciseKind !== 'off';

  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-bg-line bg-bg-panel/60 px-5 py-2.5">
      {/* Root */}
      <div className="flex items-center gap-1.5">
        <span className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">Root</span>
        <select
          value={rootPc}
          onChange={(e) => setRoot(Number(e.target.value) as PitchClass)}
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

      {/* Shape selector */}
      <div className="flex items-center gap-1.5">
        <span className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">Shape</span>
        <div className="inline-flex items-center gap-0 rounded-md border border-bg-line bg-bg-raised p-0.5">
          {CAGED_ORDER.map((id) => {
            const sel = id === shapeId;
            return (
              <button
                key={id}
                onClick={() => setShape(id)}
                className={[
                  'w-7 rounded font-mono text-[11px] py-1 transition',
                  sel
                    ? 'bg-accent/15 text-accent'
                    : 'text-ink-dim hover:text-ink',
                ].join(' ')}
                title={`${id}-shape`}
              >
                {id}
              </button>
            );
          })}
        </div>
        <div className="ml-1 flex items-center gap-0.5">
          <button
            onClick={cyclePrev}
            className="rounded-md border border-bg-line bg-bg-raised px-1.5 py-0.5 font-mono text-[10px] text-ink-dim hover:border-accent/40 hover:text-accent"
            title="Previous shape in cycle"
          >
            ←
          </button>
          <button
            onClick={cycleNext}
            className="rounded-md border border-bg-line bg-bg-raised px-1.5 py-0.5 font-mono text-[10px] text-ink-dim hover:border-accent/40 hover:text-accent"
            title={`Next shape (${shapeId} → ${CagedNextLabel(shapeId)})`}
          >
            →
          </button>
        </div>
      </div>

      <Divider />

      {/* View mode */}
      <Pillbox<CagedViewMode>
        label="View"
        value={viewMode}
        options={VIEW_OPTIONS}
        onChange={setViewMode}
      />

      {/* Scale picker — visible when scale is in play */}
      {showScalePicker && (
        <>
          <Divider />
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">
              Scale
            </span>
            <select
              value={scaleId}
              onChange={(e) => setScale(e.target.value)}
              className="rounded-md border border-bg-line bg-bg-raised px-2 py-1 text-xs text-ink hover:border-accent/40 focus:border-accent focus:outline-none"
            >
              {SCALE_LIST.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </>
      )}

      {/* Chord-tone filter — visible only in shape mode */}
      {showToneFilter && (
        <>
          <Divider />
          <Pillbox<ChordToneFilter>
            label="Tones"
            value={toneFilter}
            options={TONE_OPTIONS}
            onChange={setToneFilter}
          />
        </>
      )}

      <Divider />

      {/* Display mode */}
      <Pillbox<CagedDisplayMode>
        label="Show"
        value={displayMode}
        options={DISPLAY_OPTIONS}
        onChange={setDisplayMode}
      />

      <Divider />

      {/* Exercise kind */}
      <Pillbox<CagedExerciseKind | 'off'>
        label="Drill"
        value={exerciseKind}
        options={EXERCISE_OPTIONS}
        onChange={setExerciseKind}
      />

      <div className="flex-1" />

      {/* Memory + speed toggles — only meaningful with a drill running */}
      {exerciseActive && (
        <>
          <Toggle
            label="Hidden"
            hint="Memory mode — hide target highlights until reveal"
            on={hidden}
            onChange={setHidden}
          />
          <Toggle
            label="Speed"
            hint="Show response time + auto-advance"
            on={speedMode}
            onChange={setSpeedMode}
          />
          <Divider />
          <button
            onClick={restartExercise}
            className="rounded-md border border-bg-line bg-bg-raised px-3 py-1.5 text-xs text-ink-dim transition hover:border-accent/40 hover:text-accent"
          >
            Restart
          </button>
          <button
            onClick={nextExercise}
            className="rounded-md border border-accent/40 bg-accent/10 px-3 py-1.5 text-xs font-medium text-accent transition hover:bg-accent/15"
          >
            Next
          </button>
        </>
      )}
    </div>
  );
}

function CagedNextLabel(id: CagedShapeId): string {
  const idx = CAGED_ORDER.indexOf(id);
  return CAGED_ORDER[(idx + 1) % CAGED_ORDER.length];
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
