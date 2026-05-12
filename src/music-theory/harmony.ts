import { CHORDS, matchChord } from './chords';
import type { ChordDef } from './chords';
import { nameOf, pitchClassOf } from './notes';
import type { ScaleDef } from './scales';
import type { PitchClass } from './types';

/** Generic chromatic interval labels, when we need a label outside any scale. */
export const CHROMATIC_INTERVAL_LABELS = [
  '1', 'b2', '2', 'b3', '3', '4', '#4', '5', 'b6', '6', 'b7', '7',
] as const;

export const CHROMATIC_INTERVAL_NAMES = [
  'Unison',
  'Minor 2nd',
  'Major 2nd',
  'Minor 3rd',
  'Major 3rd',
  'Perfect 4th',
  'Tritone',
  'Perfect 5th',
  'Minor 6th',
  'Major 6th',
  'Minor 7th',
  'Major 7th',
] as const;

export function intervalLabel(semitones: number): string {
  return CHROMATIC_INTERVAL_LABELS[((semitones % 12) + 12) % 12];
}

export function intervalName(semitones: number): string {
  return CHROMATIC_INTERVAL_NAMES[((semitones % 12) + 12) % 12];
}

/** Compute semitone distance from root pc. */
export function semitonesFromRoot(root: PitchClass, pc: PitchClass): number {
  return ((pc - root) % 12 + 12) % 12;
}

// ── Harmonic field ──────────────────────────────────────────────────────────

export interface HarmonicChord {
  /** 1-based scale degree of the chord root. */
  degree: number;
  /** Roman numeral display: "I", "ii", "V", "vii°"... */
  roman: string;
  /** Concrete chord name: "Cmaj7", "Dm7", etc. */
  name: string;
  /** Underlying chord definition (or null if no match). */
  chord: ChordDef | null;
  /** Pitch class of the chord root. */
  rootPc: PitchClass;
  /** Pitch classes that make up the chord, in ascending order from root. */
  pitches: PitchClass[];
  /** Quality label: "maj7", "m7", "7", "m7b5", "dim7", or "—". */
  quality: string;
}

const ROMAN_BASE = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];

function romanFor(degree: number, chord: ChordDef | null): string {
  const base = ROMAN_BASE[degree - 1] ?? '?';
  if (!chord) return base;
  switch (chord.id) {
    case 'maj':
    case 'maj7':
      return base; // uppercase
    case 'dom7':
      return `${base}7`;
    case 'min':
    case 'min7':
      return base.toLowerCase();
    case 'mMaj7':
      return `${base.toLowerCase()}(maj7)`;
    case 'dim':
      return `${base.toLowerCase()}°`;
    case 'dim7':
      return `${base.toLowerCase()}°7`;
    case 'm7b5':
      return `${base.toLowerCase()}ø`;
    case 'aug':
      return `${base}+`;
    case 'sus2':
    case 'sus4':
      return `${base}sus`;
    default:
      return base;
  }
}

/**
 * Build the harmonic field of a 7-note diatonic scale by stacking thirds.
 * For non-diatonic / pentatonic / blues scales returns an empty list.
 *
 * `kind` = 'triads' | 'sevenths' (whether to stack 2 or 3 thirds).
 */
export function buildHarmonicField(
  scale: ScaleDef,
  root: PitchClass,
  kind: 'triads' | 'sevenths' = 'sevenths',
): HarmonicChord[] {
  if (scale.intervals.length !== 7) return [];
  const out: HarmonicChord[] = [];
  const stackSize = kind === 'sevenths' ? 4 : 3;
  for (let d = 0; d < 7; d++) {
    const chordIntervalsAbs: number[] = [];
    for (let s = 0; s < stackSize; s++) {
      // Step by thirds = scale[d + 2s], wrapping & adding octaves as we go
      const idx = (d + 2 * s) % 7;
      const wraps = Math.floor((d + 2 * s) / 7);
      chordIntervalsAbs.push(scale.intervals[idx] + 12 * wraps);
    }
    const rootIv = chordIntervalsAbs[0];
    const fromRoot = chordIntervalsAbs.map((i) => i - rootIv);
    const matched = matchChord(fromRoot);
    const chordRootPc = (((root + rootIv) % 12) + 12) % 12 as PitchClass;
    const pitches = fromRoot.map(
      (i) => (((root + rootIv + i) % 12) + 12) % 12 as PitchClass,
    );
    const rootName = nameOf(pitchClassOf(chordRootPc));
    const symbol = matched?.symbol ?? '?';
    out.push({
      degree: d + 1,
      roman: romanFor(d + 1, matched),
      name: matched ? `${rootName}${symbol}` : `${rootName}?`,
      chord: matched,
      rootPc: chordRootPc,
      pitches,
      quality: matched?.symbol || '—',
    });
  }
  return out;
}

// ── Scale comparison (diff) ─────────────────────────────────────────────────

export interface ScaleDiff {
  shared: PitchClass[];
  /** Pitches only in A. */
  removed: PitchClass[];
  /** Pitches only in B. */
  added: PitchClass[];
}

export function diffScales(a: PitchClass[], b: PitchClass[]): ScaleDiff {
  const setA = new Set(a);
  const setB = new Set(b);
  const shared: PitchClass[] = [];
  const removed: PitchClass[] = [];
  const added: PitchClass[] = [];
  setA.forEach((pc) => (setB.has(pc) ? shared.push(pc) : removed.push(pc)));
  setB.forEach((pc) => {
    if (!setA.has(pc)) added.push(pc);
  });
  return { shared, removed, added };
}

// ── Diatonic position queries ──────────────────────────────────────────────

/**
 * Whether a chord is diatonically compatible with a scale, i.e. all chord
 * pitches are members of the scale.
 */
export function chordFitsScale(
  chord: ChordDef,
  chordRoot: PitchClass,
  scale: ScaleDef,
  scaleRoot: PitchClass,
): boolean {
  const scalePcs = new Set(
    scale.intervals.map((iv) => (((scaleRoot + iv) % 12) + 12) % 12 as PitchClass),
  );
  return chord.intervals.every((iv) => {
    const pc = (((chordRoot + iv) % 12) + 12) % 12 as PitchClass;
    return scalePcs.has(pc);
  });
}

export { CHORDS };
