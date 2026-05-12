import { CHORDS, CHORD_LIST, type ChordDef, type IntervalRole } from '../../music-theory/chords';
import { diffChords } from '../../music-theory/chordCompare';
import { nameOf } from '../../music-theory/notes';
import {
  SCALES,
  characteristicPitchClasses,
  pitchesFor,
} from '../../music-theory/scales';
import { buildHarmonicField } from '../../music-theory/harmony';
import { useExploreStore } from '../../explore/store';
import type { PitchClass } from '../../music-theory/types';

export function SidePanel() {
  const view = useExploreStore((s) => s.view);
  if (view === 'scale') return <ScalePanel />;
  if (view === 'chord') return <ChordPanel />;
  return <ComparePanel />;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-bg-line bg-bg-panel p-3">
      <div className="mb-2 font-mono text-[10px] uppercase tracking-widest text-ink-mute">
        {title}
      </div>
      <div>{children}</div>
    </section>
  );
}

function Chip({
  label,
  tone = 'default',
  title,
  onClick,
}: {
  label: string;
  tone?: 'default' | 'root' | 'characteristic' | 'chord' | 'add' | 'remove';
  title?: string;
  onClick?: () => void;
}) {
  const cls = (() => {
    switch (tone) {
      case 'root':
        return 'border-warn/50 bg-warn/10 text-warn';
      case 'characteristic':
        return 'border-warn/40 bg-warn/5 text-warn';
      case 'chord':
        return 'border-accent/40 bg-accent/10 text-accent';
      case 'add':
        return 'border-ok/40 bg-ok/10 text-ok';
      case 'remove':
        return 'border-bad/40 bg-bad/10 text-bad';
      default:
        return 'border-bg-line bg-bg-raised text-ink-dim';
    }
  })();
  const Tag: any = onClick ? 'button' : 'span';
  return (
    <Tag
      onClick={onClick}
      title={title}
      className={[
        'inline-flex h-7 min-w-[2.25rem] items-center justify-center rounded-md border px-2 font-mono text-[11px] tabular-nums',
        cls,
        onClick ? 'transition hover:brightness-125' : '',
      ].join(' ')}
    >
      {label}
    </Tag>
  );
}

// ── Scale panel (unchanged) ───────────────────────────────────────────────

function ScalePanel() {
  const { rootPc, scaleId } = useExploreStore((s) => s.scale);
  const selectHarmonicChord = useExploreStore((s) => s.selectHarmonicChord);
  const scale = SCALES[scaleId];
  if (!scale) return null;

  const pitches = pitchesFor(scale, rootPc);
  const characteristic = new Set(characteristicPitchClasses(scale, rootPc));
  const harmonicField = buildHarmonicField(scale, rootPc, 'sevenths');

  return (
    <div className="flex flex-col gap-3">
      <Section title={`${nameOf(rootPc)} ${scale.name}`}>
        {scale.description && (
          <p className="mb-3 text-xs leading-relaxed text-ink-dim">
            {scale.description}
          </p>
        )}
        <div className="mb-2 text-[10px] uppercase tracking-widest text-ink-mute">
          Notes
        </div>
        <div className="flex flex-wrap gap-1">
          {pitches.map((pc, i) => (
            <Chip
              key={i}
              label={nameOf(pc)}
              tone={i === 0 ? 'root' : characteristic.has(pc) ? 'characteristic' : 'default'}
              title={scale.degreeLabels[i]}
            />
          ))}
        </div>
        <div className="mt-3 mb-2 text-[10px] uppercase tracking-widest text-ink-mute">
          Intervals
        </div>
        <div className="flex flex-wrap gap-1">
          {scale.degreeLabels.map((d, i) => (
            <Chip
              key={i}
              label={d}
              tone={i === 0 ? 'root' : characteristic.has(pitches[i]) ? 'characteristic' : 'default'}
            />
          ))}
        </div>
        <div className="mt-3 mb-2 text-[10px] uppercase tracking-widest text-ink-mute">
          Formula (semitones)
        </div>
        <div className="font-mono text-xs text-ink-dim">
          {scale.intervals.join(' · ')}
        </div>
      </Section>

      {harmonicField.length > 0 && (
        <Section title="Harmonic field">
          <div className="grid grid-cols-1 gap-1.5">
            {harmonicField.map((h) => (
              <button
                key={h.degree}
                onClick={() => h.chord && selectHarmonicChord(h.rootPc, h.chord.id)}
                className={[
                  'flex items-center justify-between rounded-md border px-2.5 py-1.5 text-left transition',
                  h.chord
                    ? 'border-bg-line bg-bg-raised hover:border-accent/40'
                    : 'border-bg-line bg-bg-raised opacity-50',
                ].join(' ')}
              >
                <span className="font-mono text-xs text-accent">{h.roman}</span>
                <span className="font-mono text-xs text-ink">{h.name}</span>
                <span className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">
                  {h.chord?.flavor ?? '—'}
                </span>
              </button>
            ))}
          </div>
          <div className="mt-2 text-[10px] text-ink-mute">
            Click a chord to view its tones on the neck.
          </div>
        </Section>
      )}
    </div>
  );
}

