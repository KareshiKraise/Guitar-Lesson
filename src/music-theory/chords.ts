/**
 * Chord catalog. The canonical source of truth is each chord's `tones[]` —
 * an ordered list of `IntervalRole`s. The numeric `intervals` and string
 * `degreeLabels` arrays are derived for backward compatibility with code
 * that still reads them (the voicing builder, the harmonic-field generator,
 * `matchChord`).
 *
 * Each tone carries a chord-specific *role* description because the same
 * interval plays a different musical role in different chords (a b7 sounds
 * restless in a dom7 but mellow in a m7).
 */
import type { PitchClass } from './types';

export type ChordCategory =
  | 'major'
  | 'minor'
  | 'dominant'
  | 'diminished'
  | 'suspended'
  | 'augmented';

/** One tone within a chord. Carries an explicit label so we can spell `bb7`
 *  for diminished 7 even though it's enharmonically a 6. */
export interface IntervalRole {
  /** Semitones from root (0..21+ for compound intervals). */
  semitones: number;
  /** Display label, e.g. "1", "b3", "5", "b7", "9". */
  label: string;
  /** Generic interval name, e.g. "Minor 7th", "Major 9th". */
  name: string;
  /** Chord-specific role explanation (one sentence). */
  role: string;
}

export interface ChordDef {
  id: string;
  name: string;
  symbol: string;
  aliases: string[];
  category: ChordCategory;
  tones: IntervalRole[];
  /** Harmonic-character paragraph (1–2 sentences). */
  description: string;
  /** Brief explanation of how the chord is constructed. */
  derivation: string;
  /** Optional functional role label ("Tonic", "Dominant", "Predominant"…). */
  harmonicFunction?: string;
  /** Short adjective for chips / side-panel decoration. */
  flavor?: string;

  // ── Derived (do not write by hand) ──
  intervals: number[];
  degreeLabels: string[];
}

interface ChordSpec extends Omit<ChordDef, 'intervals' | 'degreeLabels'> {}

const def = (spec: ChordSpec): ChordDef => ({
  ...spec,
  intervals: spec.tones.map((t) => t.semitones),
  degreeLabels: spec.tones.map((t) => t.label),
});

// ── Reusable tones ─────────────────────────────────────────────────────────

const ROOT: IntervalRole = {
  semitones: 0, label: '1', name: 'Root',
  role: 'Defines the tonal center.',
};
const PERFECT_5: IntervalRole = {
  semitones: 7, label: '5', name: 'Perfect 5th',
  role: 'Stabilizes the chord with consonant support.',
};

// ── Triads ─────────────────────────────────────────────────────────────────

const MAJOR = def({
  id: 'maj',
  name: 'Major',
  symbol: '',
  aliases: ['M', 'maj'],
  category: 'major',
  description: 'Bright, stable, the bedrock of Western tonal harmony.',
  derivation: 'Stack a major 3rd (4 semitones) above the root, then a minor 3rd above that (= a perfect 5th from the root).',
  harmonicFunction: 'Tonic',
  flavor: 'bright',
  tones: [
    ROOT,
    { semitones: 4, label: '3', name: 'Major 3rd',
      role: 'Major 3rd defines the chord as bright and major.' },
    PERFECT_5,
  ],
});

const MINOR = def({
  id: 'min',
  name: 'Minor',
  symbol: 'm',
  aliases: ['min', '−'],
  category: 'minor',
  description: 'Darker, more introspective. Equally fundamental, the shadow of the major triad.',
  derivation: 'Lower the major 3rd by a semitone (b3) — that single note flips the chord from bright to dark.',
  harmonicFunction: 'Varies (i, ii, iii, vi)',
  flavor: 'dark',
  tones: [
    ROOT,
    { semitones: 3, label: 'b3', name: 'Minor 3rd',
      role: 'Minor 3rd establishes the chord as minor and somber.' },
    PERFECT_5,
  ],
});

const DIMINISHED = def({
  id: 'dim',
  name: 'Diminished',
  symbol: 'dim',
  aliases: ['°', 'mb5'],
  category: 'diminished',
  description: 'Unstable. Two stacked minor 3rds; both 3rd and 5th are flattened.',
  derivation: 'Stack two minor 3rds (3 + 3 semitones). The result is a minor triad with a flatted 5th.',
  harmonicFunction: 'Leading-tone / vii°',
  flavor: 'unstable',
  tones: [
    ROOT,
    { semitones: 3, label: 'b3', name: 'Minor 3rd',
      role: 'Minor 3rd contributes to the dark, unstable quality.' },
    { semitones: 6, label: 'b5', name: 'Tritone',
      role: 'Flat 5th creates a tritone with the root, demanding resolution.' },
  ],
});

