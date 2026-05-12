import { TopBar } from './ui/TopBar';
import { AudioSettingsPanel } from './ui/AudioSettingsPanel';
import { useMicrophone } from './hooks/useMicrophone';
import { usePitchDetection } from './hooks/usePitchDetection';
import { useAppStore } from './store/appStore';
import { PracticeView } from './views/PracticeView';
import { ExploreView } from './views/ExploreView';
import { IntervalView } from './views/IntervalView';
import { CagedView } from './views/CagedView';

export function App() {
  const { session, start, stop } = useMicrophone();
  usePitchDetection(session);

  const mode = useAppStore((s) => s.mode);
  const micStatus = useAppStore((s) => s.micStatus);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <TopBar onStartMic={start} onStopMic={stop} />
      {mode === 'practice' && <PracticeView />}
      {mode === 'explore' && <ExploreView />}
      {mode === 'intervals' && <IntervalView />}
      {mode === 'caged' && <CagedView />}

      {/* First-run microphone prompt — blocks mic-driven modes only. Explore and CAGED visualization are usable without mic. */}
      {micStatus === 'idle' && (mode === 'practice' || mode === 'intervals') && (
        <PrePromptOverlay onStart={start} />
      )}
      {micStatus === 'denied' && (
        <FloatingHint
          tone="bad"
          title="Microphone blocked"
          body="Allow microphone access in your browser to detect notes."
        />
      )}

      <AudioSettingsPanel />
    </div>
  );
}

function PrePromptOverlay({ onStart }: { onStart: () => void }) {
  return (
    <div className="fixed inset-0 z-10 flex items-center justify-center bg-bg-base/70 backdrop-blur-sm">
      <div className="max-w-sm rounded-2xl border border-bg-line bg-bg-panel p-6 text-center shadow-xl">
        <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-mute">
          Local practice
        </div>
        <h1 className="mt-2 text-lg text-ink">Plug in. Pick a note. Start playing.</h1>
        <p className="mt-2 text-sm text-ink-dim">
          Audio stays on this machine — nothing is uploaded. Enable the
          microphone to begin detecting notes, or switch to <em>Explore</em> to
          study scales and chords without it.
        </p>
        <button
          onClick={onStart}
          className="mt-5 rounded-full border border-accent/50 bg-accent/10 px-4 py-2 text-sm font-medium text-accent transition hover:bg-accent/15"
        >
          Enable microphone
        </button>
      </div>
    </div>
  );
}

function FloatingHint({
  tone,
  title,
  body,
}: {
  tone: 'bad' | 'warn';
  title: string;
  body: string;
}) {
  return (
    <div
      className={[
        'pointer-events-none fixed bottom-4 right-4 z-20 max-w-xs rounded-md border px-3 py-2 text-xs shadow-lg',
        tone === 'bad'
          ? 'border-bad/40 bg-bad/10 text-bad'
          : 'border-warn/40 bg-warn/10 text-warn',
      ].join(' ')}
    >
      <span className="font-medium">{title}</span> · <span className="opacity-80">{body}</span>
    </div>
  );
}
