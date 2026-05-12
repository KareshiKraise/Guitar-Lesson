/**
 * Interval theory primitives.
 *
 * Single source of truth for interval semantics — name, quality, label,
 * harmonic role, character, and usage. Consumed by:
 *   - chord/scale machinery (transpose, intervalBetween)
 *   - the interval training engine (catalog, octave-normalized distance)
 *   - the side panel (role, character, usage)
 *
 * Stays pure: no instrument geometry, no React.
 */

import type { PitchClass } from './types';
import { pitchClassOf } from './notes';

export const INTERVALS = {
  unison: 0,
  minor2: 1,
  major2: 2,
  minor3: 3,
  major3: 4,
  perfect4: 5,
  tritone: 6,
  perfect5: 7,
  minor6: 8,
  major6: 9,
  minor7: 10,
  major7: 11,
  octave: 12,
} as const;

export type IntervalName = keyof typeof INTERVALS;

export type IntervalQuality =
  | 'perfect'
  | 'major'
  | 'minor'
  | 'tritone';

export interface IntervalDef {
  /** Stable id matching INTERVALS keys. */
  id: IntervalName;
  /** 0..12 distance in semitones from the root. */
  semitones: number;
  /** Long-form English name, e.g. "Major 3rd". */
  name: string;
  /** Short token, e.g. "M3". */
  short: string;
  /** Degree label used on the fretboard, e.g. "b3", "5", "1". */
  label: string;
  /** Quality — useful for grouping comparisons (M3 vs m3, P5 vs tritone). */
  quality: IntervalQuality;
  /** Concise harmonic role description. */
  role: string;
  /** Emotional / harmonic character — short phrase for the side panel. */
  character: string;
  /** Where this interval shows up scale-wise. */
  scaleUsage: string;
  /** Where this interval shows up chord-wise. */
  chordUsage: string;
}

/**
 * Full catalog covering unison → octave. Indexed by `IntervalName` and also
 * available as an ordered list (`INTERVAL_LIST`) for UI selectors.
 */
export const INTERVAL_CATALOG: Record<IntervalName, IntervalDef> = {
  unison: {
    id: 'unison',
    semitones: 0,
    name: 'Unison',
    short: 'P1',
    label: '1',
    quality: 'perfect',
    role: 'The tonal center itself.',
    character: 'Stable. The reference point.',
    scaleUsage: 'Root degree of every scale.',
    chordUsage: 'Root of every chord.',
  },
  minor2: {
    id: 'minor2',
    semitones: 1,
    name: 'Minor 2nd',
    short: 'm2',
    label: 'b2',
    quality: 'minor',
    role: 'Half-step tension; pulls strongly to the root.',
    character: 'Dark, leaning, dissonant.',
    scaleUsage: 'Phrygian, Locrian, harmonic minor (between 5–b6).',
    chordUsage: 'b9 tension on dominant chords.',
  },
  major2: {
    id: 'major2',
    semitones: 2,
    name: 'Major 2nd',
    short: 'M2',
    label: '2',
    quality: 'major',
    role: 'Whole-step step; mild tension above the root.',
    character: 'Open, suspended, neutral.',
    scaleUsage: 'Second degree of major and Dorian; sus2 chords.',
    chordUsage: 'add9 / sus2 color.',
  },
  minor3: {
    id: 'minor3',
    semitones: 3,
    name: 'Minor 3rd',
    short: 'm3',
    label: 'b3',
    quality: 'minor',
    role: 'Defines minor tonality.',
    character: 'Somber, introspective, melancholic.',
    scaleUsage: 'Aeolian, Dorian, Phrygian — every minor mode.',
    chordUsage: 'Third of all minor and diminished chords.',
  },
  major3: {
    id: 'major3',
    semitones: 4,
    name: 'Major 3rd',
    short: 'M3',
    label: '3',
    quality: 'major',
    role: 'Defines major tonality.',
    character: 'Bright, open, affirmative.',
    scaleUsage: 'Ionian, Lydian, Mixolydian — every major mode.',
    chordUsage: 'Third of all major and dominant chords.',
  },
  perfect4: {
    id: 'perfect4',
    semitones: 5,
    name: 'Perfect 4th',
    short: 'P4',
    label: '4',
    quality: 'perfect',
    role: 'Suspends the third; pulls toward resolution.',
    character: 'Open, hollow, suspensive.',
    scaleUsage: 'Fourth degree of every diatonic scale.',
    chordUsage: 'sus4 chords; 11ths.',
  },
  tritone: {
    id: 'tritone',
    semitones: 6,
    name: 'Tritone',
    short: 'TT',
    label: '#4',
    quality: 'tritone',
    role: 'Maximum harmonic instability; demands resolution.',
    character: 'Unstable, restless, ambiguous.',
    scaleUsage: 'Lydian (#4), Locrian (b5), diminished scales.',
    chordUsage: 'b5, #11; defines dominant 7th tension (3↔b7).',
  },
  perfect5: {
    id: 'perfect5',
    semitones: 7,
    name: 'Perfect 5th',
    short: 'P5',
    label: '5',
    quality: 'perfect',
    role: 'Foundational consonance; stabilizes the root.',
    character: 'Strong, hollow, grounded.',
    scaleUsage: 'Fifth degree of every diatonic scale (except Locrian).',
    chordUsage: 'Fifth of every triad; the power-chord interval.',
  },
  minor6: {
    id: 'minor6',
    semitones: 8,
    name: 'Minor 6th',
    short: 'm6',
    label: 'b6',
    quality: 'minor',
    role: 'Adds altered, somber color.',
    character: 'Dark, longing, plaintive.',
    scaleUsage: 'Aeolian, Phrygian, harmonic minor.',
    chordUsage: 'b13 tension; inversion of the Major 3rd.',
  },
  major6: {
    id: 'major6',
    semitones: 9,
    name: 'Major 6th',
    short: 'M6',
    label: '6',
    quality: 'major',
    role: 'Sweet, open color above the root.',
    character: 'Warm, lyrical, pastoral.',
    scaleUsage: 'Ionian, Dorian, Mixolydian.',
    chordUsage: '6 chords; 13ths; inversion of the Minor 3rd.',
  },
  minor7: {
    id: 'minor7',
    semitones: 10,
    name: 'Minor 7th',
    short: 'm7',
    label: 'b7',
    quality: 'minor',
    role: 'Restless dominant tension; wants to resolve down.',
    character: 'Bluesy, rolling, unresolved.',
    scaleUsage: 'Mixolydian, Dorian, Aeolian.',
    chordUsage: 'b7 of dominant 7th and minor 7th chords.',
  },
  major7: {
    id: 'major7',
    semitones: 11,
    name: 'Major 7th',
    short: 'M7',
    label: '7',
    quality: 'major',
    role: 'Lush leading tone; pulls upward to the octave.',
    character: 'Sophisticated, dreamy, suspended.',
    scaleUsage: 'Ionian, Lydian.',
    chordUsage: 'maj7 chords; the defining tone of major 7th color.',
  },
  octave: {
    id: 'octave',
    semitones: 12,
    name: 'Octave',
    short: 'P8',
    label: '8',
    quality: 'perfect',
    role: 'The same pitch one register higher.',
    character: 'Identical color, new register.',
    scaleUsage: 'Closes every diatonic cycle.',
    chordUsage: 'Doubles the root one octave up.',
  },
};