const AUGMENTED = def({
  id: 'aug',
  name: 'Augmented',
  symbol: 'aug',
  aliases: ['+', '#5'],
  category: 'augmented',
  description: 'Two stacked major 3rds; symmetric and floating, with no obvious tonal anchor.',
  derivation: 'Stack two major 3rds (4 + 4 semitones). The 5th is raised — the chord is whole-tone and rootless-feeling.',
  harmonicFunction: 'Chromatic / passing',
  flavor: 'tense',
  tones: [
    ROOT,
    { semitones: 4, label: '3', name: 'Major 3rd',
      role: 'Major 3rd retains brightness even as the 5th alters.' },
    { semitones: 8, label: '#5', name: 'Augmented 5th',
      role: 'Sharp 5th creates a whole-tone tension; the chord refuses to settle.' },
  ],
});

const SUS2 = def({
  id: 'sus2',
  name: 'Sus 2',
  symbol: 'sus2',
  aliases: ['suspended 2'],
  category: 'suspended',
  description: 'Open and ambiguous — neither major nor minor. The 3rd is replaced by the 2nd.',
  derivation: 'Replace the 3rd with the 2nd (a whole step above the root). Stability comes from the 5th.',
  flavor: 'open',
  tones: [
    ROOT,
    { semitones: 2, label: '2', name: 'Major 2nd',
      role: 'Major 2nd suspends the 3rd, leaving the chord neither major nor minor.' },
    PERFECT_5,
  ],
});

const SUS4 = def({
  id: 'sus4',
  name: 'Sus 4',
  symbol: 'sus4',
  aliases: ['suspended 4'],
  category: 'suspended',
  description: 'Pulls toward resolution. The 3rd is replaced by the 4th, which wants to fall to the 3rd.',
  derivation: 'Replace the 3rd with the 4th (a perfect 4th above the root). Stability comes from the 5th.',
  flavor: 'pending',
  tones: [
    ROOT,
    { semitones: 5, label: '4', name: 'Perfect 4th',
      role: 'Perfect 4th suspends the 3rd; classically resolves down to the 3rd.' },
    PERFECT_5,
  ],
});

// ── 6th chords ────────────────────────────────────────────────────────────

const MAJ6 = def({
  id: 'maj6',
  name: 'Major 6',
  symbol: '6',
  aliases: ['add6'],
  category: 'major',
  description: 'A major triad with an added 6th. Sweet, open and conclusive — common as a final tonic in jazz and pop.',
  derivation: 'Take a major triad and add the 6th of the major scale.',
  harmonicFunction: 'Tonic',
  flavor: 'sweet',
  tones: [
    ROOT,
    { semitones: 4, label: '3', name: 'Major 3rd',
      role: 'Major 3rd keeps the chord bright.' },
    PERFECT_5,
    { semitones: 9, label: '6', name: 'Major 6th',
      role: 'Major 6th adds open warmth without strong dissonance.' },
  ],
});

const MIN6 = def({
  id: 'min6',
  name: 'Minor 6',
  symbol: 'm6',
  aliases: ['min6'],
  category: 'minor',
  description: 'A minor triad with a natural 6th — derives from melodic minor and Dorian. Adds melancholic-but-hopeful color.',
  derivation: 'Minor triad plus the 6th of melodic minor (or Dorian) — note that this is a *natural* 6, not a flat 6.',
  flavor: 'noir',
  tones: [
    ROOT,
    { semitones: 3, label: 'b3', name: 'Minor 3rd',
      role: 'Minor 3rd grounds the chord in minor.' },
    PERFECT_5,
    { semitones: 9, label: '6', name: 'Major 6th',
      role: 'Natural 6 above a minor triad — the Dorian color tone.' },
  ],
});

// ── Seventh chords ────────────────────────────────────────────────────────

const MAJ7 = def({
  id: 'maj7',
  name: 'Major 7',
  symbol: 'maj7',
  aliases: ['M7', 'Δ7', 'maj7'],
  category: 'major',
  description: 'Lush and sophisticated. The major 7th adds a bittersweet leading-tone color above the major triad.',
  derivation: 'Take the 1st, 3rd, 5th and 7th of the major scale.',
  harmonicFunction: 'Tonic (Imaj7)',
  flavor: 'lush',
  tones: [
    ROOT,
    { semitones: 4, label: '3', name: 'Major 3rd',
      role: 'Major 3rd keeps the chord bright and major.' },
    PERFECT_5,
    { semitones: 11, label: '7', name: 'Major 7th',
      role: 'Major 7th creates a soft tension — the leading tone resting under the chord.' },
  ],
});

