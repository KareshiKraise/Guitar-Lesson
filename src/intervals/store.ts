/**
 * Interval-mode Zustand store. Owns the active drill, settings,
 * progress, and the mic / button validators.
 *
 * Reads instrument/tuning from `appStore` so the mic pipeline doesn't need
 * to know about intervals — it just dispatches accepted MIDIs here when the
 * top-level mode is 'intervals'.
 */

import { create } from 'zustand';
import type { PitchClass } from '../music-theory/types';
import type { PitchReading } from '../pitch-detection/detector';
import {
  intervalByName,
  INTERVAL_LIST,
  type IntervalName,
} from '../music-theory/intervals';
import { noteFromMidi, pitchClassOf } from '../music-theory/notes';
import { useAppStore, getActiveTuning } from '../store/appStore';
import {
  randomIntervalDrill,
  generateFindInterval,
  generateIdentifyInterval,
  generateIntervalSequence,
  generateCompareIntervals,
} from './generator';
import {
  computeStats,
  initialIntervalProgress,
  validateIntervalIdentification,
  validateIntervalPlayed,
  type IntervalOutcome,
} from './validator';
import { resolveIntervalTargets } from './positionFilter';
import type {
  DifficultyLevel,
  IntervalDirection,
  IntervalDrill,
  IntervalDrillKind,
  IntervalProgress,
  PositionConstraint,
} from './types';

export interface IntervalFeedbackEvent {
  tick: number;
  kind: 'correct' | 'incorrect' | 'redundant';
  midi: number;
  noteName: string;
}

interface SettingsState {
  /** 'auto' = generator picks each next drill; specific kind = pin the drill family. */
  drillKind: IntervalDrillKind | 'auto';
  /** Pin a specific interval. null = randomized within difficulty pool. */
  selectedInterval: IntervalName | null;
  difficulty: DifficultyLevel;
  constraint: PositionConstraint;
  direction: IntervalDirection;
  /** Hide target highlights until reveal — memory mode. */
  hidden: boolean;
  /** Speed mode flips on per-question response timing display + auto-advance. */
  speedMode: boolean;
}

export interface IntervalState extends SettingsState {
  drill: IntervalDrill;
  progress: IntervalProgress;
  feedback: IntervalFeedbackEvent | null;

  /* settings */
  setDrillKind: (k: IntervalDrillKind | 'auto') => void;
  setInterval: (i: IntervalName | null) => void;
  setDifficulty: (d: DifficultyLevel) => void;
  setConstraint: (c: PositionConstraint) => void;
  setDirection: (d: IntervalDirection) => void;
  setHidden: (h: boolean) => void;
  setSpeedMode: (s: boolean) => void;
  setRoot: (pc: PitchClass) => void;

  /* drill control */
  nextDrill: () => void;
  restartDrill: () => void;
  revealAnswers: () => void;
  setDrill: (d: IntervalDrill) => void;

  /* validation */
  registerPlayedReading: (r: PitchReading) => IntervalOutcome;
  registerUserPlay: (midi: number) => IntervalOutcome;
  /** Used by the IdentifyInterval UI buttons. */
  answerIdentification: (semitones: number) => IntervalOutcome;
}

const DEFAULT_SETTINGS: SettingsState = {
  drillKind: 'find_interval',
  selectedInterval: 'perfect5',
  difficulty: 'intermediate',
  constraint: 'any',
  direction: 'either',
  hidden: false,
  speedMode: false,
};

function initialDrill(settings: SettingsState): IntervalDrill {
  const app = useAppStore.getState();
  const tuning = getActiveTuning(app);
  const baseOpts = {
    instrument: app.instrument,
    tuning,
    difficulty: settings.difficulty,
    constraint: settings.constraint,
    direction: settings.direction,
    hidden: settings.hidden,
    interval: settings.selectedInterval ?? undefined,
  };
  const kind: IntervalDrillKind =
    settings.drillKind === 'auto' ? 'find_interval' : settings.drillKind;
  switch (kind) {
    case 'find_interval':
      return generateFindInterval(baseOpts);
    case 'identify_interval':
      return generateIdentifyInterval(baseOpts);
    case 'interval_sequence':
      return generateIntervalSequence(baseOpts);
    case 'compare_intervals':
      return generateCompareIntervals(baseOpts);
  }
}

