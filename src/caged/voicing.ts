/**
 * Translate CAGED state (shape + view mode + scale overlay + exercise
 * progress) into the abstract VoicingNote[] format the guitar renderer
 * consumes. Every entry is MIDI-anchored so each fret position lights up
 * independently — the renderer's "pickVoicing by midi" path handles the
 * layering of scale overlay under chord tones.
 *
 * Pure — no React, no Zustand. The store calls it with current state.
 */

import type { VoicingNote, NoteTone } from '../instruments/types';
import { nameOf, pitchClassOf } from '../music-theory/notes';
import { SCALES, type ScaleDef } from '../music-theory/scales';
import {
  CAGED_SHAPES,
  type CagedRole,
  type CagedShapeId,
} from '../music-theory/caged';
import type { PitchClass } from '../music-theory/types';
import {
  DEFAULT_FRET_COUNT,
  STANDARD_TUNING,
  type Tuning,
} from '../instruments/guitar/geometry';
import {
  resolveScaleOverlay,
  resolveShape,
} from './geometry';
import type {
  CagedDisplayMode,
  CagedExerciseKind,
  CagedViewMode,
  ChordToneFilter,
} from './types';

interface BuildOptions {
  shapeId: CagedShapeId;
  rootPc: PitchClass;
  viewMode: CagedViewMode;
  displayMode: CagedDisplayMode;
  /** Active scale id for `shape_scale` / play_scale exercises. */
  scaleId?: string;
  /** Filter chord-tone display in shape mode. */
  toneFilter?: ChordToneFilter;
  /** Active exercise (if any) — drives target/completed highlighting. */
  exercise?: {
    kind: CagedExerciseKind;
    expectedMidis: number[];
    completedMidis: number[];
    /** True until the user clicks "Reveal" in hidden mode. */
    hideTargets?: boolean;
  };
  /** Tuning + fret count from the active instrument context. */
  tuning?: Tuning;
  maxFret?: number;
}

// ── Label helpers ─────────────────────────────────────────────────────────

function chordToneLabel(
  role: CagedRole,
  pc: PitchClass,
  display: CagedDisplayMode,
): string {
  switch (display) {
    case 'name':
      return nameOf(pc);
    case 'interval':
      return role; // R / 3 / 5
    case 'degree':
      return role === 'R' ? '1' : role;
  }
}

function scaleNoteLabel(
  degree: string,
  pc: PitchClass,
  display: CagedDisplayMode,
): string {
  if (display === 'name') return nameOf(pc);
  // Both interval and degree use the scale-degree label for non-chord scale notes.
  return degree;
}

// ── Builder ───────────────────────────────────────────────────────────────

/**
 * Build the voicing for the active CAGED context.
 *
 * Layering rules (in MIDI-specific entries, so each fret slot resolves
 * independently):
 *
 *   shape:           chord tones only (root / chord).
 *   shape_scale:     scale-overlay cells under chord cells. Non-chord scale
 *                    notes render as 'scale'; chord cells override.
 *   connection:      current shape + next shape. Shared chord-tone MIDIs
 *                    render as 'characteristic' (the bridge).
 *   compare:         shape rendered alongside its pentatonic overlay; shared
 *                    notes neutral, scale-only notes 'altered-add'.
 *
 * When an exercise is active, target / completed flags override the
 * theory-driven tone so practice state always wins visually.
 */