export const INTERVAL_LIST: IntervalDef[] = (
  Object.keys(INTERVAL_CATALOG) as IntervalName[]
).map((k) => INTERVAL_CATALOG[k]);

export function intervalByName(name: IntervalName): IntervalDef {
  return INTERVAL_CATALOG[name];
}

export function intervalBySemitones(semitones: number): IntervalDef | null {
  const norm = ((semitones % 12) + 12) % 12;
  // Octave is its own catalog entry; treat 0 as unison and 12 as octave
  // when caller passes exactly 12. Anything beyond 12 collapses to its
  // pitch-class-equivalent interval (mod 12), with 0 mapped to unison.
  if (semitones === 12) return INTERVAL_CATALOG.octave;
  return INTERVAL_LIST.find((iv) => iv.semitones === norm) ?? null;
}

/* ----------------------------- arithmetic ------------------------------ */

export function transpose(midi: number, semitones: number): number {
  return midi + semitones;
}

export function intervalBetween(a: number, b: number): number {
  return Math.abs(a - b);
}

/**
 * Octave-normalized interval between two MIDIs (0..11). Unison and octave
 * both map to 0 — caller decides whether to treat the absolute distance as
 * a "true" octave (use `intervalBetween` for that).
 */
export function intervalClassOf(rootMidi: number, otherMidi: number): number {
  const diff = otherMidi - rootMidi;
  return ((diff % 12) + 12) % 12;
}

/** Pitch class arrived at by stepping `semitones` from `root`. */
export function pitchClassFromInterval(
  root: PitchClass,
  semitones: number,
): PitchClass {
  return (((root + semitones) % 12 + 12) % 12) as PitchClass;
}

/**
 * Identifies which catalog interval was played, given a played MIDI relative
 * to a root MIDI. Octave-normalized — a major 3rd two octaves up still reads
 * as "Major 3rd". Returns null if the played pitch is the unison/octave of
 * the root and the caller wanted to distinguish them (callers can branch on
 * `Math.abs(played - root) === 12`).
 */
export function identifyInterval(
  rootMidi: number,
  playedMidi: number,
): IntervalDef | null {
  const cls = intervalClassOf(rootMidi, playedMidi);
  if (cls === 0) {
    // Distinguish true octave from unison when caller anchored a specific midi.
    return Math.abs(playedMidi - rootMidi) >= 12
      ? INTERVAL_CATALOG.octave
      : INTERVAL_CATALOG.unison;
  }
  return intervalBySemitones(cls);
}

/**
 * MIDI of the target note from a given root MIDI for an interval.
 * Direction:
 *   - 'up'   → root + semitones
 *   - 'down' → root - semitones
 */
export function targetMidi(
  rootMidi: number,
  semitones: number,
  direction: 'up' | 'down' = 'up',
): number {
  return direction === 'up' ? rootMidi + semitones : rootMidi - semitones;
}

/** Pitch class of every valid target for an interval relative to a root pc. */
export function targetPitchClass(
  rootPc: PitchClass,
  semitones: number,
): PitchClass {
  return pitchClassFromInterval(rootPc, semitones);
}

/** Convenience — checks if `playedMidi` is at the requested interval distance. */
export function matchesInterval(
  rootMidi: number,
  playedMidi: number,
  semitones: number,
): boolean {
  if (semitones === 0) return pitchClassOf(playedMidi) === pitchClassOf(rootMidi);
  if (semitones === 12) return pitchClassOf(playedMidi) === pitchClassOf(rootMidi);
  return intervalClassOf(rootMidi, playedMidi) === semitones;
}
