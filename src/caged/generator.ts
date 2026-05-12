/**
 * Build CAGED exercise instances from settings. The generator stays pure —
 * it only produces the exercise descriptor; expected-MIDI resolution happens
 * in `geometry.ts` and is invoked by the store at consume time.
 */

import { CAGED_ORDER, type CagedShapeId } from '../music-theory/caged';
import { ALL_PITCH_CLASSES } from '../music-theory/notes';
import type { PitchClass } from '../music-theory/types';
import type { CagedExercise, CagedExerciseKind } from './types';

let counter = 0;
const idFor = (k: string) => `${k}-${++counter}`;

const pick = <T>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

export interface GeneratorOptions {
  kind?: CagedExerciseKind;
  /** Pin a root, otherwise random. */
  rootPc?: PitchClass;
  /** Pin a shape, otherwise random. */
  shapeId?: CagedShapeId;
  /** Avoid repeating the last exercise's root. */
  excludeRootPc?: PitchClass | null;
  /** Avoid repeating the last exercise's shape. */
  excludeShapeId?: CagedShapeId | null;
  /** Scale for play_scale (default major). */
  scaleId?: string;
}

export function generateCagedExercise(opts: GeneratorOptions = {}): CagedExercise {
  const kind: CagedExerciseKind = opts.kind ?? pick<CagedExerciseKind>([
    'find_roots',
    'find_thirds',
    'find_fifths',
  ]);
  const rootPc =
    opts.rootPc ??
    pick(
      ALL_PITCH_CLASSES.filter((pc) =>
        opts.excludeRootPc != null ? pc !== opts.excludeRootPc : true,
      ),
    );
  const shapeId =
    opts.shapeId ??
    pick(
      CAGED_ORDER.filter((s) =>
        opts.excludeShapeId != null ? s !== opts.excludeShapeId : true,
      ),
    );

  const exercise: CagedExercise = {
    id: idFor(kind),
    kind,
    rootPc,
    shapeId,
  };
  if (kind === 'play_scale') {
    exercise.scaleId = opts.scaleId ?? 'ionian';
  }
  if (kind === 'find_roots') exercise.targetRole = 'R';
  if (kind === 'find_thirds') exercise.targetRole = '3';
  if (kind === 'find_fifths') exercise.targetRole = '5';
  return exercise;
}
