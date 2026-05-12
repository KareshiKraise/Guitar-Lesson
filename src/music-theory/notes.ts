import type { Note, PitchClass } from './types';

const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const;
const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'] as const;

const A4_MIDI = 69;
const A4_FREQ = 440;

export const PITCH_CLASS_COUNT = 12;

export function pitchClassOf(midi: number): PitchClass {
  return (((midi % 12) + 12) % 12) as PitchClass;
}

export function octaveOf(midi: number): number {
  return Math.floor(midi / 12) - 1;
}

export function midiToFreq(midi: number): number {
  return A4_FREQ * Math.pow(2, (midi - A4_MIDI) / 12);
}

/** Convert frequency (Hz) to nearest MIDI as a float. */
export function freqToMidi(freq: number): number {
  return 12 * Math.log2(freq / A4_FREQ) + A4_MIDI;
}

export function nameOf(pc: PitchClass, useFlats = false): string {
  return useFlats ? FLAT_NAMES[pc] : SHARP_NAMES[pc];
}

export function noteFromMidi(midi: number): Note {
  const pc = pitchClassOf(midi);
  return {
    midi,
    name: SHARP_NAMES[pc],
    flatName: FLAT_NAMES[pc],
    octave: octaveOf(midi),
    freq: midiToFreq(midi),
  };
}

/**
 * Parse a string like "C", "F#", "Db", "G#4" into a pitch class (octave is ignored
 * unless present). Returns null if unrecognized.
 */
export function parseNoteName(input: string): PitchClass | null {
  const m = input.trim().match(/^([A-Ga-g])([#b]?)/);
  if (!m) return null;
  const letter = m[1].toUpperCase();
  const accidental = m[2];
  const baseMap: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  let pc = baseMap[letter];
  if (accidental === '#') pc += 1;
  else if (accidental === 'b') pc -= 1;
  return (((pc % 12) + 12) % 12) as PitchClass;
}

/** Distance between two MIDI notes in cents. */
export function centsBetween(midiA: number, midiB: number): number {
  return (midiA - midiB) * 100;
}

export const ALL_PITCH_CLASSES: PitchClass[] = Array.from({ length: 12 }, (_, i) => i as PitchClass);

export { SHARP_NAMES, FLAT_NAMES };
