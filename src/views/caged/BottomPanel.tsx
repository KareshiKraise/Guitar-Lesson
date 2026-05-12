import { useMemo } from 'react';
import { useAppStore } from '../../store/appStore';
import { nameOf, noteFromMidi, pitchClassOf } from '../../music-theory/notes';
import {
  expectedCagedMidis,
  selectCagedStats,
  useCagedStore,
} from '../../caged/store';
import { CAGED_SHAPES } from '../../music-theory/caged';

export function CagedBottomPanel() {
  const exercise = useCagedStore((s) => s.exercise);
  const exerciseKind = useCagedStore((s) => s.exerciseKind);
  const progress = useCagedStore((s) => s.progress);
  const stats = useCagedStore(selectCagedStats);
  const speedMode = useCagedStore((s) => s.speedMode);
  const shapeId = useCagedStore((s) => s.shapeId);
  const rootPc = useCagedStore((s) => s.rootPc);

  const detected = useAppStore((s) => s.lastReading);

  const expected = useMemo(
    () => (exercise ? expectedCagedMidis(exercise) : []),
    [exercise],
  );

  const totalTargets = expected.length;
  const found = progress.completedMidis.length;

  return (
    <div className="flex flex-wrap items-center gap-4">
      <Detected />

      <div className="h-6 w-px bg-bg-line" />

      {exerciseKind === 'off' ? (
        <div className="text-xs text-ink-dim">
          Pure visualization — turn on a <span className="text-ink">Drill</span>{' '}
          to play through {nameOf(rootPc)} {CAGED_SHAPES[shapeId].name} with
          mic feedback.
        </div>
      ) : (
        <>
          <ProgressBar found={found} total={totalTargets} />

          <div className="font-mono text-[11px] tabular-nums text-ink-dim">
            <span className="text-ok">{stats.correct}</span> /{' '}
            <span className="text-bad">{stats.incorrect}</span>{' '}
            <span className="text-ink-mute">correct / incorrect</span>
          </div>

          {speedMode && stats.averageMs != null && (
            <div className="font-mono text-[11px] tabular-nums text-ink-dim">
              avg {stats.averageMs}ms
              {stats.bestMs != null && (
                <>
                  {' · '}best {stats.bestMs}ms
                </>
              )}
            </div>
          )}

          {progress.done && (
            <span className="rounded-md border border-ok/40 bg-ok/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-ok">
              Complete
            </span>
          )}
        </>
      )}

      <div className="flex-1" />

      <div className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">
        {detected?.note?.name
          ? `Last: ${detected.note.name}${detected.note.octave}`
          : 'Idle'}
      </div>
    </div>
  );
}

function Detected() {
  const reading = useAppStore((s) => s.lastReading);
  if (!reading)
    return (
      <span className="font-mono text-[11px] text-ink-mute">No input</span>
    );
  const note = noteFromMidi(reading.midi);
  const pc = pitchClassOf(reading.midi);
  return (
    <div className="flex items-baseline gap-2">
      <span className="font-mono text-sm text-ink">{note.name}{note.octave}</span>
      <span className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">
        pc {pc} · midi {reading.midi}
      </span>
    </div>
  );
}

function ProgressBar({ found, total }: { found: number; total: number }) {
  const pct = total === 0 ? 0 : Math.min(1, found / total);
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-32 overflow-hidden rounded-full bg-bg-raised">
        <div
          className="h-full bg-accent transition-[width] duration-200"
          style={{ width: `${pct * 100}%` }}
        />
      </div>
      <span className="font-mono text-[11px] tabular-nums text-ink-dim">
        {found} / {total}
      </span>
    </div>
  );
}
