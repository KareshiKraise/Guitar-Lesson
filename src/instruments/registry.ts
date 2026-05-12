import type { InstrumentDef, InstrumentId } from './types';
import { guitarDef } from './guitar';
import { keyboardDef } from './keyboard';

export const INSTRUMENTS: Record<InstrumentId, InstrumentDef> = {
  guitar: guitarDef,
  keyboard: keyboardDef,
};

export const INSTRUMENT_LIST: InstrumentDef[] = [guitarDef, keyboardDef];

export function getInstrument(id: InstrumentId): InstrumentDef {
  return INSTRUMENTS[id];
}
