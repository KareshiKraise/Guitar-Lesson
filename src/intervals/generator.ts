/**
 * Random drill generation. Difficulty modulates which intervals + constraints
 * are eligible.
 */

import type { PitchClass } from '../music-theory/types';
import { ALL_PITCH_CLASSES, pitchClassOf } from '../music-theory/notes';
import {
  INTERVAL_LIST,
  type IntervalName,
} from '../music-theory/intervals';
import {
  STANDARD_TUNING,
  midisForPitchClassGuitar,
  type Tuning,
} from '../instruments/guitar/geometry';
import { getInstrument } from '../instruments/registry';
import type { InstrumentId } from '../instruments/types';
import type {
  CompareIntervalsDrill,
  DifficultyLevel,
  FindIntervalDrill,
  IdentifyIntervalDrill,
  IntervalDrill,
  IntervalDrillKind,
  IntervalSequenceDrill,
  PositionConstraint,
  IntervalDirection,
} from './types';

function pickRandom<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function id(): string {
  return Math.random().toString(36).slice(2, 9);
}

/** Curated interval pools by difficulty — beginners drill the load-bearing ones. */
const DIFFICULTY_INTERVALS: Record<DifficultyLevel, IntervalName[]> = {
  beginner: ['major3', 'minor3', 'perfect5', 'octave', 'perfect4'],
  intermediate: [
    'major2',
    'minor3',
    'major3',
    'perfect4',
    'perfect5',
    'major6',
    'minor7',
    'octave',
  ],
  advanced: INTERVAL_LIST.filter((iv) => iv.id !== 'unison').map(
    (iv) => iv.id,
  ),
};

const DIFFICULTY_CONSTRAINTS: Record<DifficultyLevel, PositionConstraint[]> = {
  beginner: ['any'],
  intermediate: ['any', 'one_string', 'adjacent_strings'],
  advanced: ['any', 'one_string', 'adjacent_strings', 'low_strings', 'high_strings'],
};

const DIFFICULTY_DIRECTIONS: Record<DifficultyLevel, IntervalDirection[]> = {
  beginner: ['up'],
  intermediate: ['up', 'either'],
  advanced: ['up', 'down', 'either'],
};

interface GenerateOptions {
  kind?: IntervalDrillKind;
  difficulty?: DifficultyLevel;
  /** Force a specific root pitch class. Useful for the UI's interval selector. */
  rootPc?: PitchClass;
  /** Force a specific interval. */
  interval?: IntervalName;
  instrument: InstrumentId;
  tuning?: Tuning;
  hidden?: boolean;
  /** Avoid repeating the same root as the previous drill. */
  excludeRootPc?: PitchClass | null;
  /** Constraint override — used when the UI persists a chosen constraint. */
  constraint?: PositionConstraint;
  /** Direction override. */
  direction?: IntervalDirection;
}

/**
 * Pick a root MIDI within the active instrument's range for the chosen pc.
 * Prefers MIDIs that leave plenty of upper room (so 'up' direction has
 * targets to find).
 */
function pickRootMidi(
  rootPc: PitchClass,
  instrument: InstrumentId,
  tuning: Tuning | undefined,
): number {
  const candidates =
    instrument === 'guitar'
      ? midisForPitchClassGuitar(rootPc, tuning ?? STANDARD_TUNING)
      : getInstrument(instrument).midisForPitchClass(rootPc);
  if (candidates.length === 0) return 60;
  // Pick from the lower half — gives the user upward room to find targets.
  const half = Math.max(1, Math.ceil(candidates.length / 2));
  return candidates[Math.floor(Math.random() * half)];
}

export function generateFindInterval(
  opts: GenerateOptions,
): FindIntervalDrill {
  const difficulty = opts.difficulty ?? 'intermediate';
  const intervals = DIFFICULTY_INTERVALS[difficulty];
  const interval =
    opts.interval ??
    pickRandom(intervals.filter((iv) => iv !== 'unison'));
  const rootPc =
    opts.rootPc ??
    pickRandom(
      opts.excludeRootPc != null
        ? ALL_PITCH_CLASSES.filter((p) => p !== opts.excludeRootPc)
        : ALL_PITCH_CLASSES,
    );
  const direction =
    opts.direction ?? pickRandom(DIFFICULTY_DIRECTIONS[difficulty]);
  const constraint =
    opts.constraint ?? pickRandom(DIFFICULTY_CONSTRAINTS[difficulty]);
  const rootMidi = pickRootMidi(rootPc, opts.instrument, opts.tuning);

  return {
    id: id(),
    kind: 'find_interval',
    rootPc,
    rootMidi,
    interval,
    direction,
    constraint,
    difficulty,
    hidden: opts.hidden ?? false,
  };
}

