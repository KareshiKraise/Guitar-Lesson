import { pitchClassOf } from '../../music-theory/notes';
import type { PitchClass } from '../../music-theory/types';

export const KEYBOARD_LOW_MIDI = 36; // C2
export const KEYBOARD_HIGH_MIDI = 84; // C6
export const KEYBOARD_RANGE = {
  lowMidi: KEYBOARD_LOW_MIDI,
  highMidi: KEYBOARD_HIGH_MIDI,
};

const BLACK_PITCH_CLASSES = new Set<PitchClass>([1, 3, 6, 8, 10] as PitchClass[]);

export function isBlackKey(midi: number): boolean {
  return BLACK_PITCH_CLASSES.has(pitchClassOf(midi));
}

export interface KeyLayout {
  midi: number;
  isBlack: boolean;
  /** Top-left x position in SVG coords. */
  x: number;
  /** Width and height for this key. */
  width: number;
  height: number;
}

export interface KeyboardLayout {
  keys: KeyLayout[];
  /** Total layout width for SVG viewBox. */
  width: number;
  /** Total layout height. */
  height: number;
  whiteWidth: number;
  whiteHeight: number;
  blackWidth: number;
  blackHeight: number;
}

interface BuildOptions {
  whiteWidth?: number;
  whiteHeight?: number;
  blackWidth?: number;
  blackHeight?: number;
  lowMidi?: number;
  highMidi?: number;
}

/**
 * Build the geometric layout for a piano keyboard. White keys laid out
 * left-to-right with shared width; black keys overlaid centered on the
 * boundary between the surrounding white keys.
 */
export function buildKeyboardLayout(opts: BuildOptions = {}): KeyboardLayout {
  const whiteWidth = opts.whiteWidth ?? 30;
  const whiteHeight = opts.whiteHeight ?? 140;
  const blackWidth = opts.blackWidth ?? 19;
  const blackHeight = opts.blackHeight ?? 88;
  const lowMidi = opts.lowMidi ?? KEYBOARD_LOW_MIDI;
  const highMidi = opts.highMidi ?? KEYBOARD_HIGH_MIDI;

  const keys: KeyLayout[] = [];
  let whiteIndex = 0;
  for (let m = lowMidi; m <= highMidi; m++) {
    if (isBlackKey(m)) {
      keys.push({
        midi: m,
        isBlack: true,
        // Center of black key sits on the boundary between prev/next white keys.
        x: whiteIndex * whiteWidth - blackWidth / 2,
        width: blackWidth,
        height: blackHeight,
      });
    } else {
      keys.push({
        midi: m,
        isBlack: false,
        x: whiteIndex * whiteWidth,
        width: whiteWidth,
        height: whiteHeight,
      });
      whiteIndex++;
    }
  }
  const width = whiteIndex * whiteWidth;
  return {
    keys,
    width,
    height: whiteHeight,
    whiteWidth,
    whiteHeight,
    blackWidth,
    blackHeight,
  };
}

/** Unique MIDIs containing pitch class `pc` within the keyboard range. */
export function midisForPitchClassKeyboard(
  pc: PitchClass,
  lowMidi = KEYBOARD_LOW_MIDI,
  highMidi = KEYBOARD_HIGH_MIDI,
): number[] {
  const out: number[] = [];
  for (let m = lowMidi; m <= highMidi; m++) {
    if (pitchClassOf(m) === pc) out.push(m);
  }
  return out;
}
