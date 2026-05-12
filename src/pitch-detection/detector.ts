import { PitchDetector } from 'pitchy';
import { freqToMidi, noteFromMidi, pitchClassOf } from '../music-theory/notes';
import type { Note, PitchClass } from '../music-theory/types';

/**
 * One frame of pitch analysis. The estimator stays a pure pitchy wrapper —
 * gating, smoothing and stabilization live in `audio/pipeline.ts`. Returning
 * raw readings here lets the pipeline see the full picture (including noisy
 * frames that *would* be rejected) so it can make better decisions.
 */
export interface PitchReading {
  freq: number;
  /** Pitchy's clarity in [0, 1] — used as a confidence proxy. */
  confidence: number;
  midi: number;
  midiRaw: number;
  cents: number;
  pitchClass: PitchClass;
  note: Note;
}

export interface DetectorOptions {
  /** Minimum frequency we'll treat as a valid reading (Hz). */
  minFreq?: number;
  /** Maximum frequency we'll treat as a valid reading (Hz). */
  maxFreq?: number;
  /** Hard lower-bound on clarity — readings below this are treated as no detection at all. */
  hardClarityFloor?: number;
}

const DEFAULTS: Required<DetectorOptions> = {
  minFreq: 60,
  maxFreq: 2000,
  hardClarityFloor: 0.5,
};

export class PitchEstimator {
  private detector: PitchDetector<Float32Array>;
  private opts: Required<DetectorOptions>;

  constructor(bufferSize: number, opts: DetectorOptions = {}) {
    this.detector = PitchDetector.forFloat32Array(bufferSize);
    this.opts = { ...DEFAULTS, ...opts };
  }

  /**
   * Run pitchy on the frame. Returns a reading or null. Higher-level gating
   * (noise/confidence/smoothing) is the pipeline's job.
   */
  detect(buffer: Float32Array, sampleRate: number): PitchReading | null {
    const [freq, confidence] = this.detector.findPitch(buffer, sampleRate);
    if (
      !Number.isFinite(freq) ||
      freq < this.opts.minFreq ||
      freq > this.opts.maxFreq ||
      confidence < this.opts.hardClarityFloor
    ) {
      return null;
    }
    const midiRaw = freqToMidi(freq);
    const midi = Math.round(midiRaw);
    const cents = (midiRaw - midi) * 100;
    return {
      freq,
      confidence,
      midi,
      midiRaw,
      cents,
      pitchClass: pitchClassOf(midi),
      note: noteFromMidi(midi),
    };
  }
}
