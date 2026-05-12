import type { PitchClass } from './types';

/**
 * Scale = a set of semitone offsets from a root, plus a parallel array of
 * scale-degree labels. Labels carry enharmonic information (b3 vs #2) which
 * pure intervals cannot. The pair `intervals[i] ↔ degreeLabels[i]` is the
 * canonical contract for every scale in the system.
 */
export interface ScaleDef {
  id: string;
  name: string;
  /** Semitones from root, ascending, root included as 0. */
  intervals: number[];
  /** Same length as `intervals` — display strings like "1","b3","#4","b7". */
  degreeLabels: string[];
  aliases?: string[];
  /** Indexes (into intervals[]) that define the scale's flavor relative to its parent. */
  characteristic?: number[];
  /** True if this scale is one of the 7 diatonic modes (used for harmonic field). */
  diatonic?: boolean;
  category: 'mode' | 'minor' | 'pentatonic' | 'blues' | 'major';
  /** One-line description shown in the side panel. */
  description?: string;
}

const D = {
  '1': '1',
  'b2': 'b2', '2': '2', '#2': '#2',
  'b3': 'b3', '3': '3',
  '4': '4', '#4': '#4',
  'b5': 'b5', '5': '5', '#5': '#5',
  'b6': 'b6', '6': '6', '#6': '#6',
  'b7': 'b7', '7': '7',
} as const;

export const SCALES: Record<string, ScaleDef> = {
  // ── 7 modes of the major scale ───────────────────────────────────────────
  ionian: {
    id: 'ionian',
    name: 'Ionian',
    intervals: [0, 2, 4, 5, 7, 9, 11],
    degreeLabels: [D['1'], D['2'], D['3'], D['4'], D['5'], D['6'], D['7']],
    aliases: ['Major'],
    diatonic: true,
    category: 'mode',
    description: 'The major scale — the brightest, most stable tonal center.',
  },
  dorian: {
    id: 'dorian',
    name: 'Dorian',
    intervals: [0, 2, 3, 5, 7, 9, 10],
    degreeLabels: [D['1'], D['2'], D['b3'], D['4'], D['5'], D['6'], D['b7']],
    characteristic: [5], // natural 6th — the Dorian color
    diatonic: true,
    category: 'mode',
    description: 'Minor with a natural 6 — hopeful, jazzy minor.',
  },
  phrygian: {
    id: 'phrygian',
    name: 'Phrygian',
    intervals: [0, 1, 3, 5, 7, 8, 10],
    degreeLabels: [D['1'], D['b2'], D['b3'], D['4'], D['5'], D['b6'], D['b7']],
    characteristic: [1], // b2
    diatonic: true,
    category: 'mode',
    description: 'Minor with a b2 — Spanish, dark, exotic edge.',
  },
  lydian: {
    id: 'lydian',
    name: 'Lydian',
    intervals: [0, 2, 4, 6, 7, 9, 11],
    degreeLabels: [D['1'], D['2'], D['3'], D['#4'], D['5'], D['6'], D['7']],
    characteristic: [3], // #4
    diatonic: true,
    category: 'mode',
    description: 'Major with a #4 — floating, ethereal, bright tension.',
  },
  mixolydian: {
    id: 'mixolydian',
    name: 'Mixolydian',
    intervals: [0, 2, 4, 5, 7, 9, 10],
    degreeLabels: [D['1'], D['2'], D['3'], D['4'], D['5'], D['6'], D['b7']],
    characteristic: [6], // b7
    diatonic: true,
    category: 'mode',
    description: 'Major with a b7 — bluesy, dominant, rooted in V chords.',
  },
  aeolian: {
    id: 'aeolian',
    name: 'Aeolian',
    intervals: [0, 2, 3, 5, 7, 8, 10],
    degreeLabels: [D['1'], D['2'], D['b3'], D['4'], D['5'], D['b6'], D['b7']],
    aliases: ['Natural Minor'],
    diatonic: true,
    category: 'mode',
    description: 'Natural minor — the standard minor scale.',
  },
  locrian: {
    id: 'locrian',
    name: 'Locrian',
    intervals: [0, 1, 3, 5, 6, 8, 10],
    degreeLabels: [D['1'], D['b2'], D['b3'], D['4'], D['b5'], D['b6'], D['b7']],
    characteristic: [1, 4], // b2 and b5
    diatonic: true,
    category: 'mode',
    description: 'Minor with b2 and b5 — unstable, theoretical, half-diminished.',
  },
  // ── Other minor scales ───────────────────────────────────────────────────
  harmonic_minor: {
    id: 'harmonic_minor',
    name: 'Harmonic Minor',
    intervals: [0, 2, 3, 5, 7, 8, 11],
    degreeLabels: [D['1'], D['2'], D['b3'], D['4'], D['5'], D['b6'], D['7']],
    characteristic: [6], // raised 7th
    category: 'minor',
    description: 'Minor with a raised 7 — exotic leading tone, classical drama.',
  },
  melodic_minor: {
    id: 'melodic_minor',
    name: 'Melodic Minor',
    intervals: [0, 2, 3, 5, 7, 9, 11],
    degreeLabels: [D['1'], D['2'], D['b3'], D['4'], D['5'], D['6'], D['7']],
    characteristic: [5, 6], // natural 6 and 7
    category: 'minor',
    description: 'Jazz minor — minor with natural 6 and 7, smooth ascending.',
  },
  // ── Pentatonics & Blues ──────────────────────────────────────────────────
  pentatonic_major: {
    id: 'pentatonic_major',
    name: 'Major Pentatonic',
    intervals: [0, 2, 4, 7, 9],
    degreeLabels: [D['1'], D['2'], D['3'], D['5'], D['6']],
    category: 'pentatonic',
    description: 'Five notes of major — no half-steps, no wrong notes.',
  },
  pentatonic_minor: {
    id: 'pentatonic_minor',
    name: 'Minor Pentatonic',
    intervals: [0, 3, 5, 7, 10],
    degreeLabels: [D['1'], D['b3'], D['4'], D['5'], D['b7']],
    category: 'pentatonic',
    description: 'Five notes of natural minor — the rock and blues backbone.',
  },
  blues: {
    id: 'blues',
    name: 'Blues',
    intervals: [0, 3, 5, 6, 7, 10],
    degreeLabels: [D['1'], D['b3'], D['4'], D['b5'], D['5'], D['b7']],
    characteristic: [3], // the b5 "blue note"
    category: 'blues',
    description: 'Minor pentatonic plus a b5 — the canonical "blue note".',
  },
};

