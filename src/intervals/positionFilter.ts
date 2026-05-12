/**
 * Resolve the set of MIDIs that satisfy an interval drill on the active
 * instrument, applying any positional constraint.
 *
 * Architectural concession: this module knows about both intervals (theory)
 * and instruments (geometry). It is the bridge — keeping the intersection
 * out of either of the otherwise-pure layers.
 */

import { intervalByName, type IntervalName } from '../music-theory/intervals';
import { pitchClassOf } from '../music-theory/notes';
import type { PitchClass } from '../music-theory/types';
import {
  DEFAULT_FRET_COUNT,
  type Tuning,
  type FretPosition,
  allPositions,
} from '../instruments/guitar/geometry';
import { getInstrument } from '../instruments/registry';
import type { InstrumentId } from '../instruments/types';
import type { IntervalDirection, PositionConstraint } from './types';

export interface IntervalTarget {
  /** MIDI of the target. */
  midi: number;
  /** Pitch class — convenience. */
  pitchClass: PitchClass;
  /**
   * Semitones from root. Signed when direction is 'up' or 'down'; absolute
   * value otherwise.
   */
  semitones: number;
}

interface ResolveOptions {
  rootMidi: number;
  rootPc: PitchClass;
  interval: IntervalName;
  direction: IntervalDirection;
  constraint: PositionConstraint;
  instrument: InstrumentId;
  tuning?: Tuning;
  fretCount?: number;
}

/**
 * Returns the de-duplicated, sorted MIDIs the user can correctly play to
 * complete the drill. Filtering covers:
 *   - direction (above-only, below-only, or either)
 *   - positional constraint (guitar only — keyboard returns all in range)
 *
 * Multi-position guitar voicings are preserved: the same MIDI may live on
 * multiple strings, but the validator only cares about MIDIs.
 */
export function resolveIntervalTargets(opts: ResolveOptions): number[] {
  const def = intervalByName(opts.interval);
  const semitones = def.semitones;

  // Candidate MIDIs at the right pitch class within the instrument's range.
  const targetPc = (((opts.rootPc + semitones) % 12 + 12) % 12) as PitchClass;
  const inst = getInstrument(opts.instrument);
  const allCandidates = inst.midisForPitchClass(targetPc);

  // Apply direction.
  const directionFiltered = allCandidates.filter((m) => {
    if (opts.direction === 'up') return m > opts.rootMidi;
    if (opts.direction === 'down') return m < opts.rootMidi;
    return true;
  });

  // Apply guitar-only positional constraint.
  if (opts.instrument !== 'guitar' || opts.constraint === 'any') {
    return [...new Set(directionFiltered)].sort((a, b) => a - b);
  }

  if (!opts.tuning) return [...new Set(directionFiltered)].sort((a, b) => a - b);

  const allowed = guitarConstraintPositions(opts.constraint, opts.rootMidi, opts.tuning, opts.fretCount ?? DEFAULT_FRET_COUNT);
  if (!allowed) return [...new Set(directionFiltered)].sort((a, b) => a - b);

  const allowedMidis = new Set(allowed.map((p) => p.midi));
  return directionFiltered
    .filter((m) => allowedMidis.has(m))
    .sort((a, b) => a - b);
}

/**
 * Find guitar string indices on which the given root MIDI can be played
 * (open or fretted within the active fret range).
 */
function stringIndicesForMidi(
  midi: number,
  tuning: Tuning,
  fretCount: number,
): number[] {
  const out: number[] = [];
  for (let s = 0; s < tuning.strings.length; s++) {
    const fret = midi - tuning.strings[s];
    if (fret >= 0 && fret <= fretCount) out.push(s);
  }
  return out;
}

/**
 * For a guitar constraint, return the FretPositions that should be considered
 * when looking for valid targets.
 *
 * Returns null when constraint is 'any' (caller short-circuits).
 */
function guitarConstraintPositions(
  constraint: PositionConstraint,
  rootMidi: number,
  tuning: Tuning,
  fretCount: number,
): FretPosition[] | null {
  if (constraint === 'any') return null;
  const all = allPositions(tuning, fretCount);

  if (constraint === 'low_strings') {
    return all.filter((p) => p.string <= 2); // E, A, D
  }
  if (constraint === 'high_strings') {
    return all.filter((p) => p.string >= 3); // G, B, E
  }

  // one_string / adjacent_strings — anchored to root's home string.
  const rootStrings = stringIndicesForMidi(rootMidi, tuning, fretCount);
  if (rootStrings.length === 0) return all; // fallback if root is out of range

  // Pick the lowest string the root sits on as the anchor. Stable & predictable.
  const anchor = rootStrings[0];

  if (constraint === 'one_string') {
    return all.filter((p) => p.string === anchor);
  }
  if (constraint === 'adjacent_strings') {
    return all.filter((p) => Math.abs(p.string - anchor) <= 1);
  }
  return all;
}

/**
 * Helper for `find_interval` — returns the pitch class that should be marked
 * as `target` and the pitch class that should be marked as `root`.
 */
export function intervalDisplayPitchClasses(
  rootPc: PitchClass,
  interval: IntervalName,
): { rootPc: PitchClass; targetPc: PitchClass } {
  const def = intervalByName(interval);
  const targetPc = (((rootPc + def.semitones) % 12 + 12) % 12) as PitchClass;
  return { rootPc, targetPc };
}

/** Convenience — pitch-class-only target enumeration. */
export function targetPitchClassesFor(
  rootPc: PitchClass,
  interval: IntervalName,
): PitchClass[] {
  const def = intervalByName(interval);
  return [(((rootPc + def.semitones) % 12 + 12) % 12) as PitchClass];
}

export { pitchClassOf };
