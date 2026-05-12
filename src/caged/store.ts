/**
 * CAGED-mode Zustand store. Owns shape/root/view selection, the active
 * exercise (if any), progress, and the mic / click validators.
 *
 * Reads instrument/tuning from the global appStore so the mic pipeline can
 * dispatch into us without coupling to CAGED specifics — exactly the same
 * pattern as the intervals store.
 */

import { create } from 'zustand';
import type { PitchClass } from '../music-theory/types';
import type { PitchReading } from '../pitch-detection/detector';
import { noteFromMidi, pitchClassOf } from '../music-theory/notes';
import { CAGED_SHAPES, nextShape, prevShape, type CagedShapeId } from '../music-theory/caged';
import { SCALES } from '../music-theory/scales';
import {
  useAppStore,
  getActiveTuning,
} from '../store/appStore';
import {
  DEFAULT_FRET_COUNT,
  STANDARD_TUNING,
  midiAt,
  type Tuning,
} from '../instruments/guitar/geometry';
import {
  chordToneMidisInShape,
  resolveScaleOverlay,
  resolveShape,
  transitionTargetMidis,
} from './geometry';
import {
  computeCagedStats,
  initialCagedProgress,
  validateCagedPlayed,
  type CagedOutcome,
} from './validator';
import { generateCagedExercise } from './generator';
import type {
  CagedDisplayMode,
  CagedExercise,
  CagedExerciseKind,
  CagedProgress,
  CagedViewMode,
  ChordToneFilter,
} from './types';

export interface CagedFeedbackEvent {
  tick: number;
  kind: 'correct' | 'incorrect' | 'redundant';
  midi: number;
  noteName: string;
}

interface SettingsState {
  shapeId: CagedShapeId;
  rootPc: PitchClass;
  viewMode: CagedViewMode;
  displayMode: CagedDisplayMode;
  scaleId: string;
  toneFilter: ChordToneFilter;
  /** 'off' = pure visualization; otherwise the exercise the user is drilling. */
  exerciseKind: CagedExerciseKind | 'off';
  hidden: boolean;
  speedMode: boolean;
}

export interface CagedState extends SettingsState {
  exercise: CagedExercise | null;
  progress: CagedProgress;
  feedback: CagedFeedbackEvent | null;

  // settings
  setShape: (s: CagedShapeId) => void;
  cycleShapeNext: () => void;
  cycleShapePrev: () => void;
  setRoot: (pc: PitchClass) => void;
  setViewMode: (m: CagedViewMode) => void;
  setDisplayMode: (m: CagedDisplayMode) => void;
  setScale: (id: string) => void;
  setToneFilter: (t: ChordToneFilter) => void;
  setExerciseKind: (k: CagedExerciseKind | 'off') => void;
  setHidden: (h: boolean) => void;
  setSpeedMode: (s: boolean) => void;

  // exercise control
  nextExercise: () => void;
  restartExercise: () => void;
  revealAnswers: () => void;

  // validation
  registerPlayedReading: (r: PitchReading) => CagedOutcome;
  registerUserPlay: (midi: number) => CagedOutcome;
}

const DEFAULT_SETTINGS: SettingsState = {
  shapeId: 'E',
  rootPc: 0, // C
  viewMode: 'shape',
  displayMode: 'interval',
  scaleId: 'ionian',
  toneFilter: 'all',
  exerciseKind: 'off',
  hidden: false,
  speedMode: false,
};

// ─── Expected-MIDI resolution ────────────────────────────────────────────

function activeTuning(): { tuning: Tuning; maxFret: number } {
  const app = useAppStore.getState();
  // CAGED is guitar-only by design; if the user switches to keyboard, keep
  // the resolver working off the standard tuning so visuals don't crash.
  const tuning = app.instrument === 'guitar' ? getActiveTuning(app) : STANDARD_TUNING;
  return { tuning, maxFret: DEFAULT_FRET_COUNT };
}