export function buildCagedVoicing(opts: BuildOptions): VoicingNote[] {
  const tuning = opts.tuning ?? STANDARD_TUNING;
  const maxFret = opts.maxFret ?? DEFAULT_FRET_COUNT;
  const out: VoicingNote[] = [];

  const exerciseExpected = new Set(opts.exercise?.expectedMidis ?? []);
  const exerciseCompleted = new Set(opts.exercise?.completedMidis ?? []);
  const hideTargets = !!opts.exercise?.hideTargets;

  // ── Scale overlay layer ──────────────────────────────────────────────
  if (opts.viewMode === 'shape_scale' || opts.viewMode === 'compare') {
    const scale = SCALES[opts.scaleId ?? 'ionian'] ?? SCALES.ionian;
    const overlay = resolveScaleOverlay(
      opts.shapeId,
      opts.rootPc,
      scale,
      tuning,
      maxFret,
      // The compare mode shows the scale in a wider region for context.
      opts.viewMode === 'compare' ? { low: 2, high: 3 } : { low: 1, high: 2 },
    );
    for (const n of overlay) {
      if (n.isChordTone) continue; // chord layer will draw this.
      const tone: NoteTone = opts.viewMode === 'compare' ? 'altered-add' : 'scale';
      out.push({
        pitchClass: n.pitchClass,
        midi: n.midi,
        tone,
        label: scaleNoteLabel(n.degree, n.pitchClass, opts.displayMode),
      });
    }
  }

  // ── Connection layer: next shape rendered first so current shape overrides shared MIDIs ──
  if (opts.viewMode === 'connection') {
    const nextId = CAGED_SHAPES[opts.shapeId].nextShape;
    const nextRes = resolveShape(nextId, opts.rootPc, tuning, maxFret);
    const curMidis = new Set(
      resolveShape(opts.shapeId, opts.rootPc, tuning, maxFret).cells.map(
        (c) => c.midi,
      ),
    );
    for (const c of nextRes.cells) {
      const shared = curMidis.has(c.midi);
      out.push({
        pitchClass: c.pitchClass,
        midi: c.midi,
        // Shared MIDIs get characteristic so the bridge note pulses.
        tone: shared
          ? 'characteristic'
          : c.role === 'R'
            ? 'altered-add'
            : 'altered-add',
        label: chordToneLabel(c.role, c.pitchClass, opts.displayMode),
      });
    }
  }

  // ── Chord-tone layer (always drawn last so it wins on shared frets) ──
  const cur = resolveShape(opts.shapeId, opts.rootPc, tuning, maxFret);
  const filter = opts.toneFilter ?? 'all';
  for (const c of cur.cells) {
    if (filter !== 'all' && c.role !== filter) continue;
    const baseTone: NoteTone = c.role === 'R' ? 'root' : 'chord';
    out.push({
      pitchClass: c.pitchClass,
      midi: c.midi,
      tone: baseTone,
      label: chordToneLabel(c.role, c.pitchClass, opts.displayMode),
    });
  }

  // ── Exercise overlay — practice flags trump theory ──
  if (opts.exercise) {
    // Target highlights (pending) — drawn unless hidden.
    if (!hideTargets) {
      for (const midi of exerciseExpected) {
        if (exerciseCompleted.has(midi)) continue;
        out.push({
          pitchClass: pitchClassOf(midi),
          midi,
          tone: 'target',
          // Keep the same label scheme as the theory layer so users can read
          // intervals on targets too.
          label: labelForMidi(midi, opts, cur, exerciseExpected, opts.displayMode),
        });
      }
    }
    for (const midi of exerciseCompleted) {
      out.push({
        pitchClass: pitchClassOf(midi),
        midi,
        tone: 'completed',
        label: labelForMidi(midi, opts, cur, exerciseExpected, opts.displayMode),
      });
    }
  }

  return out;
}

/** Look up an interval/degree label for an arbitrary MIDI under the active shape. */
function labelForMidi(
  midi: number,
  opts: BuildOptions,
  cur: { cells: { midi: number; role: CagedRole; pitchClass: PitchClass }[] },
  _expected: Set<number>,
  display: CagedDisplayMode,
): string {
  const cell = cur.cells.find((c) => c.midi === midi);
  if (cell) return chordToneLabel(cell.role, cell.pitchClass, display);
  if (display === 'name') return nameOf(pitchClassOf(midi));
  // Fall back to scale degree if there's an overlay scale.
  const scale: ScaleDef | undefined = opts.scaleId ? SCALES[opts.scaleId] : SCALES.ionian;
  if (!scale) return nameOf(pitchClassOf(midi));
  const pc = pitchClassOf(midi);
  const idx = scale.intervals.findIndex(
    (iv) => ((opts.rootPc + iv) % 12 + 12) % 12 === pc,
  );
  if (idx < 0) return nameOf(pc);
  return scale.degreeLabels[idx];
}
