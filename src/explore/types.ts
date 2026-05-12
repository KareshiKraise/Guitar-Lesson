import type { PitchClass } from '../music-theory/types';
import type { DisplayMode } from '../instruments/types';

export type ExploreView = 'scale' | 'chord' | 'compare';

export interface ScaleSelection {
  rootPc: PitchClass;
  scaleId: string;
}

export interface ChordSelection {
  rootPc: PitchClass;
  chordId: string;
  /** Optional scale context — when set, scale notes are shown dim behind chord tones. */
  scaleContext?: ScaleSelection;
  /** Optional inline compare-to chord. UI surfaces a diff explanation when set. */
  compareChordId?: string;
}

export interface CompareSelection {
  a: ScaleSelection;
  b: ScaleSelection;
}

export interface ExploreState {
  view: ExploreView;
  scale: ScaleSelection;
  chord: ChordSelection;
  compare: CompareSelection;
  displayMode: DisplayMode;
}
