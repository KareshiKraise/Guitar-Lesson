import { useMemo } from 'react';
import { useAppStore, expectedMidisFor } from '../store/appStore';
import { DetectedNote } from '../ui/DetectedNote';
import { Progress } from '../ui/Progress';
import { nameOf } from '../music-theory/notes';
import { getInstrument } from '../instruments/registry';
import type { PitchClass } from '../music-theory/types';

export function PracticeView() {
  const exercise = useAppStore((s) => s.exercise);
  const progress = useAppStore((s) => s.progress);
  const lastReading = useAppStore((s) => s.lastReading);
  const feedback = useAppStore((s) => s.feedback);
  const restart = useAppStore((s) => s.restartExercise);
  const next = useAppStore((s) => s.nextExercise);
  const instrumentId = useAppStore((s) => s.instrument);
  const registerUserPlay = useAppStore((s) => s.registerUserPlay);

  const instrument = getInstrument(instrumentId);
  const Renderer = instrument.Renderer;

  const targetPitchClasses = useMemo<PitchClass[]>(() => {
    if (exercise.kind === 'find_all') return [exercise.target];
    if (progress.done) return [];
    return [exercise.steps[progress.currentStep]];
  }, [exercise, progress]);

  const completedMidis = useMemo(
    () => new Set(progress.completedMidis),
    [progress.completedMidis],
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-bg-line bg-bg-panel/60 px-5 py-2.5">
        <div className="min-w-0">
          <div className="truncate text-sm text-ink">{exercise.title}</div>
          <div className="truncate text-xs text-ink-dim">{exercise.subtitle}</div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={restart}
            className="rounded-md border border-bg-line bg-bg-raised px-3 py-1.5 text-xs text-ink-dim transition hover:border-accent/40 hover:text-accent"
          >
            Restart
          </button>
          <button
            onClick={next}
            className="rounded-md border border-accent/40 bg-accent/10 px-3 py-1.5 text-xs font-medium text-accent transition hover:bg-accent/15"
          >
            Next exercise
          </button>
        </div>
      </div>

      <main className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 px-4 py-4">
        <div className="w-full max-w-[1500px]">
          <Renderer
            targetPitchClasses={targetPitchClasses}
            completedMidis={completedMidis}
            detectedMidi={lastReading?.midi ?? null}
            feedback={feedback}
            onUserPlay={registerUserPlay}
          />
          <ExerciseHint />
        </div>
      </main>

      <footer className="grid grid-cols-1 items-center gap-4 border-t border-bg-line bg-bg-panel/70 px-5 py-3 backdrop-blur-sm md:grid-cols-2">
        <DetectedNote />
        <div className="flex justify-end">
          <Progress />
        </div>
      </footer>
    </div>
  );
}

function ExerciseHint() {
  const exercise = useAppStore((s) => s.exercise);
  const progress = useAppStore((s) => s.progress);
  const instrumentId = useAppStore((s) => s.instrument);
  const total = useAppStore((s) => expectedMidisFor(s).length);
  const inst = getInstrument(instrumentId);

  const text = (() => {
    if (progress.done) return 'Exercise complete — press Next to continue.';
    if (exercise.kind === 'find_all') {
      return `Find every ${nameOf(exercise.target)} on the ${inst.name.toLowerCase()} — ${total} octaves.`;
    }
    const remaining = exercise.steps.slice(progress.currentStep);
    return `Play in order — next: ${remaining.map((p) => nameOf(p)).join(' → ')}`;
  })();
  return <div className="mt-3 text-center text-xs text-ink-dim">{text}</div>;
}
