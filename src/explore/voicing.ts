import type { DisplayMode, VoicingNote } from '../instruments/types';
import { CHORDS } from '../music-theory/chords';
import { nameOf, pitchClassOf } from '../music-theory/notes';
import { SCALES, characteristicPitchClasses, pitchesFor } from '../music-theory/scales';
import { diffScales } from '../music-theory/harmony';
import type { PitchClass } from '../music-theory/types';
import type {
  ChordSelection,
  CompareSelection,
  ScaleSelection,
} from './types';

function labelFor(
  pc: PitchClass,
  displayMode: DisplayMode,
  intervalOrDegree: string | undefined,
  degreeNumber: number | undefined,
): string {
  switch (displayMode) {
    case 'name':
      return nameOf(pc);
    case 'interval':
      return intervalOrDegree ?? nameOf(pc);
    case 'degree':
      return degreeNumber != null ? String(degreeNumber) : intervalOrDegree ?? nameOf(pc);
  }
}

/** Voicing for a scale highlight on the neck. */
export function buildScaleVoicing(
  selection: ScaleSelection,
  displayMode: DisplayMode,
): VoicingNote[] {
  const scale = SCALES[selection.scaleId];
  if (!scale) return [];
  const characteristic = new Set<PitchClass>(
    characteristicPitchClasses(scale, selection.rootPc),
  );
  const out: VoicingNote[] = [];
  scale.intervals.forEach((iv, i) => {
    const pc = (((selection.rootPc + iv) % 12) + 12) % 12 as PitchClass;
    const isRoot = i === 0;
    const isChar = characteristic.has(pc);
    out.push({
      pitchClass: pc,
      tone: isRoot ? 'root' : isChar ? 'characteristic' : 'scale',
      label: labelFor(pc, displayMode, scale.degreeLabels[i], i + 1),
    });
  });
  return out;
}

/** Voicing for a chord, optionally over a scale context. */
export function buildChordVoicing(
  selection: ChordSelection,
  displayMode: DisplayMode,
): VoicingNote[] {
  const chord = CHORDS[selection.chordId];
  if (!chord) return [];

  const out: VoicingNote[] = [];

  if (selection.scaleContext) {
    // Scale layer first (so chord overrides).
    const scaleVoicing = buildScaleVoicing(selection.scaleContext, displayMode);
    for (const v of scaleVoicing) {
      // Tone down scale notes that aren't the root of the scale, so chord tones pop.
      out.push({
        ...v,
        tone: v.tone === 'root' ? 'scale' : 'scale',
      });
    }
  }

  chord.tones.forEach((t, i) => {
    const pc = (((selection.rootPc + t.semitones) % 12) + 12) % 12 as PitchClass;
    const isRoot = i === 0;
    out.push({
      pitchClass: pc,
      tone: isRoot ? 'root' : 'chord',
      label: labelFor(pc, displayMode, t.label, i + 1),
    });
  });
  return out;
}

export interface CompareVoicings {
  a: VoicingNote[];
  b: VoicingNote[];
  diff: { shared: PitchClass[]; aOnly: PitchClass[]; bOnly: PitchClass[] };
}

/**
 * Side-by-side voicings with diff highlighting:
 *   - Notes in both: rendered as scale.
 *   - Notes only in A: shown in A as 'altered-removed' (the thing that disappears).
 *   - Notes only in B: shown in B as 'altered-add' (the new color).
 *   - Roots are emphasized.
 */
export function buildCompareVoicings(
  selection: CompareSelection,
  displayMode: DisplayMode,
): CompareVoicings {
  const scaleA = SCALES[selection.a.scaleId];
  const scaleB = SCALES[selection.b.scaleId];
  if (!scaleA || !scaleB) {
    return { a: [], b: [], diff: { shared: [], aOnly: [], bOnly: [] } };
  }
  const aPitches = pitchesFor(scaleA, selection.a.rootPc);
  const bPitches = pitchesFor(scaleB, selection.b.rootPc);
  const diff = diffScales(aPitches, bPitches);

  const aSet = new Set(aPitches);
  const bSet = new Set(bPitches);

  const aVoicing: VoicingNote[] = [];
  scaleA.intervals.forEach((iv, i) => {
    const pc = (((selection.a.rootPc + iv) % 12) + 12) % 12 as PitchClass;
    const isRoot = i === 0;
    const inB = bSet.has(pc);
    aVoicing.push({
      pitchClass: pc,
      tone: isRoot ? 'root' : inB ? 'scale' : 'altered-removed',
      label: labelFor(pc, displayMode, scaleA.degreeLabels[i], i + 1),
    });
  });

  const bVoicing: VoicingNote[] = [];
  scaleB.intervals.forEach((iv, i) => {
    const pc = (((selection.b.rootPc + iv) % 12) + 12) % 12 as PitchClass;
    const isRoot = i === 0;
    const inA = aSet.has(pc);
    bVoicing.push({
      pitchClass: pc,
      tone: isRoot ? 'root' : inA ? 'scale' : 'altered-add',
      label: labelFor(pc, displayMode, scaleB.degreeLabels[i], i + 1),
    });
  });

  return {
    a: aVoicing,
    b: bVoicing,
    diff: {
      shared: diff.shared,
      aOnly: diff.removed,
      bOnly: diff.added,
    },
  };
}

export { pitchClassOf };
