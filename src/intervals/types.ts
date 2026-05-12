/**
 * Interval training engine types.
 *
 * The engine is intentionally separate from `src/exercises/` (the
 * find-all / sequence engine). Interval drills carry richer state — an
 * anchored root MIDI, an interval, a direction, a positional constraint —
 * and use a different validator that reasons in semitone distances rather
 * than pitch-class membership.
 */

import type { PitchClass } from '../music-theory/types';
import type { IntervalName } from '../music-theory/intervals';

/** Drill family the engine exposes. */
export type IntervalDrillKind =
  | 'find_interval' // Find every position of interval X from root R
  | 'identify_interval' // Target highlighted; user names the interval (button)
  | 'interval_sequence' // Play a chain of intervals from a root
  | 'compare_intervals'; // Static visualization comparing two intervals

/** Whether targets are reached above, below, or in either direction. */
export type IntervalDirection = 'up' | 'down' | 'either';

/**
 * Spatial constraint for guitar play. Keyboard ignores all but `any`.
 * Resolved against the active instrument by `positionFilter.ts`.
 */
export type PositionConstraint =
  | 'any'
  | 'one_string'
  | 'adjacent_strings'
  | 'low_strings'
  | 'high_strings';

export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';

interface BaseDrill {
  id: string;
  kind: IntervalDrillKind;
  rootPc: PitchClass;
  /** Anchored root MIDI. Always set so the renderer can highlight ONE root. */
  rootMidi: number;
  difficulty: DifficultyLevel;
  /** Hidden-answer mode — UI omits target highlights until reveal. */
  hidden: boolean;
}

export interface FindIntervalDrill extends BaseDrill {
  kind: 'find_interval';
  interval: IntervalName;
  direction: IntervalDirection;
  constraint: PositionConstraint;
}

export interface IdentifyIntervalDrill extends BaseDrill {
  kind: 'identify_interval';
  /** The target MIDI the user must identify as an interval. */
  targetMidi: number;
}

export interface IntervalSequenceDrill extends BaseDrill {
  kind: 'interval_sequence';
  /** Ordered intervals; user plays each from the previous note. */
  steps: IntervalName[];
  direction: IntervalDirection;
}

export interface CompareIntervalsDrill extends BaseDrill {
  kind: 'compare_intervals';
  a: IntervalName;
  b: IntervalName;
}

export type IntervalDrill =
  | FindIntervalDrill
  | IdentifyIntervalDrill
  | IntervalSequenceDrill
  | CompareIntervalsDrill;

/* ----------------------------- progress -------------------------------- */

export interface IntervalProgress {
  /** MIDIs the user has correctly played for the current drill. */
  completedMidis: number[];
  /** For sequences — index of the next expected step. */
  currentStep: number;
  done: boolean;
  /** Optional response-time samples (ms) for the current drill. */
  responseMs: number[];
  /** Last-question epoch ms; used to compute response time. */
  questionStartedAt: number;
  /** Tally of correct vs incorrect answers across the session. */
  correct: number;
  incorrect: number;
}

export interface ResponseStats {
  total: number;
  correct: number;
  incorrect: number;
  averageMs: number | null;
  bestMs: number | null;
}