/** Resolve expected target MIDIs for the active drill on the active instrument. */
export function expectedIntervalMidis(
  drill: IntervalDrill,
): number[] {
  const app = useAppStore.getState();
  if (drill.kind === 'find_interval') {
    return resolveIntervalTargets({
      rootMidi: drill.rootMidi,
      rootPc: drill.rootPc,
      interval: drill.interval,
      direction: drill.direction,
      constraint: drill.constraint,
      instrument: app.instrument,
      tuning: getActiveTuning(app),
    });
  }
  if (drill.kind === 'interval_sequence') {
    // The valid next-step MIDI is the anchor + step semitones.
    return [];
  }
  return [];
}

/**
 * Pitch classes the active drill cares about — used by the audio
 * stabilization pipeline as a soft bias.
 */
export function expectedIntervalPitchClasses(
  drill: IntervalDrill,
): PitchClass[] | null {
  if (drill.kind === 'find_interval') {
    const def = intervalByName(drill.interval);
    return [
      drill.rootPc,
      (((drill.rootPc + def.semitones) % 12 + 12) % 12) as PitchClass,
    ];
  }
  if (drill.kind === 'interval_sequence') {
    // Bias toward all distinct pitch classes appearing in the chain.
    let pc = drill.rootPc as number;
    const set = new Set<PitchClass>([drill.rootPc]);
    for (const step of drill.steps) {
      const def = intervalByName(step);
      pc =
        drill.direction === 'down'
          ? ((pc - def.semitones) % 12 + 12) % 12
          : (pc + def.semitones) % 12;
      set.add(pc as PitchClass);
    }
    return [...set];
  }
  if (drill.kind === 'identify_interval') {
    return [drill.rootPc, pitchClassOf(drill.targetMidi)];
  }
  return null;
}

const seed = initialDrill(DEFAULT_SETTINGS);