export function generateIdentifyInterval(
  opts: GenerateOptions,
): IdentifyIntervalDrill {
  const difficulty = opts.difficulty ?? 'intermediate';
  const intervals = DIFFICULTY_INTERVALS[difficulty];
  const interval = opts.interval ?? pickRandom(intervals);
  const rootPc =
    opts.rootPc ??
    pickRandom(
      opts.excludeRootPc != null
        ? ALL_PITCH_CLASSES.filter((p) => p !== opts.excludeRootPc)
        : ALL_PITCH_CLASSES,
    );
  const rootMidi = pickRootMidi(rootPc, opts.instrument, opts.tuning);
  const def = INTERVAL_LIST.find((iv) => iv.id === interval)!;
  const targetMidi = rootMidi + def.semitones;

  return {
    id: id(),
    kind: 'identify_interval',
    rootPc,
    rootMidi,
    targetMidi,
    difficulty,
    hidden: opts.hidden ?? false,
  };
}

export function generateIntervalSequence(
  opts: GenerateOptions & { length?: number },
): IntervalSequenceDrill {
  const difficulty = opts.difficulty ?? 'intermediate';
  const intervals = DIFFICULTY_INTERVALS[difficulty].filter((iv) => iv !== 'unison');
  const length = opts.length ?? (difficulty === 'beginner' ? 3 : 4);
  const steps: IntervalName[] = [];
  for (let i = 0; i < length; i++) {
    steps.push(opts.interval ?? pickRandom(intervals));
  }
  const rootPc =
    opts.rootPc ??
    pickRandom(
      opts.excludeRootPc != null
        ? ALL_PITCH_CLASSES.filter((p) => p !== opts.excludeRootPc)
        : ALL_PITCH_CLASSES,
    );
  const rootMidi = pickRootMidi(rootPc, opts.instrument, opts.tuning);
  const direction = opts.direction ?? 'up';
  return {
    id: id(),
    kind: 'interval_sequence',
    rootPc,
    rootMidi,
    steps,
    direction,
    difficulty,
    hidden: opts.hidden ?? false,
  };
}

export function generateCompareIntervals(
  opts: GenerateOptions & { other?: IntervalName },
): CompareIntervalsDrill {
  const difficulty = opts.difficulty ?? 'intermediate';
  const intervals = DIFFICULTY_INTERVALS[difficulty].filter((iv) => iv !== 'unison');
  const a = opts.interval ?? pickRandom(intervals);
  let b = opts.other ?? pickRandom(intervals);
  if (b === a) {
    // Pair with the natural opposite when possible.
    const pairing: Partial<Record<IntervalName, IntervalName>> = {
      major3: 'minor3',
      minor3: 'major3',
      major7: 'minor7',
      minor7: 'major7',
      major6: 'minor6',
      minor6: 'major6',
      perfect5: 'tritone',
      tritone: 'perfect5',
      perfect4: 'tritone',
    };
    b = pairing[a] ?? 'minor3';
  }
  const rootPc = opts.rootPc ?? pickRandom(ALL_PITCH_CLASSES);
  const rootMidi = pickRootMidi(rootPc, opts.instrument, opts.tuning);
  return {
    id: id(),
    kind: 'compare_intervals',
    rootPc,
    rootMidi,
    a,
    b,
    difficulty,
    hidden: opts.hidden ?? false,
  };
}

export function randomIntervalDrill(opts: GenerateOptions): IntervalDrill {
  const kind: IntervalDrillKind =
    opts.kind ??
    pickRandom([
      'find_interval',
      'find_interval', // weighted — find_interval is the workhorse
      'identify_interval',
      'interval_sequence',
    ] as IntervalDrillKind[]);
  switch (kind) {
    case 'find_interval':
      return generateFindInterval(opts);
    case 'identify_interval':
      return generateIdentifyInterval(opts);
    case 'interval_sequence':
      return generateIntervalSequence(opts);
    case 'compare_intervals':
      return generateCompareIntervals(opts);
  }
}

export { DIFFICULTY_INTERVALS, DIFFICULTY_CONSTRAINTS, DIFFICULTY_DIRECTIONS };
export { pitchClassOf };