export const SCALE_LIST: ScaleDef[] = Object.values(SCALES);
export const MODE_LIST: ScaleDef[] = SCALE_LIST.filter((s) => s.category === 'mode');

/** Resolve scale + root to absolute pitch classes, in scale order. */
export function pitchesFor(scale: ScaleDef, root: PitchClass): PitchClass[] {
  return scale.intervals.map((iv) => (((root + iv) % 12) + 12) % 12 as PitchClass);
}

/** Map: pitch class → degree label (e.g. { 0:'1', 2:'2', 4:'3', ... } for C major). */
export function degreeLabelMap(
  scale: ScaleDef,
  root: PitchClass,
): Map<PitchClass, string> {
  const map = new Map<PitchClass, string>();
  scale.intervals.forEach((iv, i) => {
    const pc = (((root + iv) % 12) + 12) % 12 as PitchClass;
    map.set(pc, scale.degreeLabels[i]);
  });
  return map;
}

/** Pitch classes that are characteristic (modal color tones) for the scale. */
export function characteristicPitchClasses(scale: ScaleDef, root: PitchClass): PitchClass[] {
  if (!scale.characteristic) return [];
  return scale.characteristic.map(
    (idx) => (((root + scale.intervals[idx]) % 12) + 12) % 12 as PitchClass,
  );
}

/** Return all scales of category 'mode' (the seven major-scale modes). */
export function getModes(): ScaleDef[] {
  return MODE_LIST;
}
