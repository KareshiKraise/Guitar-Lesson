import type { InstrumentDef } from '../types';
import { KeyboardRenderer } from './KeyboardRenderer';
import { KEYBOARD_RANGE, midisForPitchClassKeyboard } from './geometry';

export const keyboardDef: InstrumentDef = {
  id: 'keyboard',
  name: 'Keyboard',
  Renderer: KeyboardRenderer,
  range: KEYBOARD_RANGE,
  midisForPitchClass: midisForPitchClassKeyboard,
};

export { KeyboardRenderer } from './KeyboardRenderer';
export * from './geometry';
