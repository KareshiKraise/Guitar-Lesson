/**
 * Pure CAGED exercise validator. The caller resolves `expectedMidis` from
 * the active shape + exercise kind and passes them in — keeps the validator
 * instrument-agnostic at the same level as the interval validator.
 */

import type { CagedExercise, CagedProgress } from './types';
import type { PlayedNote } from '../exercises/validator';

export type CagedOutcome =
  | { kind: 'correct'; newlyCompleted: number[]; done: boolean; responseMs: number | null }
  | { kind: 'redundant' }
  | { kind: 'incorrect' };

export function initialCagedProgress(): CagedProgress {
  return {
    completedMidis: [],
    done: false,
    responseMs: [],
    questionStartedAt: Date.now(),
    correct: 0,
    incorrect: 0,
  };
}

interface ValidateArgs {
  exercise: CagedExercise;
  progress: CagedProgress;
  played: PlayedNote;
  expectedMidis: number[];
  now?: number;
}

export function validateCagedPlayed(args: ValidateArgs): {
  outcome: CagedOutcome;
  next: CagedProgress;
} {
  const { progress, played, expectedMidis } = args;
  const now = args.now ?? Date.now();

  if (progress.done) {
    return { outcome: { kind: 'redundant' }, next: progress };
  }
  if (!expectedMidis.includes(played.midi)) {
    return {
      outcome: { kind: 'incorrect' },
      next: { ...progress, incorrect: progress.incorrect + 1 },
    };
  }
  if (progress.completedMidis.includes(played.midi)) {
    return { outcome: { kind: 'redundant' }, next: progress };
  }
  const completed = [...progress.completedMidis, played.midi];
  const done = completed.length >= expectedMidis.length;
  const responseMs = now - progress.questionStartedAt;
  return {
    outcome: { kind: 'correct', newlyCompleted: [played.midi], done, responseMs },
    next: {
      ...progress,
      completedMidis: completed,
      done,
      correct: progress.correct + 1,
      responseMs: [...progress.responseMs, responseMs],
      questionStartedAt: now,
    },
  };
}

export interface CagedStats {
  total: number;
  correct: number;
  incorrect: number;
  averageMs: number | null;
  bestMs: number | null;
}

export function computeCagedStats(progress: CagedProgress): CagedStats {
  const samples = progress.responseMs;
  return {
    total: progress.correct + progress.incorrect,
    correct: progress.correct,
    incorrect: progress.incorrect,
    averageMs:
      samples.length === 0
        ? null
        : Math.round(samples.reduce((a, b) => a + b, 0) / samples.length),
    bestMs: samples.length === 0 ? null : Math.min(...samples),
  };
}
