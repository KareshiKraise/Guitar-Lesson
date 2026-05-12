import type { ComponentType } from 'react';
import type { PitchClass } from '../music-theory/types';

export type DisplayMode = 'name' | 'interval' | 'degree';

/**
 * Color-coded role assigned to a rendered note. Independent of instrument
 * geometry — each renderer maps these to its own visual treatment.
 */
export type NoteTone =
  | 'idle'
  | 'target'
  | 'completed'
  | 'detected'
  | 'root'
  | 'chord'
  | 'scale'
  | 'characteristic'
  | 'altered-add'
  | 'altered-removed';

/**
 * Abstract "draw this pitch class with this role" instruction. Produced by
 * `explore/voicing.ts` from theory selections; consumed by every instrument
 * renderer. The bridge between theory and instrument geometry.
 */
export interface VoicingNote {
  pitchClass: PitchClass;
  tone: NoteTone;
  /** Optional label override (degree, interval, etc). Defaults to note name. */
  label?: string;
  /** Restrict to a single MIDI rather than every octave of the pitch class. */
  midi?: number;
}

/** A correct/incorrect/redundant feedback flash from the practice loop. */
export interface FeedbackFlash {
  tick: number;
  kind: 'correct' | 'incorrect' | 'redundant';
  midi: number;
}

/**
 * Common rendering contract for every instrument. The same set of props
 * works for guitar, keyboard, and any future fretted/keyed instrument: the
 * renderer interprets them according to its own geometry.
 */
export interface InstrumentRendererProps {
  // Theory layer
  voicing?: VoicingNote[];
  displayMode?: DisplayMode;
  rootPitchClass?: PitchClass | null;

  // Practice layer
  /** Pitch classes faintly highlighted as practice targets. */
  targetPitchClasses?: PitchClass[];
  /** MIDIs the user has correctly played in the current exercise. */
  completedMidis?: Set<number>;
  /** Latest correct/incorrect feedback flash. */
  feedback?: FeedbackFlash | null;

  // Live input
  /** Live-detected MIDI from microphone. */
  detectedMidi?: number | null;

  // User-driven input (mouse / future MIDI / future tap)
  /** Fires when the user explicitly plays a pitch via the renderer. */
  onUserPlay?: (midi: number) => void;

  // Layout
  compact?: boolean;
}

/**
 * Registry entry. Every instrument provides a renderer + a way to enumerate
 * the MIDIs it can produce for a given pitch class. The renderer is a React
 * component; the geometry is data.
 */
export interface InstrumentDef {
  id: InstrumentId;
  name: string;
  /** SVG/React component that renders the instrument. */
  Renderer: ComponentType<InstrumentRendererProps>;
  /** Visible playable MIDI range. */
  range: { lowMidi: number; highMidi: number };
  /** Concrete MIDIs whose pitch class is `pc`, within range. */
  midisForPitchClass: (pc: PitchClass) => number[];
}

export type InstrumentId = 'guitar' | 'keyboard';