const DOM7 = def({
  id: 'dom7',
  name: 'Dominant 7',
  symbol: '7',
  aliases: ['7', 'V7'],
  category: 'dominant',
  description: 'The engine of tonal harmony. The minor 7th forms a tritone with the major 3rd, pulling strongly toward the tonic chord a 5th below.',
  derivation: 'Take a major triad and add a flat 7th (one whole step below the root).',
  harmonicFunction: 'Dominant (V7)',
  flavor: 'restless',
  tones: [
    ROOT,
    { semitones: 4, label: '3', name: 'Major 3rd',
      role: 'Major 3rd holds brightness while the b7 destabilizes.' },
    PERFECT_5,
    { semitones: 10, label: 'b7', name: 'Minor 7th',
      role: 'Minor 7th creates dominant tension; with the 3rd it forms the resolving tritone.' },
  ],
});

const MIN7 = def({
  id: 'min7',
  name: 'Minor 7',
  symbol: 'm7',
  aliases: ['min7', '−7'],
  category: 'minor',
  description: 'Smooth and mellow. The most common minor seventh sound — used freely as ii, iii, vi or vi.',
  derivation: 'Take a minor triad and add a flat 7th — the natural 7th of natural minor / Dorian / Phrygian.',
  harmonicFunction: 'Varies (ii7, iii7, vi7)',
  flavor: 'mellow',
  tones: [
    ROOT,
    { semitones: 3, label: 'b3', name: 'Minor 3rd',
      role: 'Minor 3rd establishes minor quality.' },
    PERFECT_5,
    { semitones: 10, label: 'b7', name: 'Minor 7th',
      role: 'Minor 7th adds smooth, mellow color without strong tension.' },
  ],
});

const M_MAJ7 = def({
  id: 'mMaj7',
  name: 'Minor-Major 7',
  symbol: 'mMaj7',
  aliases: ['m(maj7)', 'mΔ7'],
  category: 'minor',
  description: 'Noir, cinematic. A minor triad with a natural 7th — derives from harmonic and melodic minor.',
  derivation: 'Minor triad plus the major 7 of harmonic / melodic minor — the leading tone in a minor key.',
  flavor: 'noir',
  tones: [
    ROOT,
    { semitones: 3, label: 'b3', name: 'Minor 3rd',
      role: 'Minor 3rd grounds the chord in minor.' },
    PERFECT_5,
    { semitones: 11, label: '7', name: 'Major 7th',
      role: 'Major 7th over a minor triad — the harmonic-minor leading tone, distinctive and tense.' },
  ],
});

const M7B5 = def({
  id: 'm7b5',
  name: 'Half Diminished',
  symbol: 'm7b5',
  aliases: ['ø', 'ø7', 'half-diminished'],
  category: 'diminished',
  description: 'Diminished triad with a natural minor 7th. Tense but not as airless as a fully-diminished 7.',
  derivation: 'Diminished triad plus a flat 7th. Diatonic to the major scale as the vii°7 in the natural key.',
  harmonicFunction: 'Predominant / leading',
  flavor: 'cloudy',
  tones: [
    ROOT,
    { semitones: 3, label: 'b3', name: 'Minor 3rd',
      role: 'Minor 3rd contributes to the dark color.' },
    { semitones: 6, label: 'b5', name: 'Tritone',
      role: 'Flat 5th creates the tritone with the root — the chord\'s defining instability.' },
    { semitones: 10, label: 'b7', name: 'Minor 7th',
      role: 'Minor 7th softens the diminished bite; the chord can breathe rather than only resolve.' },
  ],
});

const DIM7 = def({
  id: 'dim7',
  name: 'Diminished 7',
  symbol: 'dim7',
  aliases: ['°7'],
  category: 'diminished',
  description: 'Three stacked minor 3rds. Symmetric — every inversion is another diminished 7. Strongly resolves to almost anything a half-step away.',
  derivation: 'Stack three minor 3rds (3 + 3 + 3 semitones). The "7" is technically a doubly-flatted 7 (bb7 = the 6).',
  harmonicFunction: 'Strong dominant-substitute',
  flavor: 'eerie',
  tones: [
    ROOT,
    { semitones: 3, label: 'b3', name: 'Minor 3rd',
      role: 'Minor 3rd above the root.' },
    { semitones: 6, label: 'b5', name: 'Tritone',
      role: 'Tritone with the root — first source of instability.' },
    { semitones: 9, label: 'bb7', name: 'Diminished 7th',
      role: 'Doubly-flatted 7th — enharmonically a 6th, but functionally a 7th. Forms a tritone with the b3.' },
  ],
});

