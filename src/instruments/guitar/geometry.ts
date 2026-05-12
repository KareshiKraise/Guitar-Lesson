/**
 * Guitar geometry — strings, tunings, fret positions. Lives under
 * `instruments/guitar/` because none of this belongs to the abstract music
 * theory engine: there is no theoretical concept of a "string" or "fret".
 */
import { noteFromMidi, pitchClassOf } from '../../music-theory/notes';
import type { Note, PitchClass } from '../../music-theory/types';

export interface Tuning {
  /** Open-string MIDI numbers, low to high. */
  strings: number[];
  /** Display labels matching `strings`, low to high. */
  labels: string[];
  name: string;
}

export interface FretPosition {
  string: number;
  fret: number;
  midi: number;
  pitchClass: PitchClass;
  note: Note;
}

/** Standard guitar tuning E2-A2-D3-G3-B3-E4 (low to high). */
export const STANDARD_TUNING: Tuning = {
  name: 'Standard EADGBE',
  strings: [40, 45, 50, 55, 59, 64],
  labels: ['E', 'A', 'D', 'G', 'B', 'E'],
};

export const DEFAULT_FRET_COUNT = 22;

export function midiAt(tuning: Tuning, stringIndex: number, fret: number): number {
  return tuning.strings[stringIndex] + fret;
}

export function positionAt(tuning: Tuning, stringIndex: number, fret: number): FretPosition {
  const midi = midiAt(tuning, stringIndex, fret);
  return {
    string: stringIndex,
    fret,
    midi,
    pitchClass: pitchClassOf(midi),
    note: noteFromMidi(midi),
  };
}

/** Build every position from open string to maxFret inclusive. */
export function allPositions(tuning: Tuning, maxFret = DEFAULT_FRET_COUNT): FretPosition[] {
  const out: FretPosition[] = [];
  for (let s = 0; s < tuning.strings.length; s++) {
    for (let f = 0; f <= maxFret; f++) {
      out.push(positionAt(tuning, s, f));
    }
  }
  return out;
}

export function positionsForPitchClass(
  pc: PitchClass,
  tuning: Tuning = STANDARD_TUNING,
  maxFret = DEFAULT_FRET_COUNT,
): FretPosition[] {
  return allPositions(tuning, maxFret).filter((p) => p.pitchClass === pc);
}

export function positionsForMidi(
  midi: number,
  tuning: Tuning = STANDARD_TUNING,
  maxFret = DEFAULT_FRET_COUNT,
): FretPosition[] {
  return allPositions(tuning, maxFret).filter((p) => p.midi === midi);
}

/** Stable id usable as React key / set membership. */
export function positionId(stringIndex: number, fret: number): string {
  return `${stringIndex}:${fret}`;
}

export function parsePositionId(id: string): { string: number; fret: number } {
  const [s, f] = id.split(':').map(Number);
  return { string: s, fret: f };
}

export const INLAY_FRETS = new Set([3, 5, 7, 9, 15, 17, 19, 21]);
export const DOUBLE_INLAY_FRETS = new Set([12, 24]);

/** Range of unique MIDIs the standard guitar can produce on `maxFret` frets. */
export function guitarMidiRange(
  tuning: Tuning = STANDARD_TUNING,
  maxFret = DEFAULT_FRET_COUNT,
): { lowMidi: number; highMidi: number } {
  const lowMidi = Math.min(...tuning.strings);
  const highMidi = Math.max(...tuning.strings) + maxFret;
  return { lowMidi, highMidi };
}

/** Unique MIDIs containing pitch class `pc` across the given fret range. */
export function midisForPitchClassGuitar(
  pc: PitchClass,
  tuning: Tuning = STANDARD_TUNING,
  maxFret = DEFAULT_FRET_COUNT,
): number[] {
  const set = new Set<number>();
  for (let s = 0; s < tuning.strings.length; s++) {
    for (let f = 0; f <= maxFret; f++) {
      const m = tuning.strings[s] + f;
      if (pitchClassOf(m) === pc) set.add(m);
    }
  }
  return [...set].sort((a, b) => a - b);
}
