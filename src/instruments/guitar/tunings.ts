import type { Tuning } from './geometry';

/**
 * Catalog of supported guitar tunings. MIDI numbers are absolute, so changing
 * tuning only requires updating the `strings` array — the renderer and
 * exercise expected-MIDI counts derive automatically.
 */
export const TUNINGS: Record<string, Tuning> = {
  standard: {
    name: 'Standard',
    strings: [40, 45, 50, 55, 59, 64], // E2 A2 D3 G3 B3 E4
    labels: ['E', 'A', 'D', 'G', 'B', 'E'],
  },
  drop_d: {
    name: 'Drop D',
    strings: [38, 45, 50, 55, 59, 64], // D2 A2 D3 G3 B3 E4
    labels: ['D', 'A', 'D', 'G', 'B', 'E'],
  },
  dadgad: {
    name: 'DADGAD',
    strings: [38, 45, 50, 55, 57, 62], // D2 A2 D3 G3 A3 D4
    labels: ['D', 'A', 'D', 'G', 'A', 'D'],
  },
  open_g: {
    name: 'Open G',
    strings: [38, 43, 50, 55, 59, 62], // D2 G2 D3 G3 B3 D4
    labels: ['D', 'G', 'D', 'G', 'B', 'D'],
  },
  open_d: {
    name: 'Open D',
    strings: [38, 45, 50, 54, 57, 62], // D2 A2 D3 F#3 A3 D4
    labels: ['D', 'A', 'D', 'F#', 'A', 'D'],
  },
  half_step_down: {
    name: 'Eb Standard',
    strings: [39, 44, 49, 54, 58, 63], // Eb2 Ab2 Db3 Gb3 Bb3 Eb4
    labels: ['Eb', 'Ab', 'Db', 'Gb', 'Bb', 'Eb'],
  },
};

export const TUNING_LIST = Object.entries(TUNINGS).map(([id, t]) => ({ id, ...t }));

export const DEFAULT_TUNING_ID = 'standard';
