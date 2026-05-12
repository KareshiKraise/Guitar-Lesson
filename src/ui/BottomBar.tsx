import { useAppStore } from '../store/appStore';
import { DetectedNote } from './DetectedNote';
import { Progress } from './Progress';

export function BottomBar() {
  const restart = useAppStore((s) => s.restartExercise);
  const next = useAppStore((s) => s.nextExercise);

  return (
    <footer className="grid grid-cols-1 items-center gap-4 border-t border-bg-line bg-bg-panel/70 px-5 py-3 backdrop-blur-sm md:grid-cols-3">
      <div className="flex justify-start">
        <DetectedNote />
      </div>
      <div className="flex justify-center">
        <Progress />
      </div>
      <div className="flex items-center justify-end gap-2">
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
    </footer>
  );
}
