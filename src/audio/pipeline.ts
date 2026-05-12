/**
 * Stabilization pipeline. Turns a noisy raw pitch stream into a stable,
 * musician-friendly note interpretation. Each stage has an explicit toggle
 * and a tunable parameter so the user can tune behavior to their environment
 * and instrument.
 *
 * Stages, in order:
 *   1. Noise gate            (RMS threshold)
 *   2. Confidence filter     (clarity threshold; with optional context bias)
 *   3. Attack stabilization  (drop early-attack frames after a silence→active transition)
 *   4. Smoothing window      (rolling K-frame majority vote)
 *   5. Retrigger protection  (per-MIDI cooldown)
 *   6. Note locking          (hold the displayed note for N ms after acceptance)
 *
 * Stages 1, 2, 4, 5, 6 are independently toggleable; the band-pass filter
 * lives in the audio graph (`microphone.ts`) so it is applied before pitch
 * detection runs at all.
 */
import type { PitchReading } from '../pitch-detection/detector';
import type { PitchClass } from '../music-theory/types';

export interface PipelineSettings {
  noiseGate: { enabled: boolean; threshold: number };
  bandPass: { enabled: boolean; low: number; high: number };
  attackStabilization: { enabled: boolean; delayMs: number };
  smoothing: { enabled: boolean; requiredAgreement: number };
  confidenceFilter: { enabled: boolean; threshold: number };
  retriggerProtection: { enabled: boolean; cooldownMs: number };
  contextBias: { enabled: boolean; strength: number };
  noteLock: { enabled: boolean; durationMs: number };
}

export const DEFAULT_SETTINGS: PipelineSettings = {
  noiseGate:           { enabled: true,  threshold: 0.012 },
  bandPass:            { enabled: true,  low: 75,   high: 1400 },
  attackStabilization: { enabled: true,  delayMs: 80 },
  smoothing:           { enabled: true,  requiredAgreement: 3 },
  confidenceFilter:    { enabled: true,  threshold: 0.92 },
  retriggerProtection: { enabled: true,  cooldownMs: 220 },
  contextBias:         { enabled: true,  strength: 0.4 },
  noteLock:            { enabled: true,  durationMs: 220 },
};

export const SETTINGS_BOUNDS = {
  noiseGate:           { threshold: { min: 0.003, max: 0.06,  step: 0.001 } },
  bandPass:            { low:       { min: 40,    max: 200,   step: 5 },
                         high:      { min: 600,   max: 2400,  step: 25 } },
  attackStabilization: { delayMs:   { min: 0,     max: 200,   step: 10 } },
  smoothing:           { requiredAgreement: { min: 1, max: 8, step: 1 } },
  confidenceFilter:    { threshold: { min: 0.7,   max: 0.99,  step: 0.01 } },
  retriggerProtection: { cooldownMs:{ min: 80,    max: 600,   step: 20 } },
  contextBias:         { strength:  { min: 0,     max: 1,     step: 0.05 } },
  noteLock:            { durationMs:{ min: 80,    max: 600,   step: 20 } },
} as const;

export type RejectionReason =
  | 'silence'
  | 'low_confidence'
  | 'attack_settling'
  | 'inconsistent'
  | 'cooldown';

export type PipelineStatus =
  | { kind: 'idle' }
  | { kind: 'gated';     level: number }
  | { kind: 'unstable';  level: number; reason: RejectionReason; reading: PitchReading | null }
  | { kind: 'settling';  level: number; remainingMs: number; candidate: PitchReading }
  | { kind: 'stable';    level: number; reading: PitchReading }
  | { kind: 'locked';    level: number; reading: PitchReading; remainingMs: number };

export interface PipelineInput {
  level: number;
  rawReading: PitchReading | null;
  nowMs: number;
  /** Pitch classes the active mode/exercise expects — used for context bias. */
  expectedPitchClasses: PitchClass[] | null;
}

export interface PipelineOutput {
  status: PipelineStatus;
  /** Best reading to display in UI (locked > stable > raw if applicable). */
  display: PitchReading | null;
  /** New stable note this frame, or null. Hand to validator on acceptance. */
  accepted: PitchReading | null;
}

interface WindowEntry {
  midi: number;
  ts: number;
}

const WINDOW_MAX_AGE_MS = 250;

export class StabilizationPipeline {
  private settings: PipelineSettings;

  // Activity tracking — when the user transitioned silence→active.
  private activeSinceMs = 0;
  private silenceFrames = 0;

  // Smoothing window: timestamped MIDI history.
  private window: WindowEntry[] = [];

  // Lock state.
  private lockedReading: PitchReading | null = null;
  private lockedUntilMs = 0;

  // Per-MIDI cooldown timestamps.
  private lastFiredAt = new Map<number, number>();

  constructor(settings: PipelineSettings = DEFAULT_SETTINGS) {
    this.settings = settings;
  }

  setSettings(s: PipelineSettings) {
    this.settings = s;
  }

  reset() {
    this.activeSinceMs = 0;
    this.silenceFrames = 0;
    this.window.length = 0;
    this.lockedReading = null;
    this.lockedUntilMs = 0;
    this.lastFiredAt.clear();
  }

