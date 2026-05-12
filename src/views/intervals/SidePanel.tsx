import {
  INTERVAL_LIST,
  intervalByName,
  type IntervalDef,
  type IntervalName,
} from '../../music-theory/intervals';
import { nameOf } from '../../music-theory/notes';
import { useIntervalStore, selectActiveInterval } from '../../intervals/store';

/**
 * Educational side panel — interval theory and harmonic context for the
 * active drill. Stays close to the music itself: name, semitones, role,
 * character, and where the interval shows up in scales/chords.
 */
export function IntervalSidePanel() {
  const drill = useIntervalStore((s) => s.drill);
  const active = useIntervalStore(selectActiveInterval);

  if (drill.kind === 'compare_intervals') {
    return (
      <div className="flex flex-col gap-3">
        <ComparisonPanel a={drill.a} b={drill.b} />
        <RootBadge rootPc={drill.rootPc} />
      </div>
    );
  }

  const def = active ? intervalByName(active) : null;

  return (
    <div className="flex flex-col gap-3">
      {def && <IntervalCard def={def} />}
      <RootBadge rootPc={drill.rootPc} />
      <PoolPanel highlight={def?.id ?? null} />
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-lg border border-bg-line bg-bg-panel p-3">
      <div className="mb-2 font-mono text-[10px] uppercase tracking-widest text-ink-mute">
        {title}
      </div>
      <div>{children}</div>
    </section>
  );
}

function IntervalCard({ def }: { def: IntervalDef }) {
  return (
    <Section title={`${def.name} · ${def.short}`}>
      <div className="mb-2 flex items-center gap-2">
        <span className="rounded-md border border-warn/50 bg-warn/10 px-2 py-0.5 font-mono text-[11px] text-warn">
          {def.label}
        </span>
        <span className="font-mono text-[11px] tabular-nums text-ink-dim">
          {def.semitones} {def.semitones === 1 ? 'semitone' : 'semitones'}
        </span>
      </div>
      <p className="text-xs leading-relaxed text-ink">{def.role}</p>
      <p className="mt-2 text-[11px] italic leading-relaxed text-ink-dim">
        {def.character}
      </p>
      <div className="mt-3 grid grid-cols-1 gap-1.5">
        <Row label="In scales" body={def.scaleUsage} />
        <Row label="In chords" body={def.chordUsage} />
      </div>
    </Section>
  );
}

function ComparisonPanel({ a, b }: { a: IntervalName; b: IntervalName }) {
  const A = intervalByName(a);
  const B = intervalByName(b);
  const delta = B.semitones - A.semitones;
  return (
    <Section title="Comparison">
      <div className="flex items-center justify-between gap-3 text-xs">
        <div className="flex-1">
          <div className="font-mono text-[11px] text-accent">{A.name}</div>
          <div className="text-[11px] text-ink-dim">{A.semitones} semitones</div>
        </div>
        <div className="font-mono text-[11px] text-ink-mute">vs</div>
        <div className="flex-1 text-right">
          <div className="font-mono text-[11px] text-ok">{B.name}</div>
          <div className="text-[11px] text-ink-dim">{B.semitones} semitones</div>
        </div>
      </div>
      <div className="mt-2 rounded-md border border-bg-line bg-bg-raised px-2.5 py-2 text-[11px] leading-relaxed text-ink-dim">
        Δ {delta > 0 ? '+' : ''}
        {delta} {Math.abs(delta) === 1 ? 'semitone' : 'semitones'}.{' '}
        {compareConsequence(A, B)}
      </div>
    </Section>
  );
}

function RootBadge({ rootPc }: { rootPc: number }) {
  return (
    <Section title="Root">
      <div className="flex items-baseline gap-2">
        <span className="font-mono text-2xl text-warn">{nameOf(rootPc as 0)}</span>
        <span className="text-[11px] text-ink-dim">
          The reference point for this drill.
        </span>
      </div>
    </Section>
  );
}

function PoolPanel({ highlight }: { highlight: IntervalName | null }) {
  return (
    <Section title="Interval reference">
      <div className="grid grid-cols-3 gap-1.5">
        {INTERVAL_LIST.map((iv) => {
          const sel = iv.id === highlight;
          return (
            <div
              key={iv.id}
              className={[
                'flex flex-col rounded-md border px-2 py-1.5 text-left',
                sel
                  ? 'border-warn/60 bg-warn/10'
                  : 'border-bg-line bg-bg-raised',
              ].join(' ')}
            >
              <span className="font-mono text-[10px] tabular-nums text-ink-mute">
                {iv.semitones}st
              </span>
              <span
                className={[
                  'font-mono text-[11px]',
                  sel ? 'text-warn' : 'text-ink',
                ].join(' ')}
              >
                {iv.short}
              </span>
              <span className="text-[10px] text-ink-dim">{iv.label}</span>
            </div>
          );
        })}
      </div>
    </Section>
  );
}

function Row({ label, body }: { label: string; body: string }) {
  return (
    <div className="flex flex-col">
      <span className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">
        {label}
      </span>
      <span className="text-[11px] text-ink-dim">{body}</span>
    </div>
  );
}

function compareConsequence(a: IntervalDef, b: IntervalDef): string {
  if (a.id === 'major3' && b.id === 'minor3') {
    return 'Lowering the third darkens the harmonic quality from major to minor.';
  }
  if (a.id === 'minor3' && b.id === 'major3') {
    return 'Raising the third brightens the harmonic quality from minor to major.';
  }
  if (a.id === 'perfect5' && b.id === 'tritone') {
    return 'Flatting the fifth turns rock-solid stability into pure tension.';
  }
  if (a.id === 'tritone' && b.id === 'perfect5') {
    return 'Raising the diminished fifth resolves tension into stability.';
  }
  if (a.id === 'major7' && b.id === 'minor7') {
    return 'Flatting the seventh shifts the chord from major-ish lift to dominant pull.';
  }
  if (a.id === 'minor7' && b.id === 'major7') {
    return 'Raising the seventh trades dominant tension for major-7 sophistication.';
  }
  return `${a.name} carries ${a.character.toLowerCase()} ${b.name} carries ${b.character.toLowerCase()}`;
}
