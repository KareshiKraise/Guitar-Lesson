import { useAppStore } from '../store/appStore';
import { useAudioSettingsStore } from '../store/audioSettingsStore';
import { MicButton } from './MicButton';
import { Meter } from './Meter';
import { ModeTabs } from './ModeTabs';
import { InstrumentTabs } from './InstrumentTabs';
import { TuningPicker } from './TuningPicker';
import { StabilityIndicator } from './StabilityIndicator';

interface TopBarProps {
  onStartMic: () => void;
  onStopMic: () => void;
}

export function TopBar({ onStartMic, onStopMic }: TopBarProps) {
  const mode = useAppStore((s) => s.mode);
  const setMode = useAppStore((s) => s.setMode);
  const instrument = useAppStore((s) => s.instrument);
  const setInstrument = useAppStore((s) => s.setInstrument);
  const tuningId = useAppStore((s) => s.guitarTuningId);
  const setTuningId = useAppStore((s) => s.setGuitarTuningId);
  const micStatus = useAppStore((s) => s.micStatus);
  const confidence = useAppStore((s) => s.confidence);
  const level = useAppStore((s) => s.level);
  const togglePanel = useAudioSettingsStore((s) => s.togglePanel);
  const micOn = micStatus === 'on';

  return (
    <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-b border-bg-line bg-bg-panel/70 px-5 py-3 backdrop-blur-sm">
      <div className="flex flex-wrap items-center gap-3 min-w-0">
        <div className="flex items-center gap-2">
          <span className="block h-2 w-2 rounded-full bg-accent" />
          <span className="font-mono text-xs uppercase tracking-[0.18em] text-ink-dim">
            Workshop
          </span>
        </div>
        <div className="hidden h-4 w-px bg-bg-line sm:block" />
        <ModeTabs value={mode} onChange={setMode} />
        <div className="hidden h-4 w-px bg-bg-line sm:block" />
        <InstrumentTabs value={instrument} onChange={setInstrument} />
        {instrument === 'guitar' && (
          <>
            <div className="hidden h-4 w-px bg-bg-line sm:block" />
            <TuningPicker value={tuningId} onChange={setTuningId} />
          </>
        )}
      </div>

      <div className="flex items-center gap-3">
        {micOn && <StabilityIndicator />}
        {micOn && (
          <>
            <div className="hidden flex-col items-end gap-1 md:flex">
              <span className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">
                Input
              </span>
              <Meter value={level} max={0.4} width={64} tone="accent" />
            </div>
            <div className="hidden flex-col items-end gap-1 md:flex">
              <span className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">
                Confidence
              </span>
              <Meter value={confidence} max={1} width={64} tone="ok" />
            </div>
          </>
        )}
        <button
          onClick={togglePanel}
          className="inline-flex h-7 items-center gap-1.5 rounded-md border border-bg-line bg-bg-raised px-2.5 font-mono text-[10px] uppercase tracking-widest text-ink-dim transition hover:border-accent/40 hover:text-accent"
          title="Audio stabilization settings"
        >
          <span aria-hidden>⚙</span>
          Audio
        </button>
        <MicButton status={micStatus} onStart={onStartMic} onStop={onStopMic} />
      </div>
    </header>
  );
}
