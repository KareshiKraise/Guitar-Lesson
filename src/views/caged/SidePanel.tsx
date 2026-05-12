import { useMemo } from 'react';
import { useAppStore, getActiveTuning } from '../../store/appStore';
import { CAGED_SHAPES } from '../../music-theory/caged';
import { SCALES } from '../../music-theory/scales';
import { nameOf } from '../../music-theory/notes';
import {
  resolveScaleOverlay,
  resolveShape,
} from '../../caged/geometry';
import {
  selectBridgeMidis,
  useCagedStore,
} from '../../caged/store';

const STRING_LABEL = ['low E', 'A', 'D', 'G', 'B', 'high E'];

export function CagedSidePanel() {
  const shapeId = useCagedStore((s) => s.shapeId);
  const rootPc = useCagedStore((s) => s.rootPc);
  const viewMode = useCagedStore((s) => s.viewMode);
  const scaleId = useCagedStore((s) => s.scaleId);
  const bridge = useCagedStore(selectBridgeMidis);

  const tuning = useAppStore((s) => getActiveTuning(s));
  const shape = CAGED_SHAPES[shapeId];

  const resolved = useMemo(
    () => resolveShape(shapeId, rootPc, tuning),
    [shapeId, rootPc, tuning],
  );
  const overlay = useMemo(() => {
    if (viewMode !== 'shape_scale' && viewMode !== 'compare') return null;
    const scale = SCALES[scaleId];
    if (!scale) return null;
    return { scale, notes: resolveScaleOverlay(shapeId, rootPc, scale, tuning) };
  }, [viewMode, shapeId, rootPc, scaleId, tuning]);

  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto rounded-2xl border border-bg-line bg-bg-panel/60 p-4 text-sm">
      {/* ── Shape card ── */}
      <section>
        <div className="flex items-baseline justify-between">
          <h2 className="text-base text-ink">
            {nameOf(rootPc)} · {shape.name}
          </h2>
          <span className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">
            anchor {resolved.anchorFret}
          </span>
        </div>
        <p className="mt-1.5 text-xs leading-relaxed text-ink-dim">
          {shape.description}
        </p>
        <details className="mt-2 group">
          <summary className="cursor-pointer font-mono text-[10px] uppercase tracking-widest text-ink-mute hover:text-ink-dim">
            Derivation
          </summary>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-dim">
            {shape.derivation}
          </p>
        </details>
      </section>

      <div className="h-px bg-bg-line" />

      {/* ── Chord tones ── */}
      <section>
        <h3 className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">
          Chord tones
        </h3>
        <p className="mt-1 text-xs text-ink-dim">{shape.rootSummary}</p>
        <ul className="mt-2 space-y-1">
          {resolved.cells.map((c) => {
            const tone =
              c.role === 'R' ? 'text-warn' : c.role === '3' ? 'text-ok' : 'text-accent';
            return (
              <li
                key={`${c.stringIdx}:${c.fret}`}
                className="flex items-baseline justify-between gap-3 rounded-md border border-bg-line bg-bg-raised/60 px-2.5 py-1.5"
              >
                <span className="flex items-baseline gap-2">
                  <span className={`font-mono text-xs ${tone}`}>
                    {c.role === 'R' ? 'R' : c.role}
                    {c.isAnchor ? '★' : ''}
                  </span>
                  <span className="text-xs text-ink">{nameOf(c.pitchClass)}</span>
                </span>
                <span className="font-mono text-[10px] text-ink-mute">
                  {STRING_LABEL[c.stringIdx]} · fret {c.fret}
                </span>
              </li>
            );
          })}
        </ul>
        <p className="mt-2 text-[11px] leading-relaxed text-ink-mute">
          <span className="text-warn">R</span> = root, the home tone.{' '}
          <span className="text-ok">3</span> = major 3rd, the chord's quality.{' '}
          <span className="text-accent">5</span> = perfect 5th, structural support.
        </p>
      </section>

      <div className="h-px bg-bg-line" />

      {/* ── Connection ── */}
      <section>
        <h3 className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">
          Connects into the {shape.nextShape}-shape
        </h3>
        <p className="mt-1.5 text-xs leading-relaxed text-ink-dim">
          {shape.connectionHint}
        </p>
        {bridge.length > 0 && (
          <div className="mt-2 rounded-md border border-warn/30 bg-warn/5 px-2.5 py-1.5">
            <div className="font-mono text-[10px] uppercase tracking-widest text-warn">
              Bridge tones (shared with next shape)
            </div>
            <div className="mt-1 flex flex-wrap gap-1.5">
              {bridge.map((midi) => (
                <span
                  key={midi}
                  className="rounded border border-warn/40 bg-warn/10 px-1.5 py-0.5 font-mono text-[10px] text-warn"
                >
                  midi {midi}
                </span>
              ))}
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-ink-dim">
              These notes appear in both shapes — they're the pivots you use to
              slide from one position into the next without breaking phrasing.
            </p>
          </div>
        )}
      </section>

      {/* ── Scale overlay context ── */}
      {overlay && (
        <>
          <div className="h-px bg-bg-line" />
          <section>
            <h3 className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">
              Scale overlay · {overlay.scale.name}
            </h3>
            {overlay.scale.description && (
              <p className="mt-1.5 text-xs leading-relaxed text-ink-dim">
                {overlay.scale.description}
              </p>
            )}
            <p className="mt-2 text-[11px] leading-relaxed text-ink-mute">
              The scale wraps around the shape so chord tones stay highlighted
              as the geometric anchors. Non-chord scale tones (
              <span className="text-ink-dim">2, 4, 6, 7…</span>) fill the
              passages between roots, 3rds and 5ths — that's how melodies live
              inside the position.
            </p>
            <div className="mt-2 flex flex-wrap gap-1">
              {overlay.scale.intervals.map((iv, i) => {
                const pc = (((rootPc + iv) % 12) + 12) % 12;
                const isChordTone = resolved.cells.some((c) => c.pitchClass === pc);
                return (
                  <span
                    key={i}
                    className={[
                      'rounded border px-1.5 py-0.5 font-mono text-[10px]',
                      isChordTone
                        ? 'border-warn/40 bg-warn/10 text-warn'
                        : 'border-bg-line bg-bg-raised text-ink-dim',
                    ].join(' ')}
                    title={isChordTone ? 'chord tone' : 'scale color tone'}
                  >
                    {overlay.scale.degreeLabels[i]} {nameOf(pc as 0)}
                  </span>
                );
              })}
            </div>
          </section>
        </>
      )}

      <div className="h-px bg-bg-line" />

      {/* ── Pedagogy: why CAGED works ── */}
      <section className="rounded-md border border-bg-line bg-bg-raised/30 p-2.5">
        <h3 className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">
          Why this works
        </h3>
        <p className="mt-1.5 text-[11px] leading-relaxed text-ink-dim">
          CAGED isn't five memorized boxes — it's the same triad expressed in
          five locations, each anchored on a different root. Walking C → A →
          G → E → D up the neck reveals that every chord tone repeats every
          12 frets, and that adjacent shapes always share at least one note.
          The shapes are <em>where</em> the harmony lives; the intervals tell
          you <em>why</em>.
        </p>
      </section>
    </div>
  );
}
