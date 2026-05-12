/**
 * Reference library for interval names and default labels covering compound
 * intervals (up to a 13th, 21 semitones). These are *defaults* — chord
 * definitions may override individual tone labels for spelling reasons (e.g.
 * a diminished 7 is `bb7`, not `6`).
 *
 * Used as a fallback by chord-rendering code and by the side panel when no
 * chord-specific role is available.
 */

export const INTERVAL_NAMES: Record<number, string> = {
  0:  'Unison',
  1:  'Minor 2nd',
  2:  'Major 2nd',
  3:  'Minor 3rd',
  4:  'Major 3rd',
  5:  'Perfect 4th',
  6:  'Tritone',
  7:  'Perfect 5th',
  8:  'Minor 6th',
  9:  'Major 6th',
  10: 'Minor 7th',
  11: 'Major 7th',
  12: 'Octave',
  13: 'Minor 9th',
  14: 'Major 9th',
  15: 'Augmented 9th',
  16: 'Major 10th',
  17: 'Perfect 11th',
  18: 'Augmented 11th',
  19: 'Perfect 12th',
  20: 'Minor 13th',
  21: 'Major 13th',
};

export const INTERVAL_LABELS: Record<number, string> = {
  0: '1',
  1: 'b2',
  2: '2',
  3: 'b3',
  4: '3',
  5: '4',
  6: '#4',
  7: '5',
  8: 'b6',
  9: '6',
  10: 'b7',
  11: '7',
  12: '1',
  13: 'b9',
  14: '9',
  15: '#9',
  16: '10',
  17: '11',
  18: '#11',
  19: '12',
  20: 'b13',
  21: '13',
};

/**
 * Generic, context-free role descriptions for intervals. Most chords will
 * provide their own per-tone role text (because the same interval plays a
 * different role in different chords), but this is the fallback.
 */
export const INTERVAL_DEFAULT_ROLES: Record<number, string> = {
  0:  'Defines the tonal center.',
  1:  'Adds dark dissonance and tension.',
  2:  'Adds open, suspended color.',
  3:  'Establishes minor quality and somber color.',
  4:  'Establishes major quality and bright color.',
  5:  'Suspends the 3rd; pulls toward resolution.',
  6:  'Highly unstable; demands resolution.',
  7:  'Stabilizes the chord with consonant support.',
  8:  'Creates altered, whole-tone tension.',
  9:  'Adds open, warm color without strong dissonance.',
  10: 'Creates restless, dominant tension.',
  11: 'Adds lush, sophisticated color and a leading-tone pull.',
  12: 'Reinforces the root one octave higher.',
  13: 'Adds biting, altered tension above the chord.',
  14: 'Adds airy, sophisticated color above the chord.',
  15: 'Adds bluesy, altered color.',
  16: 'Reinforces the chord 3rd one octave higher.',
  17: 'Adds open suspension above the chord.',
  18: 'Adds bright, lydian-tinged color.',
  19: 'Reinforces the 5th one octave higher.',
  20: 'Adds dark, altered upper tension.',
  21: 'Adds rich, expansive harmonic depth.',
};

export function defaultIntervalLabel(semitones: number): string {
  return INTERVAL_LABELS[semitones] ?? `${semitones}st`;
}

export function defaultIntervalName(semitones: number): string {
  return INTERVAL_NAMES[semitones] ?? `${semitones} semitones`;
}
