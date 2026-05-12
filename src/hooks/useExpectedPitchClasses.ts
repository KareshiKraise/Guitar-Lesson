import { useMemo } from 'react';
import { useAppStore } from '../store/appStore';
import { useExploreStore } from '../explore/store';
import { useIntervalStore, expectedIntervalPitchClasses } from '../intervals/store';
import { useCagedStore, expectedCagedPitchClasses } from '../caged/store';
import { CHORDS } from '../music-theory/chords';
import { SCALES, pitchesFor } from '../music-theory/scales';
import type { PitchClass } from '../music-theory/types';

/**
 * Returns the pitch classes that the active context expects to hear. Used by
 * the stabilization pipeline as a soft bias — readings outside this set get a
 * confidence penalty.
 *
 * Returns null when there's nothing meaningful to bias toward (compare view,
 * completed exercises, etc).
 */
export function useExpectedPitchClasses(): PitchClass[] | null {
  const mode = useAppStore((s) => s.mode);
  const exercise = useAppStore((s) => s.exercise);
  const progress = useAppStore((s) => s.progress);

  const exploreView = useExploreStore((s) => s.view);
  const scaleSel = useExploreStore((s) => s.scale);
  const chordSel = useExploreStore((s) => s.chord);

  const intervalDrill = useIntervalStore((s) => s.drill);
  const cagedShapeId = useCagedStore((s) => s.shapeId);
  const cagedRootPc = useCagedStore((s) => s.rootPc);
  const cagedExercise = useCagedStore((s) => s.exercise);

  return useMemo(() => {
    if (mode === 'intervals') {
      return expectedIntervalPitchClasses(intervalDrill);
    }
    if (mode === 'caged') {
      return expectedCagedPitchClasses({
        shapeId: cagedShapeId,
        rootPc: cagedRootPc,
        exercise: cagedExercise,
      });
    }
    if (mode === 'practice') {
      if (progress.done) return null;
      if (exercise.kind === 'find_all') return [exercise.target];
      return [exercise.steps[progress.currentStep]];
    }

    // explore mode — bias toward whatever the user is studying.
    if (exploreView === 'scale') {
      const scale = SCALES[scaleSel.scaleId];
      return scale ? pitchesFor(scale, scaleSel.rootPc) : null;
    }
    if (exploreView === 'chord') {
      const chord = CHORDS[chordSel.chordId];
      if (!chord) return null;
      return chord.intervals.map(
        (iv) => (((chordSel.rootPc + iv) % 12) + 12) % 12 as PitchClass,
      );
    }
    return null;
  }, [mode, exercise, progress, exploreView, scaleSel, chordSel, intervalDrill, cagedShapeId, cagedRootPc, cagedExercise]);
}
