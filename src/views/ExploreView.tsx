import { useMemo } from 'react';
import { useExploreStore } from '../explore/store';
import {
  buildChordVoicing,
  buildCompareVoicings,
  buildScaleVoicing,
} from '../explore/voicing';
import { ExploreToolbar } from './explore/Toolbar';
import { SidePanel } from './explore/SidePanel';
import { BottomPanel } from './explore/BottomPanel';
import { useAppStore } from '../store/appStore';
import { getInstrument } from '../instruments/registry';
import { playTone } from '../audio/synth';

export function ExploreView() {
  const view = useExploreStore((s) => s.view);
  const displayMode = useExploreStore((s) => s.displayMode);
  const scale = useExploreStore((s) => s.scale);
  const chord = useExploreStore((s) => s.chord);
  const compare = useExploreStore((s) => s.compare);

  const instrumentId = useAppStore((s) => s.instrument);
  const instrument = getInstrument(instrumentId);
  const Renderer = instrument.Renderer;

  // Live mic detection still works in Explore.
  const detectedMidi = useAppStore((s) => s.lastReading?.midi ?? null);

  const scaleVoicing = useMemo(
    () => buildScaleVoicing(scale, displayMode),
    [scale, displayMode],
  );
  const chordVoicing = useMemo(
    () => buildChordVoicing(chord, displayMode),
    [chord, displayMode],
  );
  const compareVoicings = useMemo(
    () => buildCompareVoicings(compare, displayMode),
    [compare, displayMode],
  );

  // Clicking a key/position in Explore audibly plays the tone — no validation.
  const handlePlay = (midi: number) => {
    void playTone(midi, 320);
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ExploreToolbar />
      <div className="flex min-h-0 flex-1 gap-4 px-4 py-4">
        <main className="flex min-w-0 flex-1 flex-col gap-3">
          {view === 'scale' && (
            <Renderer
              voicing={scaleVoicing}
              displayMode={displayMode}
              rootPitchClass={scale.rootPc}
              detectedMidi={detectedMidi}
              onUserPlay={handlePlay}
            />
          )}
          {view === 'chord' && (
            <Renderer
              voicing={chordVoicing}
              displayMode={displayMode}
              rootPitchClass={chord.rootPc}
              detectedMidi={detectedMidi}
              onUserPlay={handlePlay}
            />
          )}
          {view === 'compare' && (
            <div className="flex flex-col gap-3">
              <FretboardLabel tone="bad" label="A" />
              <Renderer
                voicing={compareVoicings.a}
                displayMode={displayMode}
                rootPitchClass={compare.a.rootPc}
                onUserPlay={handlePlay}
                compact
              />
              <FretboardLabel tone="ok" label="B" />
              <Renderer
                voicing={compareVoicings.b}
                displayMode={displayMode}
                rootPitchClass={compare.b.rootPc}
                onUserPlay={handlePlay}
                compact
              />
            </div>
          )}
        </main>
        <aside className="hidden w-[320px] shrink-0 lg:block">
          <SidePanel />
        </aside>
      </div>
      <footer className="border-t border-bg-line bg-bg-panel/60 px-5 py-2.5">
        <BottomPanel />
      </footer>
    </div>
  );
}

function FretboardLabel({ tone, label }: { tone: 'ok' | 'bad'; label: string }) {
  const cls =
    tone === 'ok'
      ? 'border-ok/40 bg-ok/10 text-ok'
      : 'border-bad/40 bg-bad/10 text-bad';
  return (
    <div className={`inline-flex w-fit items-center rounded-md border px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest ${cls}`}>
      {label}
    </div>
  );
}
