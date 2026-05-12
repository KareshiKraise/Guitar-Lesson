/**
 * Bridge between abstract CAGED shapes (`music-theory/caged`) and concrete
 * guitar geometry (string × fret on a given tuning).
 *
 * Lives here, not in `music-theory/`, because it depends on tuning — and
 * tuning is an instrument concern, not a theoretical one. The pure shape
 * data is held in the theory layer; this module *resolves* it.
 */

import {
  CAGED_SHAPES,
  shapeOffsetRange,
  type CagedShape,
  type CagedShapeId,
} from '../music-theory/caged';
import {
  DEFAULT_FRET_COUNT,
  STANDARD_TUNING,
  midiAt,
  type Tuning,
} from '../instruments/guitar/geometry';
import { pitchClassOf } from '../music-theory/notes';
import { pitchesFor, type ScaleDef } from '../music-theory/scales';
import type { PitchClass } from '../music-theory/types';
import type { ResolvedScaleNote, ResolvedShapeCell } from './types';

/**
 * Anchor fret for a shape rooted at `rootPc` on the given tuning. Picks
 * the *lowest* fret on the anchor string that still leaves the whole shape
 * playable within the visible neck (i.e. fretOffset min ≥ 0).
 */
export function anchorFretForRoot(
  shape: CagedShape,
  rootPc: PitchClass,
  tuning: Tuning = STANDARD_TUNING,
  maxFret: number = DEFAULT_FRET_COUNT,
): number {
  const openMidi = tuning.strings[shape.anchorStringIdx];
  const openPc = pitchClassOf(openMidi);
  // Distance from the open string to the root, modulo 12.
  const baseDistance = (((rootPc - openPc) % 12) + 12) % 12;
  const { min, max } = shapeOffsetRange(shape);

  // Try each octave of the root on the anchor string from low to high; pick
  // the first that fits in [0..maxFret] across the whole shape footprint.
  for (let octave = 0; octave <= 2; octave++) {
    const candidate = baseDistance + 12 * octave;
    if (candidate + min < 0) continue;
    if (candidate + max > maxFret) break;
    return candidate;
  }
  // Fallback: clamp to keep the anchor on the neck even if the shape spills.
  return Math.max(0, Math.min(maxFret, baseDistance));
}

/** Resolve a shape rooted at `rootPc` to concrete cells on the tuning. */
export function resolveShape(
  shapeId: CagedShapeId,
  rootPc: PitchClass,
  tuning: Tuning = STANDARD_TUNING,
  maxFret: number = DEFAULT_FRET_COUNT,
): { shape: CagedShape; anchorFret: number; cells: ResolvedShapeCell[] } {
  const shape = CAGED_SHAPES[shapeId];
  const anchorFret = anchorFretForRoot(shape, rootPc, tuning, maxFret);
  const cells: ResolvedShapeCell[] = [];
  for (const c of shape.cells) {
    const fret = anchorFret + c.fretOffset;
    if (fret < 0 || fret > maxFret) continue;
    const midi = midiAt(tuning, c.stringIdx, fret);
    cells.push({
      stringIdx: c.stringIdx,
      fret,
      midi,
      pitchClass: pitchClassOf(midi),
      role: c.role,
      isAnchor: !!c.isAnchor,
    });
  }
  return { shape, anchorFret, cells };
}

/**
 * Fret range covered by a shape on the active tuning. Used by the scale
 * overlay to bound which notes are "inside" the shape's region.
 *
 * The pad widens the region slightly so the scale doesn't feel boxed-in —
 * the user can see the scale tail off into the neighboring shape.
 */
export function shapeFretRange(
  shape: CagedShape,
  anchorFret: number,
  pad = { low: 0, high: 0 },
): { low: number; high: number } {
  const { min, max } = shapeOffsetRange(shape);
  return {
    low: Math.max(0, anchorFret + min - pad.low),
    high: anchorFret + max + pad.high,
  };
}

/**
 * Build the scale overlay for a shape: every position of every scale tone
 * that falls within the shape's region, on every string.
 *
 * Marks each note as a chord tone (with role) when its position coincides
 * with one of the shape's cells, so the renderer can layer the two.
 */
export function resolveScaleOverlay(
  shapeId: CagedShapeId,
  rootPc: PitchClass,
  scale: ScaleDef,
  tuning: Tuning = STANDARD_TUNING,
  maxFret: number = DEFAULT_FRET_COUNT,
  pad: { low: number; high: number } = { low: 1, high: 2 },
): ResolvedScaleNote[] {
  const { shape, anchorFret, cells } = resolveShape(shapeId, rootPc, tuning, maxFret);
  const range = shapeFretRange(shape, anchorFret, pad);
  const scalePcs = pitchesFor(scale, rootPc);
  const degreeByPc = new Map<PitchClass, string>();
  scalePcs.forEach((pc, i) => degreeByPc.set(pc, scale.degreeLabels[i]));

  const chordRoleByKey = new Map<string, ResolvedShapeCell>();
  for (const c of cells) {
    chordRoleByKey.set(`${c.stringIdx}:${c.fret}`, c);
  }

  const out: ResolvedScaleNote[] = [];
  for (let s = 0; s < tuning.strings.length; s++) {
    for (let f = Math.max(0, range.low); f <= Math.min(maxFret, range.high); f++) {
      const midi = midiAt(tuning, s, f);
      const pc = pitchClassOf(midi);
      const degree = degreeByPc.get(pc);
      if (!degree) continue;
      const chordCell = chordRoleByKey.get(`${s}:${f}`);
      out.push({
        stringIdx: s,
        fret: f,
        midi,
        pitchClass: pc,
        degree,
        isChordTone: !!chordCell,
        role: chordCell?.role,
      });
    }
  }
  return out;
}

/**
 * MIDIs whose pitch class is the given chord tone *and* whose fret position
 * falls within the active shape's region. Used by the exercise validator to
 * decide which roots / 3rds / 5ths "count".
 */
export function chordToneMidisInShape(
  shapeId: CagedShapeId,
  rootPc: PitchClass,
  role: 'R' | '3' | '5',
  tuning: Tuning = STANDARD_TUNING,
  maxFret: number = DEFAULT_FRET_COUNT,
): number[] {
  const { cells } = resolveShape(shapeId, rootPc, tuning, maxFret);
  return cells.filter((c) => c.role === role).map((c) => c.midi);
}

/**
 * For shape-transition drills: the chord-tone notes the user must hit to
 * "move from" the current shape into the next one. Defined as the next
 * shape's anchor-region chord tones — playing them lands the user in the
 * next position.
 */
export function transitionTargetMidis(
  shapeId: CagedShapeId,
  rootPc: PitchClass,
  tuning: Tuning = STANDARD_TUNING,
  maxFret: number = DEFAULT_FRET_COUNT,
): number[] {
  const nxt = CAGED_SHAPES[shapeId].nextShape;
  return resolveShape(nxt, rootPc, tuning, maxFret).cells.map((c) => c.midi);
}
