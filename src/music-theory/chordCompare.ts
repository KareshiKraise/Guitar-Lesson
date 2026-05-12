/**
 * Compare two chord definitions and produce a structured diff with a short
 * pedagogical narrative. Used by the chord side panel to explain what
 * happens harmonically when one chord turns into another.
 */
import type { ChordDef, IntervalRole } from './chords';

export interface ChordChange {
  from: IntervalRole;
  to: IntervalRole;
  /** Short, musician-grounded explanation. */
  effect: string;
}

export interface ChordDiff {
  shared: IntervalRole[];
  removed: IntervalRole[];
  added: IntervalRole[];
  /** Removed/added pairs collapsed into recognized "X became Y" changes. */
  changes: ChordChange[];
  /** One-line summary explanation. */
  narrative: string;
}

function pc12(s: number): number {
  return ((s % 12) + 12) % 12;
}

function scaleDegreeNumber(label: string): number | null {
  const m = label.match(/(\d+)/);
  return m ? parseInt(m[1], 10) : null;
}

/**
 * Recognized "from → to" effects, keyed by `${fromLabel}>${toLabel}`. We use
 * the semantic labels (1, b3, 3, 5, b5, b7, 7…) rather than semitones because
 * the labels are what's musically meaningful.
 */
const CHANGE_EFFECTS: Record<string, string> = {
  '3>b3':   'Darkens the chord from major to minor.',
  'b3>3':   'Brightens the chord from minor to major.',
  '5>b5':   'Introduces a tritone, destabilizing the chord.',
  'b5>5':   'Resolves the tritone into a stable 5th.',
  '5>#5':   'Replaces the 5th with whole-tone, augmented tension.',
  '#5>5':   'Resolves the augmented 5th into a stable perfect 5th.',
  '7>b7':   'Replaces the lush major 7th with the restless dominant b7.',
  'b7>7':   'Replaces the dominant b7 with the lush major 7th.',
  'b7>bb7': 'Lowers the b7 again into the eerie diminished 7th.',
  'bb7>b7': 'Releases the diminished bite into a half-diminished color.',
  '6>b7':   'Replaces the soft 6 with the restless b7 — chord becomes a dominant.',
  'b7>6':   'Replaces the b7 with a softer 6 — chord becomes a 6th instead.',
  '3>4':    'Suspends the 3rd up to the 4th — chord becomes neither major nor minor.',
  '4>3':    'Resolves the suspended 4th down to the 3rd.',
  '3>2':    'Suspends the 3rd down to the 2nd — chord opens up.',
  '2>3':    'Resolves the suspended 2nd up to the 3rd.',
};

function describePureAddition(added: IntervalRole[]): string {
  if (added.length === 0) return '';
  const labels = added.map((t) => t.label).join(', ');
  return `Adds ${labels} — extends color above the existing chord.`;
}

function describePureRemoval(removed: IntervalRole[]): string {
  if (removed.length === 0) return '';
  const labels = removed.map((t) => t.label).join(', ');
  return `Removes ${labels} — strips the chord down.`;
}

/**
 * Match a removed tone with an added tone if they share a scale-degree
 * number (e.g. 3 with b3, 5 with #5). Used to collapse independent
 * remove/add pairs into single "X → Y" changes.
 */
function pairChanges(
  removed: IntervalRole[],
  added: IntervalRole[],
): { changes: ChordChange[]; remainingRemoved: IntervalRole[]; remainingAdded: IntervalRole[] } {
  const remaining = [...added];
  const remainingRemoved: IntervalRole[] = [];
  const changes: ChordChange[] = [];

  for (const r of removed) {
    const rNum = scaleDegreeNumber(r.label);
    const idx = rNum != null
      ? remaining.findIndex((a) => scaleDegreeNumber(a.label) === rNum)
      : -1;
    if (idx >= 0) {
      const a = remaining[idx];
      remaining.splice(idx, 1);
      const key = `${r.label}>${a.label}`;
      const effect = CHANGE_EFFECTS[key] ?? `${r.label} → ${a.label}: shifts the chord's color.`;
      changes.push({ from: r, to: a, effect });
    } else {
      remainingRemoved.push(r);
    }
  }
  return { changes, remainingRemoved, remainingAdded: remaining };
}

export function diffChords(a: ChordDef, b: ChordDef): ChordDiff {
  const aPcs = new Set(a.tones.map((t) => pc12(t.semitones)));
  const bPcs = new Set(b.tones.map((t) => pc12(t.semitones)));

  const shared: IntervalRole[] = [];
  const removed: IntervalRole[] = [];
  const added: IntervalRole[] = [];

  for (const t of a.tones) {
    if (bPcs.has(pc12(t.semitones))) shared.push(t);
    else removed.push(t);
  }
  for (const t of b.tones) {
    if (!aPcs.has(pc12(t.semitones))) added.push(t);
  }

  const { changes, remainingRemoved, remainingAdded } = pairChanges(removed, added);

  // Build narrative:
  const parts: string[] = [];
  for (const c of changes) parts.push(c.effect);
  if (remainingAdded.length > 0) parts.push(describePureAddition(remainingAdded));
  if (remainingRemoved.length > 0) parts.push(describePureRemoval(remainingRemoved));

  const narrative = parts.length === 0
    ? 'These chords share the same notes — they differ only in name or context.'
    : parts.join(' ');

  return {
    shared,
    removed,
    added,
    changes,
    narrative,
  };
}
