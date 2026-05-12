import type { PitchClass } from '../music-theory/types';
import type { Exercise, ExerciseProgress } from './types';

export interface PlayedNote {
  midi: number;
  pitchClass: PitchClass;
}

export type ValidationOutcome =
  | { kind: 'correct'; /** MIDIs newly added to completed this turn. */ newlyCompleted: number[]; done: boolean }
  | { kind: 'redundant' }
  | { kind: 'incorrect' };

export function initialProgress(_exercise: Exercise): ExerciseProgress {
  return {
    completedMidis: [],
    currentStep: 0,
    done: false,
  };
}

/**
 * Pure validator. The caller (store) supplies `expectedMidis` so the
 * "done" check is instrument-aware without coupling the validator itself
 * to any instrument geometry.
 */
export function validatePlayed(
  exercise: Exercise,
  progress: ExerciseProgress,
  played: PlayedNote,
  expectedMidis: number[],
): { outcome: ValidationOutcome; next: ExerciseProgress } {
  if (progress.done) {
    return { outcome: { kind: 'redundant' }, next: progress };
  }

  if (exercise.kind === 'find_all') {
    if (played.pitchClass !== exercise.target) {
      return { outcome: { kind: 'incorrect' }, next: progress };
    }
    // Only count MIDIs that exist on the active instrument.
    if (!expectedMidis.includes(played.midi)) {
      return { outcome: { kind: 'redundant' }, next: progress };
    }
    if (progress.completedMidis.includes(played.midi)) {
      return { outcome: { kind: 'redundant' }, next: progress };
    }
    const completed = [...progress.completedMidis, played.midi];
    const done = completed.length >= expectedMidis.length;
    return {
      outcome: { kind: 'correct', newlyCompleted: [played.midi], done },
      next: { ...progress, completedMidis: completed, done },
    };
  }

  // sequence
  const expected = exercise.steps[progress.currentStep];
  if (played.pitchClass !== expected) {
    return { outcome: { kind: 'incorrect' }, next: progress };
  }
  const nextStep = progress.currentStep + 1;
  const done = nextStep >= exercise.steps.length;
  return {
    outcome: { kind: 'correct', newlyCompleted: [], done },
    next: { ...progress, currentStep: nextStep, done },
  };
}
