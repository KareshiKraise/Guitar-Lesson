import { create } from 'zustand';
import type { PitchClass } from '../music-theory/types';
import type { DisplayMode } from '../instruments/types';
import type {
  ChordSelection,
  CompareSelection,
  ExploreState,
  ExploreView,
  ScaleSelection,
} from './types';

interface Actions {
  setView: (v: ExploreView) => void;
  setRoot: (pc: PitchClass) => void;
  setScaleId: (id: string) => void;
  setChordId: (id: string) => void;
  setDisplayMode: (m: DisplayMode) => void;

  setCompareA: (s: ScaleSelection) => void;
  setCompareB: (s: ScaleSelection) => void;
  /** Swap A and B in compare. */
  swapCompare: () => void;

  /** Activate a chord chosen from the harmonic field of the current scale. */
  selectHarmonicChord: (rootPc: PitchClass, chordId: string) => void;
  /** Toggle scale-context overlay in chord view. */
  setChordScaleContext: (s: ScaleSelection | undefined) => void;
  /** Set or clear the inline chord-comparison target. */
  setCompareChordId: (id: string | undefined) => void;
}

const DEFAULT_SCALE: ScaleSelection = { rootPc: 0, scaleId: 'ionian' };
const DEFAULT_CHORD: ChordSelection = { rootPc: 0, chordId: 'maj7' };
const DEFAULT_COMPARE: CompareSelection = {
  a: { rootPc: 0, scaleId: 'ionian' },
  b: { rootPc: 0, scaleId: 'lydian' },
};

export const useExploreStore = create<ExploreState & Actions>((set, get) => ({
  view: 'scale',
  scale: DEFAULT_SCALE,
  chord: DEFAULT_CHORD,
  compare: DEFAULT_COMPARE,
  displayMode: 'interval',

  setView: (v) => set({ view: v }),
  setDisplayMode: (m) => set({ displayMode: m }),

  setRoot: (pc) => {
    const { view } = get();
    if (view === 'scale') {
      set({ scale: { ...get().scale, rootPc: pc } });
    } else if (view === 'chord') {
      set({ chord: { ...get().chord, rootPc: pc } });
    } else {
      // compare: change BOTH roots so the user is comparing parallel tonics.
      set({
        compare: {
          a: { ...get().compare.a, rootPc: pc },
          b: { ...get().compare.b, rootPc: pc },
        },
      });
    }
  },

  setScaleId: (id) => {
    const { view } = get();
    if (view === 'scale') {
      set({ scale: { ...get().scale, scaleId: id } });
    } else if (view === 'compare') {
      // Default behavior: change A. (B has its own picker.)
      set({ compare: { ...get().compare, a: { ...get().compare.a, scaleId: id } } });
    } else if (view === 'chord' && get().chord.scaleContext) {
      set({
        chord: {
          ...get().chord,
          scaleContext: { ...get().chord.scaleContext!, scaleId: id },
        },
      });
    }
  },

  setChordId: (id) => set({ chord: { ...get().chord, chordId: id } }),

  setCompareA: (s) => set({ compare: { ...get().compare, a: s } }),
  setCompareB: (s) => set({ compare: { ...get().compare, b: s } }),
  swapCompare: () =>
    set({ compare: { a: get().compare.b, b: get().compare.a } }),

  selectHarmonicChord: (rootPc, chordId) => {
    const scale = get().scale;
    set({
      view: 'chord',
      chord: {
        rootPc,
        chordId,
        scaleContext: { ...scale },
      },
    });
  },

  setChordScaleContext: (s) =>
    set({ chord: { ...get().chord, scaleContext: s } }),

  setCompareChordId: (id) =>
    set({ chord: { ...get().chord, compareChordId: id } }),
}));
