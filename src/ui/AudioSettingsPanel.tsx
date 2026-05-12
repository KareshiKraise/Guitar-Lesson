import { useAudioSettingsStore } from '../store/audioSettingsStore';
import { SETTINGS_BOUNDS, type PipelineSettings } from '../audio/pipeline';

type StageKey = keyof PipelineSettings;

export function AudioSettingsPanel() {
  const open = useAudioSettingsStore((s) => s.panelOpen);
  const close = useAudioSettingsStore((s) => () => s.setPanelOpen(false));
  const reset = useAudioSettingsStore((s) => s.resetSettings);

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/30 backdrop-blur-[2px]"
          onClick={close}
        />
      )}
      <aside
        className={[
          'fixed right-0 top-0 z-40 h-full w-full max-w-[400px] border-l border-bg-line bg-bg-panel shadow-2xl transition-transform duration-200 ease-out',
          open ? 'translate-x-0' : 'translate-x-full',
        ].join(' ')}
        aria-hidden={!open}
      >
        <header className="flex items-center justify-between border-b border-bg-line px-4 py-3">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink-mute">
              Audio
            </div>
            <h2 className="text-sm text-ink">Stabilization pipeline</h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={reset}
              className="rounded-md border border-bg-line bg-bg-raised px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest text-ink-dim transition hover:border-accent/40 hover:text-accent"
              title="Reset all settings to defaults"
            >
              Reset
            </button>
            <button
              onClick={close}
              className="rounded-md border border-bg-line bg-bg-raised px-2.5 py-1 font-mono text-[10px] uppercase tracking-widest text-ink-dim transition hover:border-accent/40 hover:text-accent"
            >
              Close
            </button>
          </div>
        </header>

        <div className="h-[calc(100%-49px)] overflow-y-auto px-4 py-3">
          <NoiseGateRow />
          <BandPassRow />
          <AttackRow />
          <SmoothingRow />
          <ConfidenceRow />
          <RetriggerRow />
          <ContextRow />
          <NoteLockRow />
          <p className="mt-4 text-[11px] leading-relaxed text-ink-mute">
            Each stage processes the live mic stream in order. Disable a stage
            to bypass it without losing your tuned values. The band-pass
            filter lives in the audio graph itself; everything else runs in
            the stabilization pipeline.
          </p>
        </div>
      </aside>
    </>
  );
}

// ── Stage rows ─────────────────────────────────────────────────────────────