export const useIntervalStore = create<IntervalState>((set, get) => ({
  ...DEFAULT_SETTINGS,
  drill: seed,
  progress: initialIntervalProgress(),
  feedback: null,

  setDrillKind: (k) => {
    set({ drillKind: k });
    rebuildDrillKeepingRoot(get, set);
  },
  setInterval: (i) => {
    set({ selectedInterval: i });
    rebuildDrillKeepingRoot(get, set);
  },
  setDifficulty: (d) => {
    set({ difficulty: d });
    rebuildDrillKeepingRoot(get, set);
  },
  setConstraint: (c) => {
    set({ constraint: c });
    rebuildDrillKeepingRoot(get, set);
  },
  setDirection: (d) => {
    set({ direction: d });
    rebuildDrillKeepingRoot(get, set);
  },
  setHidden: (h) => set({ hidden: h }),
  setSpeedMode: (s) => set({ speedMode: s }),

  setRoot: (pc) => {
    const drill = buildDrillFromSettings(get(), pc);
    set({ drill, progress: initialIntervalProgress(), feedback: null });
  },

  setDrill: (d) => set({ drill: d, progress: initialIntervalProgress(), feedback: null }),

  nextDrill: () => {
    const s = get();
    const app = useAppStore.getState();
    const tuning = getActiveTuning(app);
    const baseOpts = {
      instrument: app.instrument,
      tuning,
      difficulty: s.difficulty,
      constraint: s.constraint,
      direction: s.direction,
      hidden: s.hidden,
      interval: s.selectedInterval ?? undefined,
      excludeRootPc: s.drill.rootPc,
    };
    let drill: IntervalDrill;
    if (s.drillKind === 'auto') {
      drill = randomIntervalDrill(baseOpts);
    } else {
      switch (s.drillKind) {
        case 'find_interval':
          drill = generateFindInterval(baseOpts);
          break;
        case 'identify_interval':
          drill = generateIdentifyInterval(baseOpts);
          break;
        case 'interval_sequence':
          drill = generateIntervalSequence(baseOpts);
          break;
        case 'compare_intervals':
          drill = generateCompareIntervals(baseOpts);
          break;
      }
    }
    set({
      drill,
      progress: initialIntervalProgress(),
      feedback: null,
    });
  },

  restartDrill: () => {
    set({ progress: initialIntervalProgress(), feedback: null });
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

  answerIdentification: (semitones) => {
    const state = get();
    if (state.drill.kind !== 'identify_interval') {
      return { kind: 'redundant' };
    }
    const { outcome, next } = validateIntervalIdentification({
      drill: state.drill,
      progress: state.progress,
      pickedSemitones: semitones,
    });
    const tick = (state.feedback?.tick ?? 0) + 1;
    set({
      progress: next,
      feedback: {
        tick,
        kind: outcome.kind,
        midi: state.drill.targetMidi,
        noteName: '',
      },
    });
    return outcome;
  },
}));

function buildDrillFromSettings(s: IntervalState, rootPc: PitchClass): IntervalDrill {
  const app = useAppStore.getState();
  const tuning = getActiveTuning(app);
  const baseOpts = {
    instrument: app.instrument,
    tuning,
    difficulty: s.difficulty,
    constraint: s.constraint,
    direction: s.direction,
    hidden: s.hidden,
    interval: s.selectedInterval ?? undefined,
    rootPc,
  };
  const kind: IntervalDrillKind =
    s.drillKind === 'auto' ? 'find_interval' : s.drillKind;
  switch (kind) {
    case 'find_interval':
      return generateFindInterval(baseOpts);
    case 'identify_interval':
      return generateIdentifyInterval(baseOpts);
    case 'interval_sequence':
      return generateIntervalSequence(baseOpts);
    case 'compare_intervals':
      return generateCompareIntervals(baseOpts);
  }
}

function rebuildDrillKeepingRoot(
  get: () => IntervalState,
  set: (partial: Partial<IntervalState>) => void,
) {
  const s = get();
  const drill = buildDrillFromSettings(s, s.drill.rootPc);
  set({ drill, progress: initialIntervalProgress(), feedback: null });
}

function validateAndPersist(
  state: IntervalState,
  set: (partial: Partial<IntervalState>) => void,
  midi: number,
  noteName: string,
): IntervalOutcome {
  const drill = state.drill;
  const expected = expectedIntervalMidis(drill);
  const played = { midi, pitchClass: pitchClassOf(midi) };
  const { outcome, next } = validateIntervalPlayed({
    drill,
    progress: state.progress,
    played,
    expectedMidis: expected,
  });
  const tick = (state.feedback?.tick ?? 0) + 1;
  set({
    progress: next,
    feedback: {
      tick,
      kind: outcome.kind,
      midi,
      noteName,
    },
  });
  return outcome;
}

/* Selectors --------------------------------------------------------------- */

export function selectIntervalStats(s: IntervalState) {
  return computeStats(s.progress);
}

export function selectActiveInterval(s: IntervalState): IntervalName | null {
  if (s.drill.kind === 'find_interval' || s.drill.kind === 'interval_sequence') {
    return s.drill.kind === 'find_interval'
      ? s.drill.interval
      : s.drill.steps[Math.min(s.progress.currentStep, s.drill.steps.length - 1)];
  }
  if (s.drill.kind === 'compare_intervals') return s.drill.a;
  if (s.drill.kind === 'identify_interval') {
    // What the user is being asked to identify.
    const semis = s.drill.targetMidi - s.drill.rootMidi;
    const def = INTERVAL_LIST.find((iv) => iv.semitones === ((semis % 12 + 12) % 12));
    return def?.id ?? null;
  }
  return null;
}
