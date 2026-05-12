/**
 * Build VoicingNote arrays for interval drills. The renderers consume these
 * the same way they consume scale/chord voicings — keeping the interval
 * trainer instrument-agnostic.
 */

import type { VoicingNote } from '../instruments/types';
import { intervalByName } from '../music-theory/intervals';
import { nameOf } from '../music-theory/notes';
import type { PitchClass } from '../music-theory/types';
import type { IntervalDrill } from './types';

export interface IntervalVoicingOptions {
  /**
   * MIDIs the user has yet to find. Drawn as 'target' (or hidden if `hideTargets`).
   */
  pendingTargetMidis: number[];
  /** MIDIs the user has correctly played. Drawn as 'completed'. */
  completedMidis: number[];
  /** Hidden-answer mode — omits target highlights until reveal. */
  hideTargets: boolean;
  /** Show the interval label on each target ("3", "P5", etc). */
  showIntervalLabel?: boolean;
}

/**
 * Voicing for a `find_interval` / `interval_sequence` style drill — root on
 * its anchored MIDI, targets on resolved MIDIs.
 */
export function buildIntervalVoicing(
  drill: IntervalDrill,
  opts: IntervalVoicingOptions,
): VoicingNote[] {
  if (drill.kind === 'compare_intervals') {
    return buildCompareVoicing(drill);
  }

  const out: VoicingNote[] = [];

  // Root anchor — only this specific MIDI lights up as 'root'.
  out.push({
    pitchClass: pitchClassFromMidi(drill.rootMidi),
    midi: drill.rootMidi,
    tone: 'root',
    label: 'R',
  });

  if (drill.kind === 'find_interval') {
    const def = intervalByName(drill.interval);
    const showLabel = opts.showIntervalLabel ?? true;
    const labelText = showLabel ? def.label : nameOf(pitchClassFromMidi(drill.rootMidi + def.semitones));
    if (!opts.hideTargets) {
      for (const midi of opts.pendingTargetMidis) {
        out.push({
          pitchClass: pitchClassFromMidi(midi),
          midi,
          tone: 'target',
          label: labelText,
        });
      }
    }
    for (const midi of opts.completedMidis) {
      out.push({
        pitchClass: pitchClassFromMidi(midi),
        midi,
        tone: 'completed',
        label: labelText,
      });
    }
  }

  if (drill.kind === 'interval_sequence') {
    // Show next-step target only — earlier steps bake into completed list.
    if (!opts.hideTargets && opts.pendingTargetMidis.length > 0) {
      const next = opts.pendingTargetMidis[0];
      out.push({
        pitchClass: pitchClassFromMidi(next),
        midi: next,
        tone: 'target',
        label: '?',
      });
    }
    for (let i = 0; i < opts.completedMidis.length; i++) {
      const m = opts.completedMidis[i];
      out.push({
        pitchClass: pitchClassFromMidi(m),
        midi: m,
        tone: 'completed',
        label: String(i + 1),
      });
    }
  }

  if (drill.kind === 'identify_interval') {
    // Highlight the question — root + the specific target the user must name.
    out.push({
      pitchClass: pitchClassFromMidi(drill.targetMidi),
      midi: drill.targetMidi,
      tone: 'target',
      label: '?',
    });
  }

  return out;
}

/**
 * Voicing for the comparison drill — both intervals overlaid on one neck,
 * with the *differing* note marked distinctly.
 *
 * 'target' (cyan) → interval A, 'completed' (green) → interval B.
 * If both intervals share the same target pc (which can't happen — different
 * intervals always differ), the second wins. Quality is highlighted by
 * always showing the semitone delta in the side panel.
 */
function buildCompareVoicing(
  drill: Extract<IntervalDrill, { kind: 'compare_intervals' }>,
): VoicingNote[] {
  const a = intervalByName(drill.a);
  const b = intervalByName(drill.b);
  const rootPc = drill.rootPc;
  const aPc = (((rootPc + a.semitones) % 12 + 12) % 12) as PitchClass;
  const bPc = (((rootPc + b.semitones) % 12 + 12) % 12) as PitchClass;

  return [
    {
      pitchClass: rootPc,
      midi: drill.rootMidi,
      tone: 'root',
      label: 'R',
    },
    {
      pitchClass: aPc,
      tone: 'target',
      label: a.short,
    },
    {
      pitchClass: bPc,
      tone: 'altered-add',
      label: b.short,
    },
  ];
}

function pitchClassFromMidi(midi: number): PitchClass {
  return (((midi % 12) + 12) % 12) as PitchClass;
}