// ── Chord panel (rewritten — sections A/B/C + derivation + comparison) ───

function ChordPanel() {
  const chordSel = useExploreStore((s) => s.chord);
  const setScaleContext = useExploreStore((s) => s.setChordScaleContext);
  const setView = useExploreStore((s) => s.setView);
  const setCompareChordId = useExploreStore((s) => s.setCompareChordId);
  const chord = CHORDS[chordSel.chordId];
  if (!chord) return null;

  const pitches = chord.tones.map(
    (t) => (((chordSel.rootPc + t.semitones) % 12) + 12) % 12 as PitchClass,
  );

  const fullName = `${nameOf(chordSel.rootPc)}${chord.symbol === '' ? ' Major' : chord.symbol}`;
  const compareChord = chordSel.compareChordId ? CHORDS[chordSel.compareChordId] : null;

  return (
    <div className="flex flex-col gap-3">
      {/* ── Section A — Overview ── */}
      <Section title={fullName}>
        <p className="text-xs leading-relaxed text-ink">{chord.description}</p>
        {(chord.harmonicFunction || chord.flavor) && (
          <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-ink-dim">
            {chord.harmonicFunction && (
              <span>
                <span className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">
                  Function
                </span>{' '}
                {chord.harmonicFunction}
              </span>
            )}
            {chord.flavor && (
              <span className="italic text-ink-mute">"{chord.flavor}"</span>
            )}
          </div>
        )}

        <div className="mt-3 mb-2 text-[10px] uppercase tracking-widest text-ink-mute">
          Notes
        </div>
        <div className="flex flex-wrap gap-1">
          {pitches.map((pc, i) => (
            <Chip
              key={i}
              label={nameOf(pc)}
              tone={i === 0 ? 'root' : 'chord'}
              title={chord.tones[i].label}
            />
          ))}
        </div>

        <div className="mt-3 mb-2 text-[10px] uppercase tracking-widest text-ink-mute">
          Formula
        </div>
        <div className="flex flex-wrap gap-1">
          {chord.tones.map((t, i) => (
            <Chip key={i} label={t.label} tone={i === 0 ? 'root' : 'chord'} />
          ))}
        </div>

        <div className="mt-3 mb-2 text-[10px] uppercase tracking-widest text-ink-mute">
          Semitones
        </div>
        <div className="font-mono text-xs text-ink-dim">
          {chord.tones.map((t) => t.semitones).join(' · ')}
        </div>
      </Section>

      {/* ── Section B — Interval breakdown (per-tone roles) ── */}
      <Section title="Interval breakdown">
        <div className="flex flex-col gap-2">
          {chord.tones.map((t, i) => {
            const pc = pitches[i];
            return (
              <div
                key={i}
                className="flex items-start gap-2.5 rounded-md border border-bg-line bg-bg-raised px-2.5 py-2"
              >
                <Chip
                  label={t.label}
                  tone={i === 0 ? 'root' : 'chord'}
                  title={`${nameOf(pc)} — ${t.name}`}
                />
                <div className="min-w-0 flex-1">
                  <div className="text-xs text-ink">
                    <span className="font-mono">{nameOf(pc)}</span>
                    <span className="ml-2 text-ink-dim">{t.name}</span>
                  </div>
                  <div className="mt-0.5 text-[11px] leading-relaxed text-ink-dim">
                    {t.role}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Section>

      {/* ── Section C — Construction (stacked thirds + derivation) ── */}
      <Section title="Construction">
        <p className="text-[11px] leading-relaxed text-ink-dim">
          {chord.derivation}
        </p>
        <StackedThirds chord={chord} />
      </Section>

      {/* ── Comparison ── */}
      <Section title="Compare with…">
        <select
          value={chordSel.compareChordId ?? ''}
          onChange={(e) => setCompareChordId(e.target.value || undefined)}
          className="w-full rounded-md border border-bg-line bg-bg-raised px-2 py-1 text-xs text-ink hover:border-accent/40 focus:border-accent focus:outline-none"
        >
          <option value="">— pick a chord to compare —</option>
          {CHORD_LIST.filter((c) => c.id !== chord.id).map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}{c.symbol ? ` (${c.symbol})` : ''}
            </option>
          ))}
        </select>
        {compareChord && (
          <ComparisonReadout from={chord} to={compareChord} rootPc={chordSel.rootPc} />
        )}
      </Section>

      {/* ── Scale-context overlay (unchanged) ── */}
      {chordSel.scaleContext && (
        <Section title="Scale context">
          <div className="text-xs text-ink-dim">
            Showing this chord against{' '}
            <span className="text-ink">
              {nameOf(chordSel.scaleContext.rootPc)}{' '}
              {SCALES[chordSel.scaleContext.scaleId]?.name}
            </span>
            .
          </div>
          <div className="mt-2 flex gap-2">
            <button
              onClick={() => setScaleContext(undefined)}
              className="rounded-md border border-bg-line bg-bg-raised px-2.5 py-1 text-[10px] uppercase tracking-widest text-ink-dim hover:border-accent/40 hover:text-accent"
            >
              Hide scale
            </button>
            <button
              onClick={() => setView('scale')}
              className="rounded-md border border-bg-line bg-bg-raised px-2.5 py-1 text-[10px] uppercase tracking-widest text-ink-dim hover:border-accent/40 hover:text-accent"
            >
              Open scale
            </button>
          </div>
        </Section>
      )}
    </div>
  );
}

// ── Stacked thirds visualization ──────────────────────────────────────────
//
// Renders the chord's tones as a chain: 1 — interval — 3 — interval — 5 — …
// so the user sees how each tone is built by stacking thirds (or other
// intervals, for sus / aug chords).
function StackedThirds({ chord }: { chord: { tones: IntervalRole[] } }) {
  const gaps = chord.tones.slice(1).map((t, i) => {
    const prev = chord.tones[i];
    return t.semitones - prev.semitones;
  });
  return (
    <div className="mt-3">
      <div className="mb-1 font-mono text-[10px] uppercase tracking-widest text-ink-mute">
        Stack
      </div>
      <div className="flex flex-wrap items-center gap-1">
        {chord.tones.map((t, i) => (
          <span key={i} className="inline-flex items-center gap-1">
            {i > 0 && (
              <span
                className="font-mono text-[10px] text-ink-mute"
                title={`${gaps[i - 1]} semitones`}
              >
                +{intervalShort(gaps[i - 1])}
              </span>
            )}
            <Chip label={t.label} tone={i === 0 ? 'root' : 'chord'} />
          </span>
        ))}
      </div>
    </div>
  );
}

function intervalShort(semitones: number): string {
  switch (semitones) {
    case 1: return 'm2';
    case 2: return 'M2';
    case 3: return 'm3';
    case 4: return 'M3';
    case 5: return 'P4';
    case 6: return 'TT';
    case 7: return 'P5';
    default: return `${semitones}st`;
  }
}

function ComparisonReadout({
  from,
  to,
  rootPc,
}: {
  from: ChordDef;
  to: ChordDef;
  rootPc: PitchClass;
}) {
  const diff = diffChords(from, to);
  const fromName = `${nameOf(rootPc)}${from.symbol === '' ? ' Major' : from.symbol}`;
  const toName = `${nameOf(rootPc)}${to.symbol === '' ? ' Major' : to.symbol}`;

  return (
    <div className="mt-2 flex flex-col gap-2">
      <div className="text-[11px] text-ink-dim">
        <span className="text-ink">{fromName}</span>
        {' → '}
        <span className="text-ink">{toName}</span>
      </div>
      {diff.changes.length > 0 && (
        <div className="flex flex-col gap-1.5">
          {diff.changes.map((c, i) => (
            <div
              key={i}
              className="rounded-md border border-bg-line bg-bg-raised px-2.5 py-1.5"
            >
              <div className="flex items-center gap-1.5">
                <Chip label={c.from.label} tone="remove" />
                <span className="font-mono text-[10px] text-ink-mute">→</span>
                <Chip label={c.to.label} tone="add" />
              </div>
              <div className="mt-1 text-[11px] leading-relaxed text-ink-dim">
                {c.effect}
              </div>
            </div>
          ))}
        </div>
      )}
      {diff.removed.length > 0 && (
        <div>
          <div className="mb-1 text-[10px] uppercase tracking-widest text-ink-mute">
            Removed
          </div>
          <div className="flex flex-wrap gap-1">
            {diff.removed.map((t, i) => (
              <Chip key={i} label={t.label} tone="remove" title={t.name} />
            ))}
          </div>
        </div>
      )}
      {diff.added.length > 0 && (
        <div>
          <div className="mb-1 text-[10px] uppercase tracking-widest text-ink-mute">
            Added
          </div>
          <div className="flex flex-wrap gap-1">
            {diff.added.map((t, i) => (
              <Chip key={i} label={t.label} tone="add" title={t.name} />
            ))}
          </div>
        </div>
      )}
      <p className="text-[11px] italic leading-relaxed text-ink">
        {diff.narrative}
      </p>
    </div>
  );
}

// ── Compare panel (scale comparison — unchanged) ──────────────────────────

function ComparePanel() {
  const cmp = useExploreStore((s) => s.compare);
  const swap = useExploreStore((s) => s.swapCompare);
  const a = SCALES[cmp.a.scaleId];
  const b = SCALES[cmp.b.scaleId];
  if (!a || !b) return null;
  const aPitches = pitchesFor(a, cmp.a.rootPc);
  const bPitches = pitchesFor(b, cmp.b.rootPc);
  const setA = new Set(aPitches);
  const setB = new Set(bPitches);
  const shared: typeof aPitches = [];
  const aOnly: typeof aPitches = [];
  const bOnly: typeof bPitches = [];
  setA.forEach((pc) => (setB.has(pc) ? shared.push(pc) : aOnly.push(pc)));
  setB.forEach((pc) => {
    if (!setA.has(pc)) bOnly.push(pc);
  });

  return (
    <div className="flex flex-col gap-3">
      <Section title="Comparison">
        <div className="text-xs text-ink-dim">
          <span className="text-ink">
            {nameOf(cmp.a.rootPc)} {a.name}
          </span>{' '}
          vs{' '}
          <span className="text-ink">
            {nameOf(cmp.b.rootPc)} {b.name}
          </span>
        </div>
        <button
          onClick={swap}
          className="mt-2 rounded-md border border-bg-line bg-bg-raised px-2.5 py-1 text-[10px] uppercase tracking-widest text-ink-dim hover:border-accent/40 hover:text-accent"
        >
          Swap A ↔ B
        </button>
      </Section>

      <Section title="Shared notes">
        <div className="flex flex-wrap gap-1">
          {shared.length === 0 ? (
            <span className="text-xs text-ink-mute">none</span>
          ) : (
            shared.map((pc, i) => <Chip key={i} label={nameOf(pc)} />)
          )}
        </div>
      </Section>

      <Section title="Only in A (removed)">
        <div className="flex flex-wrap gap-1">
          {aOnly.length === 0 ? (
            <span className="text-xs text-ink-mute">none</span>
          ) : (
            aOnly.map((pc, i) => <Chip key={i} label={nameOf(pc)} tone="remove" />)
          )}
        </div>
      </Section>

      <Section title="Only in B (added)">
        <div className="flex flex-wrap gap-1">
          {bOnly.length === 0 ? (
            <span className="text-xs text-ink-mute">none</span>
          ) : (
            bOnly.map((pc, i) => <Chip key={i} label={nameOf(pc)} tone="add" />)
          )}
        </div>
      </Section>
    </div>
  );
}
