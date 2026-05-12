export type PitchClass = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11;

/** A specific pitch with octave (e.g. C4 = midi 60, A4 = midi 69). */
export interface Note {
  midi: number;
  name: string; // sharp spelling, e.g. "C#"
  flatName: string; // flat spelling, e.g. "Db"
  octave: number;
  freq: number;
}