const SEVEN_SUS4 = def({
  id: '7sus4',
  name: '7 Sus 4',
  symbol: '7sus4',
  aliases: ['7sus'],
  category: 'dominant',
  description: 'Dominant 7 with the 3rd suspended into a 4th. The classic gospel / jazz pre-resolution.',
  derivation: 'Replace the 3rd of a dominant 7 with the 4th. Often resolves to the underlying dominant 7 by stepping the 4 down to the 3.',
  flavor: 'pending',
  tones: [
    ROOT,
    { semitones: 5, label: '4', name: 'Perfect 4th',
      role: 'Perfect 4th replaces the 3rd; the chord stays unsettled until the 4 falls to the 3.' },
    PERFECT_5,
    { semitones: 10, label: 'b7', name: 'Minor 7th',
      role: 'Minor 7th retains the dominant color even without the 3rd.' },
  ],
});

// ── add9 chords ───────────────────────────────────────────────────────────

const ADD9 = def({
  id: 'add9',
  name: 'Add 9',
  symbol: 'add9',
  aliases: ['add2', 'maj(add9)'],
  category: 'major',
  description: 'A major triad with the 9th added but no 7th. Open, modern, "cinematic guitar".',
  derivation: 'Major triad + the 9th (= the 2nd, an octave up). Distinct from sus2 — the 3rd is still present.',
  flavor: 'airy',
  tones: [
    ROOT,
    { semitones: 4, label: '3', name: 'Major 3rd', role: 'Major 3rd holds brightness.' },
    PERFECT_5,
    { semitones: 14, label: '9', name: 'Major 9th',
      role: 'Major 9th sits above the chord, adding airy, open color without 7th-clutter.' },
  ],
});

const M_ADD9 = def({
  id: 'mAdd9',
  name: 'Minor Add 9',
  symbol: 'm(add9)',
  aliases: ['min(add9)', 'm add9'],
  category: 'minor',
  description: 'A minor triad with the 9th added but no 7th. Spacious, melancholy, yearning.',
  derivation: 'Minor triad + the 9th. The minor 3rd and major 9th are a major 7 apart — the shimmering tension at the heart of the sound.',
  flavor: 'yearning',
  tones: [
    ROOT,
    { semitones: 3, label: 'b3', name: 'Minor 3rd',
      role: 'Minor 3rd establishes the dark color.' },
    PERFECT_5,
    { semitones: 14, label: '9', name: 'Major 9th',
      role: 'Major 9th sits a major 7th above the b3 — bright color over dark grounding.' },
  ],
});

// ── 9th chords (with 7th) ─────────────────────────────────────────────────

const MAJ9 = def({
  id: 'maj9',
  name: 'Major 9',
  symbol: 'maj9',
  aliases: ['M9', 'Δ9'],
  category: 'major',
  description: 'Major 7 with a 9 stacked on top. Lush, expansive, the Steely-Dan-level of "pretty".',
  derivation: 'Major 7 + the 9 of the parent major scale (1, 3, 5, 7, 9).',
  flavor: 'lush',
  tones: [
    ROOT,
    { semitones: 4, label: '3', name: 'Major 3rd', role: 'Major 3rd holds brightness.' },
    PERFECT_5,
    { semitones: 11, label: '7', name: 'Major 7th',
      role: 'Major 7th provides the leading-tone color of the maj7.' },
    { semitones: 14, label: '9', name: 'Major 9th',
      role: 'Major 9th extends the chord upward into airy color.' },
  ],
});

const DOM9 = def({
  id: 'dom9',
  name: 'Dominant 9',
  symbol: '9',
  aliases: ['7add9', 'dom9'],
  category: 'dominant',
  description: 'Dominant 7 plus a natural 9. Funkier and more lyrical than a plain dom7 — the 9 sweetens the tension.',
  derivation: 'Dom7 + the 9 (1, 3, 5, b7, 9). The 9 is the same pitch in major and Mixolydian.',
  harmonicFunction: 'Dominant (V9)',
  flavor: 'soulful',
  tones: [
    ROOT,
    { semitones: 4, label: '3', name: 'Major 3rd',
      role: 'Major 3rd partners with the b7 to form the dominant tritone.' },
    PERFECT_5,
    { semitones: 10, label: 'b7', name: 'Minor 7th',
      role: 'Minor 7th drives the dominant tension toward resolution.' },
    { semitones: 14, label: '9', name: 'Major 9th',
      role: 'Major 9th sweetens the dominant — color over tension.' },
  ],
});

