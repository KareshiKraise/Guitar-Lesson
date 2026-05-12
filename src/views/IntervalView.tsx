import { useEffect, useMemo } from 'react';
import { useAppStore, getActiveTuning } from '../store/appStore';
import { getInstrument } from '../instruments/registry';
import {
  expectedIntervalMidis,
  useIntervalStore,
} from '../intervals/store';
import { resolveIntervalTargets } from '../intervals/positionFilter';
import { buildIntervalVoicing } from '../intervals/voicing';
import { intervalByName } from '../music-theory/intervals';
import { nameOf } from '../music-theory/notes';
import type { FeedbackFlash } from '../instruments/types';
import { IntervalToolbar } from './intervals/Toolbar';
import { IntervalSidePanel } from './intervals/SidePanel';
import { IntervalBottomPanel } from './intervals/BottomPanel';
import { IdentifyButtons } from './intervals/IdentifyButtons';

export function IntervalView() {
  const drill = useIntervalStore((s) => s.drill);
  const progress = useIntervalStore((s) => s.progress);
  const hidden = useIntervalStore((s) => s.hidden);
  const reveal = useIntervalStore((s) => s.revealAnswers);
  const feedback = useIntervalStore((s) => s.feedback);
  const speedMode = useIntervalStore((s) => s.speedMode);
  const nextDrill = useIntervalStore((s) => s.nextDrill);
  const registerUserPlay = useIntervalStore((s) => s.registerUserPlay);

  const instrumentId = useAppStore((s) => s.instrument);
  const instrument = getInstrument(instrumentId);
  const Renderer = instrument.Renderer;
  const detectedMidi = useAppStore((s) => s.lastReading?.midi ?? null);

  // Refresh the drill when instrument or tuning changes — the resolved target
  // MIDIs are instrument-specific.
  const tuningId = useAppStore((s) => s.guitarTuningId);
  useEffect(() => {
    useIntervalStore.getState().nextDrill();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [instrumentId, tuningId]);

  // Speed mode: auto-advance to next drill 1.2s after completion.
  useEffect(() => {
    if (!speedMode || !progress.done) return;
    const t = setTimeout(() => nextDrill(), 1200);
    return () => clearTimeout(t);
  }, [speedMode, progress.done, drill.id, nextDrill]);

  const expected = useMemo(() => {
    if (drill.kind === 'find_interval') {
      const app = useAppStore.getState();
      return resolveIntervalTargets({
        rootMidi: drill.rootMidi,
        rootPc: drill.rootPc,
        interval: drill.interval,
        direction: drill.direction,
        constraint: drill.constraint,
        instrument: app.instrument,
        tuning: getActiveTuning(app),
      });
    }
    return expectedIntervalMidis(drill);
  }, [drill]);

  const completedSet = useMemo(
    () => new Set(progress.completedMidis),
    [progress.completedMidis],
  );

  const pending = useMemo(
    () => expected.filter((m) => !completedSet.has(m)),
    [expected, completedSet],
  );

  // For interval_sequence, also surface the next-step expected MIDI as pending.
  const sequenceNextMidi = useMemo(() => {
    if (drill.kind !== 'interval_sequence') return null;
    if (progress.done) return null;
    const anchor =
      progress.completedMidis.length === 0
        ? drill.rootMidi
        : progress.completedMidis[progress.completedMidis.length - 1];
    const stepName = drill.steps[progress.currentStep];
    const semis = intervalByName(stepName).semitones;
    return drill.direction === 'down' ? anchor - semis : anchor + semis;
  }, [drill, progress]);

  const voicing = useMemo(() => {
    const pendingMidis =
      drill.kind === 'interval_sequence' && sequenceNextMidi != null
        ? [sequenceNextMidi]
        : pending;
    return buildIntervalVoicing(drill, {
      pendingTargetMidis: pendingMidis,
      completedMidis: progress.completedMidis,
      hideTargets: hidden,
    });
  }, [drill, pending, sequenceNextMidi, progress.completedMidis, hidden]);

  const flash: FeedbackFlash | null = feedback
    ? { tick: feedback.tick, kind: feedback.kind, midi: feedback.midi }
    : null;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <IntervalToolbar />
      <DrillHeader />

      <div className="flex min-h-0 flex-1 gap-4 px-4 py-4">
        <main className="flex min-w-0 flex-1 flex-col gap-3">
          <Renderer
            voicing={voicing}
            displayMode="interval"
            detectedMidi={detectedMidi}
            feedback={flash}
            onUserPlay={(midi) => {
              if (drill.kind === 'compare_intervals') return;
              if (drill.kind === 'identify_interval') return;
              registerUserPlay(midi);
            }}
          />

          {drill.kind === 'identify_interval' && <IdentifyButtons />}

          {hidden && (
            <div className="flex justify-center">
              <button
                onClick={reveal}
                className="rounded-full border border-warn/40 bg-warn/10 px-4 py-1.5 text-xs font-medium text-warn transition hover:bg-warn/15"
              >
                Reveal targets
              </button>
            </div>
          )}
        </main>

        <aside className="hidden w-[320px] shrink-0 lg:block">
          <IntervalSidePanel />
        </aside>
      </div>

      <footer className="border-t border-bg-line bg-bg-panel/70 px-5 py-3 backdrop-blur-sm">
        <IntervalBottomPanel />
      </footer>
    </div>
  );
}

function DrillHeader() {
  const drill = useIntervalStore((s) => s.drill);
  const hidden = useIntervalStore((s) => s.hidden);

  const { title, subtitle } = drillCopy();

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-bg-line bg-bg-panel/40 px-5 py-2.5">
      <div className="min-w-0">
        <div className="truncate text-sm text-ink">{title}</div>
        <div className="truncate text-xs text-ink-dim">{subtitle}</div>
      </div>
      {hidden && (
        <span className="rounded-md border border-warn/40 bg-warn/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-warn">
          Hidden mode
        </span>
      )}
    </div>
  );

  function drillCopy(): { title: string; subtitle: string } {
    const root = nameOf(drill.rootPc);
    if (drill.kind === 'find_interval') {
      const def = intervalByName(drill.interval);
      const dir =
        drill.direction === 'up'
          ? 'above'
          : drill.direction === 'down'
            ? 'below'
            : 'in either direction';
      return {
        title: `Find every ${def.name} from ${root}`,
        subtitle: `${def.semitones} semitones · ${dir} · ${constraintCopy(drill.constraint)}`,
      };
    }
    if (drill.kind === 'identify_interval') {
      return {
        title: `Identify the interval from ${root}`,
        subtitle: `Compare the highlighted target to the root anchor.`,
      };
    }
    if (drill.kind === 'interval_sequence') {
      const chain = drill.steps.map((s) => intervalByName(s).short).join(' → ');
      return {
        title: `Step through intervals from ${root}`,
        subtitle: `${chain}`,
      };
    }
    const A = intervalByName(drill.a);
    const B = intervalByName(drill.b);
    return {
      title: `Compare ${A.name} vs ${B.name}`,
      subtitle: `${A.semitones} vs ${B.semitones} semitones — see how one tone shifts the harmonic feel.`,
    };
  }
}

function constraintCopy(c: string): string {
  switch (c) {
    case 'one_string':
      return 'on the root’s string';
    case 'adjacent_strings':
      return 'on the root’s string ± one';
    case 'low_strings':
      return 'low strings (E–A–D)';
    case 'high_strings':
      return 'high strings (G–B–E)';
    default:
      return 'across the neck';
  }
}