function StageRow({
  stageKey,
  title,
  description,
  children,
}: {
  stageKey: StageKey;
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  const enabled = useAudioSettingsStore((s) => s.settings[stageKey].enabled);
  const toggle = useAudioSettingsStore((s) => s.toggleStage);
  return (
    <section className="mb-3 rounded-lg border border-bg-line bg-bg-raised p-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-xs text-ink">{title}</div>
          <div className="mt-0.5 text-[11px] text-ink-mute">{description}</div>
        </div>
        <Toggle on={enabled} onChange={() => toggle(stageKey)} />
      </div>
      <div className={`mt-3 transition-opacity ${enabled ? 'opacity-100' : 'opacity-40'}`}>
        {children}
      </div>
    </section>
  );
}

function NoiseGateRow() {
  const v = useAudioSettingsStore((s) => s.settings.noiseGate.threshold);
  const update = useAudioSettingsStore((s) => s.updateStage);
  return (
    <StageRow
      stageKey="noiseGate"
      title="Noise gate"
      description="Suppress quiet input below the threshold."
    >
      <Slider
        label="Threshold"
        value={v}
        onChange={(n) => update('noiseGate', { threshold: n })}
        bounds={SETTINGS_BOUNDS.noiseGate.threshold}
        format={(n) => n.toFixed(3)}
      />
    </StageRow>
  );
}

function BandPassRow() {
  const low = useAudioSettingsStore((s) => s.settings.bandPass.low);
  const high = useAudioSettingsStore((s) => s.settings.bandPass.high);
  const update = useAudioSettingsStore((s) => s.updateStage);
  return (
    <StageRow
      stageKey="bandPass"
      title="Band-pass filter"
      description="Reject sub-bass rumble and ultra-treble hiss."
    >
      <Slider
        label="Low cutoff"
        value={low}
        onChange={(n) => update('bandPass', { low: n })}
        bounds={SETTINGS_BOUNDS.bandPass.low}
        format={(n) => `${n} Hz`}
      />
      <Slider
        label="High cutoff"
        value={high}
        onChange={(n) => update('bandPass', { high: n })}
        bounds={SETTINGS_BOUNDS.bandPass.high}
        format={(n) => `${n} Hz`}
      />
    </StageRow>
  );
}

function AttackRow() {
  const v = useAudioSettingsStore((s) => s.settings.attackStabilization.delayMs);
  const update = useAudioSettingsStore((s) => s.updateStage);
  return (
    <StageRow
      stageKey="attackStabilization"
      title="Attack stabilization"
      description="Wait through the pick attack before accepting a note."
    >
      <Slider
        label="Settle time"
        value={v}
        onChange={(n) => update('attackStabilization', { delayMs: n })}
        bounds={SETTINGS_BOUNDS.attackStabilization.delayMs}
        format={(n) => `${n} ms`}
      />
    </StageRow>
  );
}

function SmoothingRow() {
  const v = useAudioSettingsStore((s) => s.settings.smoothing.requiredAgreement);
  const update = useAudioSettingsStore((s) => s.updateStage);
  return (
    <StageRow
      stageKey="smoothing"
      title="Temporal smoothing"
      description="Require the same note across recent frames before firing."
    >
      <Slider
        label="Agreement frames"
        value={v}
        onChange={(n) => update('smoothing', { requiredAgreement: n })}
        bounds={SETTINGS_BOUNDS.smoothing.requiredAgreement}
        format={(n) => `${n} frame${n === 1 ? '' : 's'}`}
      />
    </StageRow>
  );
}

function ConfidenceRow() {
  const v = useAudioSettingsStore((s) => s.settings.confidenceFilter.threshold);
  const update = useAudioSettingsStore((s) => s.updateStage);
  return (
    <StageRow
      stageKey="confidenceFilter"
      title="Confidence filter"
      description="Reject readings below this clarity score."
    >
      <Slider
        label="Threshold"
        value={v}
        onChange={(n) => update('confidenceFilter', { threshold: n })}
        bounds={SETTINGS_BOUNDS.confidenceFilter.threshold}
        format={(n) => n.toFixed(2)}
      />
    </StageRow>
  );
}

function RetriggerRow() {
  const v = useAudioSettingsStore((s) => s.settings.retriggerProtection.cooldownMs);
  const update = useAudioSettingsStore((s) => s.updateStage);
  return (
    <StageRow
      stageKey="retriggerProtection"
      title="Retrigger protection"
      description="Suppress the same note from re-firing while it sustains."
    >
      <Slider
        label="Cooldown"
        value={v}
        onChange={(n) => update('retriggerProtection', { cooldownMs: n })}
        bounds={SETTINGS_BOUNDS.retriggerProtection.cooldownMs}
        format={(n) => `${n} ms`}
      />
    </StageRow>
  );
}

function ContextRow() {
  const v = useAudioSettingsStore((s) => s.settings.contextBias.strength);
  const update = useAudioSettingsStore((s) => s.updateStage);
  return (
    <StageRow
      stageKey="contextBias"
      title="Context-aware bias"
      description="Penalize confidence for notes outside the active scale / exercise."
    >
      <Slider
        label="Strength"
        value={v}
        onChange={(n) => update('contextBias', { strength: n })}
        bounds={SETTINGS_BOUNDS.contextBias.strength}
        format={(n) => `${Math.round(n * 100)}%`}
      />
    </StageRow>
  );
}

function NoteLockRow() {
  const v = useAudioSettingsStore((s) => s.settings.noteLock.durationMs);
  const update = useAudioSettingsStore((s) => s.updateStage);
  return (
    <StageRow
      stageKey="noteLock"
      title="Note locking"
      description="Hold the displayed note for a moment after it stabilizes."
    >
      <Slider
        label="Lock duration"
        value={v}
        onChange={(n) => update('noteLock', { durationMs: n })}
        bounds={SETTINGS_BOUNDS.noteLock.durationMs}
        format={(n) => `${n} ms`}
      />
    </StageRow>
  );
}

// ── Primitives ─────────────────────────────────────────────────────────────

function Toggle({ on, onChange }: { on: boolean; onChange: () => void }) {
  return (
    <button
      onClick={onChange}
      aria-pressed={on}
      className={[
        'relative inline-block h-4 w-8 shrink-0 rounded-full border transition-colors',
        on ? 'border-ok/60 bg-ok/30' : 'border-bg-line bg-bg-line',
      ].join(' ')}
    >
      <span
        className={[
          'absolute top-[1px] h-3 w-3 rounded-full transition-[left,background-color] duration-150',
          on ? 'left-[17px] bg-ok' : 'left-[1px] bg-ink-mute',
        ].join(' ')}
      />
    </button>
  );
}

function Slider({
  label,
  value,
  onChange,
  bounds,
  format,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  bounds: { min: number; max: number; step: number };
  format: (n: number) => string;
}) {
  return (
    <label className="mt-2 flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-ink-dim">{label}</span>
        <span className="font-mono tabular-nums text-ink">{format(value)}</span>
      </div>
      <input
        type="range"
        min={bounds.min}
        max={bounds.max}
        step={bounds.step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="h-1 w-full cursor-pointer appearance-none rounded-full bg-bg-line accent-accent"
      />
    </label>
  );
}
