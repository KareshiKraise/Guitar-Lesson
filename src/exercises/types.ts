import type { PitchClass } from '../music-theory/types';

export type ExerciseKind = 'find_all' | 'sequence';

interface BaseExercise {
  id: string;
  kind: ExerciseKind;
  title: string;
  subtitle: string;
}

export interface FindAllExercise extends BaseExercise {
  kind: 'find_all';
  /** The pitch class the user must locate everywhere within the active instrument's range. */
  target: PitchClass;
}

export interface SequenceExercise extends BaseExercise {
  kind: 'sequence';
  /** Ordered pitch classes the user must play. */
  steps: PitchClass[];
}

export type Exercise = FindAllExercise | SequenceExercise;

/**
 * Progress state. MIDI-based so it transfers cleanly across instruments —
 * a guitar position and a keyboard key share a MIDI number.
 */
export interface ExerciseProgress {
  /** MIDIs the user has correctly played. */
  completedMidis: number[];
  /** For sequence exercises — index of the next expected step. */
  currentStep: number;
  done: boolean;
}
