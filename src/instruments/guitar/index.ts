import type { InstrumentDef } from '../types';
import { GuitarRenderer } from './GuitarRenderer';
import {
  DEFAULT_FRET_COUNT,
  STANDARD_TUNING,
  guitarMidiRange,
  midisForPitchClassGuitar,
} from './geometry';

const range = guitarMidiRange(STANDARD_TUNING, DEFAULT_FRET_COUNT);

export const guitarDef: InstrumentDef = {
  id: 'guitar',
  name: 'Guitar',
  Renderer: GuitarRenderer,
  range,
  midisForPitchClass: (pc) => midisForPitchClassGuitar(pc, STANDARD_TUNING, DEFAULT_FRET_COUNT),
};

export * from './geometry';
export * from './tunings';
export { GuitarRenderer } from './GuitarRenderer';