  process(input: PipelineInput): PipelineOutput {
    const s = this.settings;
    const { level, rawReading, nowMs, expectedPitchClasses } = input;

    // ── Stage 1: noise gate ───────────────────────────────────────────────
    const gated = s.noiseGate.enabled && level < s.noiseGate.threshold;
    if (gated) {
      this.silenceFrames++;
      if (this.silenceFrames > 4) {
        this.activeSinceMs = 0;
        this.window.length = 0;
      }
      const display = this.activeLockedReading(nowMs);
      const status: PipelineStatus = display
        ? { kind: 'locked', level, reading: display, remainingMs: this.lockedUntilMs - nowMs }
        : { kind: 'gated', level };
      return { status, display, accepted: null };
    }

    this.silenceFrames = 0;
    if (this.activeSinceMs === 0) this.activeSinceMs = nowMs;

    // No pitch detected this frame, but level was above gate — could be
    // noise or attack chuff. Keep the locked reading visible if still active.
    if (!rawReading) {
      const display = this.activeLockedReading(nowMs);
      return {
        status: {
          kind: 'unstable',
          level,
          reason: 'low_confidence',
          reading: null,
        },
        display,
        accepted: null,
      };
    }

    // ── Stage 2: confidence filter (with context bias) ───────────────────
    let effectiveConfidence = rawReading.confidence;
    if (
      s.contextBias.enabled &&
      expectedPitchClasses &&
      expectedPitchClasses.length > 0 &&
      !expectedPitchClasses.includes(rawReading.pitchClass)
    ) {
      effectiveConfidence *= 1 - s.contextBias.strength;
    }
    if (s.confidenceFilter.enabled && effectiveConfidence < s.confidenceFilter.threshold) {
      const display = this.activeLockedReading(nowMs) ?? rawReading;
      return {
        status: {
          kind: 'unstable',
          level,
          reason: 'low_confidence',
          reading: rawReading,
        },
        display,
        accepted: null,
      };
    }

    // ── Stage 3: attack stabilization ─────────────────────────────────────
    const elapsedSinceActive = nowMs - this.activeSinceMs;
    const inAttackWindow =
      s.attackStabilization.enabled &&
      elapsedSinceActive < s.attackStabilization.delayMs;

    // Always feed the smoothing window so we have history when the attack ends.
    this.window.push({ midi: rawReading.midi, ts: nowMs });
    this.trimWindow(nowMs);

    if (inAttackWindow) {
      const display = this.activeLockedReading(nowMs) ?? rawReading;
      return {
        status: {
          kind: 'settling',
          level,
          remainingMs: s.attackStabilization.delayMs - elapsedSinceActive,
          candidate: rawReading,
        },
        display,
        accepted: null,
      };
    }

    // ── Stage 4: smoothing window (majority vote) ────────────────────────
    let isStable = true;
    if (s.smoothing.enabled) {
      const counts = new Map<number, number>();
      for (const w of this.window) counts.set(w.midi, (counts.get(w.midi) ?? 0) + 1);
      let bestMidi = -1;
      let bestCount = 0;
      counts.forEach((c, m) => {
        if (c > bestCount) {
          bestCount = c;
          bestMidi = m;
        }
      });
      const required = Math.min(s.smoothing.requiredAgreement, this.window.length);
      isStable = bestMidi === rawReading.midi && bestCount >= required;
    }

    if (!isStable) {
      const display = this.activeLockedReading(nowMs) ?? rawReading;
      return {
        status: { kind: 'unstable', level, reason: 'inconsistent', reading: rawReading },
        display,
        accepted: null,
      };
    }

    // ── Stage 5: retrigger protection ────────────────────────────────────
    let accepted: PitchReading | null = rawReading;
    if (s.retriggerProtection.enabled) {
      const last = this.lastFiredAt.get(rawReading.midi) ?? 0;
      if (nowMs - last < s.retriggerProtection.cooldownMs) {
        accepted = null; // suppress the event but the note IS still stable
      }
    }
    if (accepted) {
      this.lastFiredAt.set(accepted.midi, nowMs);

      // ── Stage 6: note lock ────────────────────────────────────────────
      if (s.noteLock.enabled) {
        this.lockedReading = accepted;
        this.lockedUntilMs = nowMs + s.noteLock.durationMs;
      }
    }

    const lockedDisplay = this.activeLockedReading(nowMs);
    const display = lockedDisplay ?? rawReading;
    const status: PipelineStatus =
      lockedDisplay && lockedDisplay.midi === rawReading.midi
        ? { kind: 'locked', level, reading: lockedDisplay, remainingMs: this.lockedUntilMs - nowMs }
        : { kind: 'stable', level, reading: rawReading };

    return { status, display, accepted };
  }

  private trimWindow(nowMs: number) {
    const cutoff = nowMs - WINDOW_MAX_AGE_MS;
    while (this.window.length > 0 && this.window[0].ts < cutoff) this.window.shift();
    if (this.window.length > 24) this.window.shift();
  }

  private activeLockedReading(nowMs: number): PitchReading | null {
    if (this.lockedReading && nowMs <= this.lockedUntilMs) return this.lockedReading;
    return null;
  }
}
