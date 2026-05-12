/**
 * Pure validation for interval drills.
 *
 * The caller is responsible for resolving `expectedMidis` (instrument-aware)
 * and passing them in. The validator never reaches into instrument geometry
 * itself — it just compares MIDIs.
 */

import { intervalByName } from '../music-theory/intervals';
import type { PlayedNote } from '../exercises/validator';
import type {
  IntervalDrill,
  IntervalProgress,
  ResponseStats,
} from './types';

export type IntervalOutcome =
  | { kind: 'correct'; newlyCompleted: number[]; done: boolean; responseMs: number | null }
  | { kind: 'redundant' }
  | { kind: 'incorrect' };

export function initialIntervalProgress(): IntervalProgress {
  return {
    completedMidis: [],
    currentStep: 0,
    done: false,
    responseMs: [],
    questionStartedAt: Date.now(),
    correct: 0,
    incorrect: 0,
  };
}

interface ValidateArgs {
  drill: IntervalDrill;
  progress: IntervalProgress;
  played: PlayedNote;
  /** Pre-resolved valid target MIDIs for the active drill + instrument. */
  expectedMidis: number[];
  /** Now timestamp (ms) — injected for deterministic testing. */
  now?: number;
}

export function validateIntervalPlayed(args: ValidateArgs): {
  outcome: IntervalOutcome;
  next: IntervalProgress;
} {
  const { drill, progress, played, expectedMidis } = args;
  const now = args.now ?? Date.now();

  if (progress.done) {
    return { outcome: { kind: 'redundant' }, next: progress };
  }

  if (drill.kind === 'find_interval') {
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

  if (drill.kind === 'interval_sequence') {
    // Each step is computed from the previous correct MIDI (or root for step 0).
    const anchor =
      progress.completedMidis.length === 0
        ? drill.rootMidi
        : progress.completedMidis[progress.completedMidis.length - 1];
    const stepInterval = drill.steps[progress.currentStep];
    const semitones = intervalByName(stepInterval).semitones;
    const expected =
      drill.direction === 'down' ? anchor - semitones : anchor + semitones;
    if (played.midi !== expected) {
      return {
        outcome: { kind: 'incorrect' },
        next: { ...progress, incorrect: progress.incorrect + 1 },
      };
    }
    const nextStep = progress.currentStep + 1;
    const done = nextStep >= drill.steps.length;
    const responseMs = now - progress.questionStartedAt;
    return {
      outcome: { kind: 'correct', newlyCompleted: [played.midi], done, responseMs },
      next: {
        ...progress,
        currentStep: nextStep,
        completedMidis: [...progress.completedMidis, played.midi],
        done,
        correct: progress.correct + 1,
        responseMs: [...progress.responseMs, responseMs],
        questionStartedAt: now,
      },
    };
  }

  // identify_interval / compare_intervals are answered via UI buttons,
  // not by playing notes — mic input is treated as redundant.
  return { outcome: { kind: 'redundant' }, next: progress };
}

/**
 * Identification answer flow — for `identify_interval`. Pure.
 * Returns the next progress and an outcome reflecting whether the picked
 * interval matched the drill's actual semitone distance.
 */
export function validateIntervalIdentification(args: {
  drill: Extract<IntervalDrill, { kind: 'identify_interval' }>;
  progress: IntervalProgress;
  /** Interval the user clicked (semitones). */
  pickedSemitones: number;
  now?: number;
}): { outcome: IntervalOutcome; next: IntervalProgress } {
  const { drill, progress, pickedSemitones } = args;
  const now = args.now ?? Date.now();
  const actual = drill.targetMidi - drill.rootMidi;
  const responseMs = now - progress.questionStartedAt;
  if (actual === pickedSemitones) {
    return {
      outcome: { kind: 'correct', newlyCompleted: [], done: true, responseMs },
      next: {
        ...progress,
        done: true,
        correct: progress.correct + 1,
        responseMs: [...progress.responseMs, responseMs],
      },
    };
  }
  return {
    outcome: { kind: 'incorrect' },
    next: {
      ...progress,
      incorrect: progress.incorrect + 1,
    },
  };
}

export function computeStats(progress: IntervalProgress): ResponseStats {
  const total = progress.correct + progress.incorrect;
  const samples = progress.responseMs;
  const averageMs =
    samples.length === 0
      ? null
      : Math.round(samples.reduce((a, b) => a + b, 0) / samples.length);
  const bestMs = samples.length === 0 ? null : Math.min(...samples);
  return {
    total,
    correct: progress.correct,
    incorrect: progress.incorrect,
    averageMs,
    bestMs,
  };
}