/** Returns the MIDIs the exercise considers "expected" on the active tuning. */
export function expectedCagedMidis(exercise: CagedExercise | null): number[] {
  if (!exercise) return [];
  const { tuning, maxFret } = activeTuning();
  switch (exercise.kind) {
    case 'find_roots':
      return chordToneMidisInShape(exercise.shapeId, exercise.rootPc, 'R', tuning, maxFret);
    case 'find_thirds':
      return chordToneMidisInShape(exercise.shapeId, exercise.rootPc, '3', tuning, maxFret);
    case 'find_fifths':
      return chordToneMidisInShape(exercise.shapeId, exercise.rootPc, '5', tuning, maxFret);
    case 'play_scale': {
      const scale = SCALES[exercise.scaleId ?? 'ionian'];
      if (!scale) return [];
      const overlay = resolveScaleOverlay(
        exercise.shapeId,
        exercise.rootPc,
        scale,
        tuning,
        maxFret,
      );
      // Unique MIDIs, sorted ascending.
      return [...new Set(overlay.map((n) => n.midi))].sort((a, b) => a - b);
    }
    case 'shape_transition':
      return transitionTargetMidis(exercise.shapeId, exercise.rootPc, tuning, maxFret);
  }
}

/**
 * Pitch classes the active CAGED context cares about. Used by the
 * stabilization pipeline as a soft bias on mic readings — same contract as
 * `expectedIntervalPitchClasses`.
 *
 * Takes the minimal subset of state needed so subscribing hooks can use
 * fine-grained selectors instead of pulling the whole store.
 */
export function expectedCagedPitchClasses(args: {
  shapeId: CagedShapeId;
  rootPc: PitchClass;
  exercise: CagedExercise | null;
}): PitchClass[] | null {
  if (args.exercise) {
    const midis = expectedCagedMidis(args.exercise);
    if (midis.length === 0) return null;
    return [...new Set(midis.map(pitchClassOf))];
  }
  // No exercise — bias toward the active shape's chord tones so detection
  // prefers them while the user explores.
  const { tuning, maxFret } = activeTuning();
  const { cells } = resolveShape(args.shapeId, args.rootPc, tuning, maxFret);
  const set = new Set<PitchClass>(cells.map((c) => c.pitchClass));
  return set.size ? [...set] : null;
}

function buildExercise(
  kind: CagedExerciseKind,
  shapeId: CagedShapeId,
  rootPc: PitchClass,
  scaleId: string,
  excludeRootPc?: PitchClass | null,
  excludeShapeId?: CagedShapeId | null,
): CagedExercise {
  return generateCagedExercise({
    kind,
    rootPc: kind === 'shape_transition' ? rootPc : undefined,
    shapeId: kind === 'shape_transition' ? shapeId : undefined,
    scaleId,
    excludeRootPc: excludeRootPc ?? undefined,
    excludeShapeId: excludeShapeId ?? undefined,
  });
}

export const useCagedStore = create<CagedState>((set, get) => ({
  ...DEFAULT_SETTINGS,
  exercise: null,
  progress: initialCagedProgress(),
  feedback: null,

  setShape: (s) => {
    set({ shapeId: s, feedback: null });
    refreshExercise(get, set, { keepKind: true });
  },
  cycleShapeNext: () => {
    const cur = get().shapeId;
    set({ shapeId: nextShape(cur), feedback: null });
    refreshExercise(get, set, { keepKind: true });
  },
  cycleShapePrev: () => {
    const cur = get().shapeId;
    set({ shapeId: prevShape(cur), feedback: null });
    refreshExercise(get, set, { keepKind: true });
  },
  setRoot: (pc) => {
    set({ rootPc: pc, feedback: null });
    refreshExercise(get, set, { keepKind: true });
  },
  setViewMode: (m) => set({ viewMode: m }),
  setDisplayMode: (m) => set({ displayMode: m }),
  setScale: (id) => {
    set({ scaleId: id });
    refreshExercise(get, set, { keepKind: true });
  },
  setToneFilter: (t) => set({ toneFilter: t }),

  setExerciseKind: (k) => {
    if (k === 'off') {
      set({ exerciseKind: 'off', exercise: null, progress: initialCagedProgress(), feedback: null });
      return;
    }
    const s = get();
    const ex = buildExercise(k, s.shapeId, s.rootPc, s.scaleId);
    // For non-transition exercises, the generator picks the shape/root —
    // pull those values back into settings so the visualizer follows along.
    set({
      exerciseKind: k,
      exercise: ex,
      shapeId: ex.shapeId,
      rootPc: ex.rootPc,
      progress: initialCagedProgress(),
      feedback: null,
    });
  },

  setHidden: (h) => set({ hidden: h }),
  setSpeedMode: (sp) => set({ speedMode: sp }),

  nextExercise: () => {
    const s = get();
    if (s.exerciseKind === 'off') return;
    const ex = buildExercise(
      s.exerciseKind,
      s.shapeId,
      s.rootPc,
      s.scaleId,
      s.exercise?.rootPc ?? null,
      s.exercise?.shapeId ?? null,
    );
    set({
      exercise: ex,
      shapeId: ex.shapeId,
      rootPc: ex.rootPc,
      progress: initialCagedProgress(),
      feedback: null,
    });
  },

  restartExercise: () => {
    set({ progress: initialCagedProgress(), feedback: null });
  },

  revealAnswers: () => set({ hidden: false }),

  registerPlayedReading: (r) => {
    const noteName = `${r.note.name}${r.note.octave}`;
    return validateAndPersist(get(), set, r.midi, noteName);
  },
  registerUserPlay: (midi) => {
    const note = noteFromMidi(midi);
    const noteName = `${note.name}${note.octave}`;
    return validateAndPersist(get(), set, midi, noteName);
  },
}));

