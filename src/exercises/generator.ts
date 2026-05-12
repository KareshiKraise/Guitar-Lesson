import { ALL_PITCH_CLASSES, nameOf } from '../music-theory/notes';
import type { PitchClass } from '../music-theory/types';
import type { Exercise, ExerciseKind, FindAllExercise, SequenceExercise } from './types';

interface GenerateOptions {
  /** Optional pitch class to avoid repeating the previous exercise. */
  excludePitchClass?: PitchClass | null;
  /** Length of sequence exercises. */
  sequenceLength?: number;
}

function pickRandom<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function randomId(): string {
  return Math.random().toString(36).slice(2, 9);
}

export function generateFindAll(target: PitchClass): FindAllExercise {
  return {
    id: randomId(),
    kind: 'find_all',
    title: `Find all ${nameOf(target)}`,
    subtitle: 'Every octave on the instrument',
    target,
  };
}

export function generateSequence(steps: PitchClass[]): SequenceExercise {
  const names = steps.map((s) => nameOf(s)).join(' → ');
  return {
    id: randomId(),
    kind: 'sequence',
    title: 'Play in sequence',
    subtitle: names,
    steps,
  };
}

export function randomExercise(opts: GenerateOptions = {}): Exercise {
  const kinds: ExerciseKind[] = ['find_all', 'sequence'];
  const kind = pickRandom(kinds);
  if (kind === 'find_all') {
    const candidates = opts.excludePitchClass != null
      ? ALL_PITCH_CLASSES.filter((p) => p !== opts.excludePitchClass)
      : ALL_PITCH_CLASSES;
    return generateFindAll(pickRandom(candidates));
  }
  const len = opts.sequenceLength ?? 3 + Math.floor(Math.random() * 2);
  const steps: PitchClass[] = [];
  let prev: PitchClass | null = null;
  for (let i = 0; i < len; i++) {
    let next: PitchClass;
    do {
      next = pickRandom(ALL_PITCH_CLASSES);
    } while (next === prev);
    steps.push(next);
    prev = next;
  }
  return generateSequence(steps);
}
