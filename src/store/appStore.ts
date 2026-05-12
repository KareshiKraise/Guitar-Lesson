import { create } from 'zustand';
import type { PitchReading } from '../pitch-detection/detector';
import type { Exercise, ExerciseProgress } from '../exercises/types';
import { initialProgress, validatePlayed, type ValidationOutcome } from '../exercises/validator';
import { randomExercise } from '../exercises/generator';
import type { InstrumentId } from '../instruments/types';
import { getInstrument } from '../instruments/registry';
import {
  DEFAULT_TUNING_ID,
  TUNINGS,
} from '../instruments/guitar/tunings';
import {
  midisForPitchClassGuitar,
  type Tuning,
  STANDARD_TUNING,
} from '../instruments/guitar/geometry';
import type { PitchClass } from '../music-theory/types';
import { noteFromMidi, pitchClassOf } from '../music-theory/notes';

export type MicStatus = 'idle' | 'requesting' | 'on' | 'denied' | 'error';
export type AppMode = 'practice' | 'explore' | 'intervals' | 'caged';

export interface FeedbackEvent {
  tick: number;
  kind: 'correct' | 'incorrect' | 'redundant';
  midi: number;
  noteName: string;
}

interface AppState {
  mode: AppMode;
  instrument: InstrumentId;
  guitarTuningId: string;

  micStatus: MicStatus;
  micError: string | null;
  level: number;
  confidence: number;
  lastReading: PitchReading | null;

  exercise: Exercise;
  progress: ExerciseProgress;
  feedback: FeedbackEvent | null;

  setMode: (m: AppMode) => void;
  setInstrument: (id: InstrumentId) => void;
  setGuitarTuningId: (id: string) => void;
  setMicStatus: (s: MicStatus, err?: string | null) => void;
  setLevel: (l: number) => void;
  setReading: (r: PitchReading | null) => void;
  registerPlayedNote: (r: PitchReading) => ValidationOutcome;
  registerUserPlay: (midi: number) => ValidationOutcome;
  nextExercise: () => void;
  restartExercise: () => void;
}

const seedExercise = randomExercise();

export function getActiveTuning(state: Pick<AppState, 'guitarTuningId'>): Tuning {
  return TUNINGS[state.guitarTuningId] ?? STANDARD_TUNING;
}

/** MIDIs the active exercise considers "expected" on the active instrument. */
export function expectedMidisFor(
  state: Pick<AppState, 'exercise' | 'instrument' | 'guitarTuningId'>,
): number[] {
  if (state.exercise.kind !== 'find_all') return [];
  if (state.instrument === 'guitar') {
    return midisForPitchClassGuitar(state.exercise.target, getActiveTuning(state));
  }
  return getInstrument(state.instrument).midisForPitchClass(state.exercise.target);
}

function applyValidation(
  state: AppState,
  played: { midi: number; pitchClass: PitchClass },
  noteName: string,
): { outcome: ValidationOutcome; partial: Partial<AppState> } {
  const expected = expectedMidisFor(state);
  const result = validatePlayed(state.exercise, state.progress, played, expected);
  const tick = (state.feedback?.tick ?? 0) + 1;
  return {
    outcome: result.outcome,
    partial: {
      progress: result.next,
      feedback: {
        tick,
        kind: result.outcome.kind,
        midi: played.midi,
        noteName,
      },
    },
  };
}

export const useAppStore = create<AppState>((set, get) => ({
  mode: 'practice',
  instrument: 'guitar',
  guitarTuningId: DEFAULT_TUNING_ID,
  micStatus: 'idle',
  micError: null,
  level: 0,
  confidence: 0,
  lastReading: null,

  exercise: seedExercise,
  progress: initialProgress(seedExercise),
  feedback: null,

  setMode: (m) => set({ mode: m }),
  setInstrument: (id) => {
    const ex = get().exercise;
    set({
      instrument: id,
      progress: initialProgress(ex),
      feedback: null,
    });
  },
  setGuitarTuningId: (id) => {
    if (!TUNINGS[id]) return;
    const ex = get().exercise;
    // Tuning change shifts which MIDIs exist; reset progress so completion
    // counts stay coherent.
    set({
      guitarTuningId: id,
      progress: initialProgress(ex),
      feedback: null,
    });
  },
  setMicStatus: (s, err = null) => set({ micStatus: s, micError: err }),
  setLevel: (l) => set({ level: l }),
  setReading: (r) =>
    set({
      lastReading: r,
      confidence: r ? r.confidence : 0,
    }),

  registerPlayedNote: (r) => {
    const state = get();
    const { outcome, partial } = applyValidation(
      state,
      { midi: r.midi, pitchClass: r.pitchClass },
      `${r.note.name}${r.note.octave}`,
    );
    set({
      ...partial,
      lastReading: r,
      confidence: r.confidence,
    });
    return outcome;
  },

  registerUserPlay: (midi) => {
    const state = get();
    const note = noteFromMidi(midi);
    const { outcome, partial } = applyValidation(
      state,
      { midi, pitchClass: pitchClassOf(midi) },
      `${note.name}${note.octave}`,
    );
    set(partial);
    return outcome;
  },

  nextExercise: () => {
    const prev = get().exercise;
    const ex = randomExercise({
      excludePitchClass: prev.kind === 'find_all' ? prev.target : null,
    });
    set({ exercise: ex, progress: initialProgress(ex), feedback: null });
  },

  restartExercise: () => {
    const ex = get().exercise;
    set({ progress: initialProgress(ex), feedback: null });
  },
}));