function refreshExercise(
  get: () => CagedState,
  set: (partial: Partial<CagedState>) => void,
  opts: { keepKind: boolean },
) {
  const s = get();
  if (!opts.keepKind || s.exerciseKind === 'off') {
    set({ progress: initialCagedProgress(), feedback: null });
    return;
  }
  // Re-pin the exercise to the current settings so the user can keep
  // drilling the same kind on the new shape/root.
  const ex: CagedExercise = {
    id: `${s.exerciseKind}-${Date.now()}`,
    kind: s.exerciseKind,
    rootPc: s.rootPc,
    shapeId: s.shapeId,
    scaleId: s.scaleId,
    targetRole:
      s.exerciseKind === 'find_roots'
        ? 'R'
        : s.exerciseKind === 'find_thirds'
          ? '3'
          : s.exerciseKind === 'find_fifths'
            ? '5'
            : undefined,
  };
  set({ exercise: ex, progress: initialCagedProgress(), feedback: null });
}

function validateAndPersist(
  state: CagedState,
  set: (partial: Partial<CagedState>) => void,
  midi: number,
  noteName: string,
): CagedOutcome {
  if (!state.exercise) {
    // No active exercise — record the play as a click ack but no validation.
    const tick = (state.feedback?.tick ?? 0) + 1;
    set({ feedback: { tick, kind: 'redundant', midi, noteName } });
    return { kind: 'redundant' };
  }
  const expected = expectedCagedMidis(state.exercise);
  const { outcome, next } = validateCagedPlayed({
    exercise: state.exercise,
    progress: state.progress,
    played: { midi, pitchClass: pitchClassOf(midi) },
    expectedMidis: expected,
  });
  const tick = (state.feedback?.tick ?? 0) + 1;
  set({
    progress: next,
    feedback: { tick, kind: outcome.kind, midi, noteName },
  });
  return outcome;
}

/* Selectors --------------------------------------------------------------- */

export function selectCagedStats(s: CagedState) {
  return computeCagedStats(s.progress);
}

/** Anchor fret of the current shape on the active tuning. */
export function selectAnchorFret(s: CagedState): number {
  const { tuning, maxFret } = activeTuning();
  return resolveShape(s.shapeId, s.rootPc, tuning, maxFret).cells.find(
    (c) => c.isAnchor,
  )?.fret ?? 0;
}

/** Shared MIDIs between current and next shape — the "bridge notes". */
export function selectBridgeMidis(s: CagedState): number[] {
  const { tuning, maxFret } = activeTuning();
  const cur = resolveShape(s.shapeId, s.rootPc, tuning, maxFret).cells.map((c) => c.midi);
  const nxt = resolveShape(CAGED_SHAPES[s.shapeId].nextShape, s.rootPc, tuning, maxFret).cells.map(
    (c) => c.midi,
  );
  const curSet = new Set(cur);
  return nxt.filter((m) => curSet.has(m));
}

/** Convenience: a MIDI on the active tuning at (string, fret). */
export function midiOnActiveTuning(stringIdx: number, fret: number): number {
  const { tuning } = activeTuning();
  return midiAt(tuning, stringIdx, fret);
}