const MIN9 = def({
  id: 'min9',
  name: 'Minor 9',
  symbol: 'm9',
  aliases: ['min9'],
  category: 'minor',
  description: 'Minor 7 with a natural 9 — silky, hopeful minor. Diatonic to Dorian and natural minor.',
  derivation: 'Minor 7 + the 9 (1, b3, 5, b7, 9). The 9 sits a major 7th above the b3 — that interval is the chord\'s shimmer.',
  flavor: 'silky',
  tones: [
    ROOT,
    { semitones: 3, label: 'b3', name: 'Minor 3rd',
      role: 'Minor 3rd grounds the chord in minor.' },
    PERFECT_5,
    { semitones: 10, label: 'b7', name: 'Minor 7th',
      role: 'Minor 7th adds smooth color without dominant pull.' },
    { semitones: 14, label: '9', name: 'Major 9th',
      role: 'Major 9th adds airy color above the minor body.' },
  ],
});

// ── Catalog ────────────────────────────────────────────────────────────────

export const CHORDS: Record<string, ChordDef> = {
  // Triads
  maj:    MAJOR,
  min:    MINOR,
  dim:    DIMINISHED,
  aug:    AUGMENTED,
  sus2:   SUS2,
  sus4:   SUS4,
  // 6th
  maj6:   MAJ6,
  min6:   MIN6,
  // Sevenths
  maj7:   MAJ7,
  dom7:   DOM7,
  min7:   MIN7,
  mMaj7:  M_MAJ7,
  m7b5:   M7B5,
  dim7:   DIM7,
  '7sus4':SEVEN_SUS4,
  // add9
  add9:   ADD9,
  mAdd9:  M_ADD9,
  // 9ths
  maj9:   MAJ9,
  dom9:   DOM9,
  min9:   MIN9,
};

export const CHORD_LIST: ChordDef[] = Object.values(CHORDS);

// Backward-compatible category groupings used by the picker / harmonic field.
export const CHORDS_BY_CATEGORY: Record<ChordCategory, ChordDef[]> = {
  major:      CHORD_LIST.filter((c) => c.category === 'major'),
  minor:      CHORD_LIST.filter((c) => c.category === 'minor'),
  dominant:   CHORD_LIST.filter((c) => c.category === 'dominant'),
  diminished: CHORD_LIST.filter((c) => c.category === 'diminished'),
  suspended:  CHORD_LIST.filter((c) => c.category === 'suspended'),
  augmented:  CHORD_LIST.filter((c) => c.category === 'augmented'),
};

// ── Generation helpers ─────────────────────────────────────────────────────

/** Resolve chord + root to absolute pitch classes (mod 12). */
export function chordPitches(chord: ChordDef, root: PitchClass): PitchClass[] {
  return chord.tones.map(
    (t) => (((root + t.semitones) % 12) + 12) % 12 as PitchClass,
  );
}

/** Map: pitch class → chord-tone label ("1","b3","5","b7"). */
export function chordToneLabels(
  chord: ChordDef,
  root: PitchClass,
): Map<PitchClass, string> {
  const map = new Map<PitchClass, string>();
  for (const t of chord.tones) {
    const pc = (((root + t.semitones) % 12) + 12) % 12 as PitchClass;
    // Last write wins — for compound intervals (e.g. maj9's 9 vs sus2's 2)
    // the *lowest-octave* tone is what we want as the label, so we set only
    // if not already set.
    if (!map.has(pc)) map.set(pc, t.label);
  }
  return map;
}

/** Match a pc-set to a chord def, mod 12. */
export function matchChord(intervalsFromRoot: number[]): ChordDef | null {
  const norm = Array.from(
    new Set(intervalsFromRoot.map((i) => ((i % 12) + 12) % 12)),
  ).sort((a, b) => a - b);
  for (const c of CHORD_LIST) {
    const cn = Array.from(new Set(c.intervals.map((i) => i % 12))).sort(
      (a, b) => a - b,
    );
    if (cn.length !== norm.length) continue;
    let ok = true;
    for (let i = 0; i < cn.length; i++) {
      if (cn[i] !== norm[i]) {
        ok = false;
        break;
      }
    }
    if (ok) return c;
  }
  return null;
}
