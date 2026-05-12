/**
 * Public types for the CAGED training engine.
 *
 * Mirrors the `intervals/` engine's shape: discriminated-union drills,
 * shared progress shape, instrument-aware target resolution living outside
 * the validator itself.
 */

import type { PitchClass } from '../music-theory/types';
import type { CagedShapeId, CagedRole } from '../music-theory/caged';

/** What the CAGED view is currently showing. */
export type CagedViewMode =
  | 'shape'          // Only the chord-tone cells of the active shape.
  | 'shape_scale'    // Active shape with a scale overlaid around it.
  | 'connection'     // Active shape + the next shape in the cycle.
  | 'compare';       // Major triad vs minor / pentatonic overlay (same shape).

/** Subset of chord tones to emphasize in `shape` mode. */
export type ChordToneFilter = 'all' | 'R' | '3' | '5';

/** Display flavor for the labels on each rendered note. */
export type CagedDisplayMode = 'name' | 'interval' | 'degree';

/** Exercise families available within CAGED. */
export type CagedExerciseKind =
  | 'find_roots'      // Play every root inside the shape.
  | 'find_thirds'     // Play every major 3rd inside the shape.
  | 'find_fifths'     // Play every perfect 5th inside the shape.
  | 'play_scale'      // Play the overlaid scale across the shape's region.
  | 'shape_transition'; // Connect this shape to the next via shared tones.

export interface CagedExercise {
  id: string;
  kind: CagedExerciseKind;
  rootPc: PitchClass;
  shapeId: CagedShapeId;
  /** For play_scale: which scale to traverse. */
  scaleId?: string;
  /** Role being hunted for find_roots/thirds/fifths drills. */
  targetRole?: CagedRole;
}

export interface CagedProgress {
  /** MIDIs the user has correctly played for the current exercise. */
  completedMidis: number[];
  done: boolean;
  responseMs: number[];
  questionStartedAt: number;
  correct: number;
  incorrect: number;
}

/** A concrete cell + resolved MIDI on the active tuning. */
export interface ResolvedShapeCell {
  stringIdx: number;
  fret: number;
  midi: number;
  pitchClass: PitchClass;
  role: CagedRole;
  isAnchor: boolean;
}

/** Resolved scale-overlay note (in the shape's neck region). */
export interface ResolvedScaleNote {
  stringIdx: number;
  fret: number;
  midi: number;
  pitchClass: PitchClass;
  /** Scale degree label, e.g. "1","b3","5". */
  degree: string;
  /** True if this note is also a chord tone of the active shape. */
  isChordTone: boolean;
  /** Chord tone role if `isChordTone`. */
  role?: CagedRole;
}
