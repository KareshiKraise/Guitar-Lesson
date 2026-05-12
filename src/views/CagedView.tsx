import { useEffect, useMemo } from 'react';
import { useAppStore, getActiveTuning } from '../store/appStore';
import { GuitarRenderer } from '../instruments/guitar/GuitarRenderer';
import { KeyboardRenderer } from '../instruments/keyboard/KeyboardRenderer';
import {
  buildCagedVoicing,
  expectedCagedMidis,
  selectAnchorFret,
  useCagedStore,
} from '../caged';
import { CAGED_SHAPES } from '../music-theory/caged';
import type { FeedbackFlash } from '../instruments/types';
import { CagedToolbar } from './caged/Toolbar';
import { CagedSidePanel } from './caged/SidePanel';
import { CagedBottomPanel } from './caged/BottomPanel';
import { nameOf } from '../music-theory/notes';

export function CagedView() {
  const shapeId = useCagedStore((s) => s.shapeId);
  const rootPc = useCagedStore((s) => s.rootPc);
  const viewMode = useCagedStore((s) => s.viewMode);
  const displayMode = useCagedStore((s) => s.displayMode);
  const scaleId = useCagedStore((s) => s.scaleId);
  const toneFilter = useCagedStore((s) => s.toneFilter);
  const exercise = useCagedStore((s) => s.exercise);
  const progress = useCagedStore((s) => s.progress);
  const hidden = useCagedStore((s) => s.hidden);
  const speedMode = useCagedStore((s) => s.speedMode);
  const feedback = useCagedStore((s) => s.feedback);
  const reveal = useCagedStore((s) => s.revealAnswers);
  const nextExercise = useCagedStore((s) => s.nextExercise);
  const registerUserPlay = useCagedStore((s) => s.registerUserPlay);

  const instrument = useAppStore((s) => s.instrument);
  const detectedMidi = useAppStore((s) => s.lastReading?.midi ?? null);
  const tuningId = useAppStore((s) => s.guitarTuningId);

  // Mirror IntervalView: when instrument or tuning changes, refresh exercise.
  useEffect(() => {
    const s = useCagedStore.getState();
    if (s.exerciseKind !== 'off') s.nextExercise();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [instrument, tuningId]);

  // Speed mode auto-advance — same UX as intervals.
  useEffect(() => {
    if (!speedMode || !progress.done || !exercise) return;
    const t = setTimeout(() => nextExercise(), 1200);
    return () => clearTimeout(t);
  }, [speedMode, progress.done, exercise?.id, nextExercise]);

  const tuning = useMemo(
    () => getActiveTuning(useAppStore.getState()),
    [tuningId],
  );

  const expectedMidis = useMemo(
    () => (exercise ? expectedCagedMidis(exercise) : []),
    [exercise, tuningId, instrument],
  );

  const voicing = useMemo(() => {
    return buildCagedVoicing({
      shapeId,
      rootPc,
      viewMode,
      displayMode,
      scaleId,
      toneFilter,
      tuning,
      exercise: exercise
        ? {
            kind: exercise.kind,
            expectedMidis,
            completedMidis: progress.completedMidis,
            hideTargets: hidden,
          }
        : undefined,
    });
  }, [shapeId, rootPc, viewMode, displayMode, scaleId, toneFilter, tuning, exercise, expectedMidis, progress.completedMidis, hidden]);

  const flash: FeedbackFlash | null = feedback
    ? { tick: feedback.tick, kind: feedback.kind, midi: feedback.midi }
    : null;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <CagedToolbar />
      <ShapeHeader />

      <div className="flex min-h-0 flex-1 gap-4 px-4 py-4">
        <main className="flex min-w-0 flex-1 flex-col gap-3">
          {instrument === 'guitar' ? (
            <GuitarRenderer
              voicing={voicing}
              displayMode={displayMode === 'name' ? 'name' : 'interval'}
              detectedMidi={detectedMidi}
              feedback={flash}
              onUserPlay={(midi) => {
                if (exercise) registerUserPlay(midi);
              }}
            />
          ) : (
            <div className="flex flex-col gap-3">
              <div className="rounded-md border border-warn/30 bg-warn/5 px-3 py-2 text-xs text-warn">
                CAGED is a guitar-specific framework. The keyboard view below
                shows the equivalent harmony, but shape geometry only makes
                sense on a fretted instrument — switch to guitar for the full
                feature set.
              </div>
              <KeyboardRenderer
                voicing={voicing}
                displayMode={displayMode === 'name' ? 'name' : 'interval'}
                detectedMidi={detectedMidi}
                feedback={flash}
                onUserPlay={(midi) => {
                  if (exercise) registerUserPlay(midi);
                }}
              />
            </div>
          )}

          {hidden && (
            <div className="flex justify-center">
              <button
                onClick={reveal}
                className="rounded-full border border-warn/40 bg-warn/10 px-4 py-1.5 text-xs font-medium text-warn transition hover:bg-warn/15"
              >
                Reveal targets
              </button>
            </div>
          )}
        </main>

        <aside className="hidden w-[340px] shrink-0 lg:block">
          <CagedSidePanel />
        </aside>
      </div>

      <footer className="border-t border-bg-line bg-bg-panel/70 px-5 py-3 backdrop-blur-sm">
        <CagedBottomPanel />
      </footer>
    </div>
  );
}

function ShapeHeader() {
  const shapeId = useCagedStore((s) => s.shapeId);
  const rootPc = useCagedStore((s) => s.rootPc);
  const viewMode = useCagedStore((s) => s.viewMode);
  const anchorFret = useCagedStore(selectAnchorFret);
  const shape = CAGED_SHAPES[shapeId];

  const modeCopy =
    viewMode === 'shape'
      ? 'Chord tones only'
      : viewMode === 'shape_scale'
        ? 'Shape with scale overlay'
        : viewMode === 'connection'
          ? `Connecting into the ${shape.nextShape}-shape`
          : 'Comparison overlay';

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-bg-line bg-bg-panel/40 px-5 py-2.5">
      <div className="min-w-0">
        <div className="truncate text-sm text-ink">
          {nameOf(rootPc)} {shape.name}{' '}
          <span className="text-ink-dim">· anchor fret {anchorFret}</span>
        </div>
        <div className="truncate text-xs text-ink-dim">{modeCopy}</div>
      </div>
      <div className="flex items-center gap-2">
        <span className="rounded-md border border-accent/30 bg-accent/5 px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-accent">
          CAGED
        </span>
      </div>
    </div>
  );
}
