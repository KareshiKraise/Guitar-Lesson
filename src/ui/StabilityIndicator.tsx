import { useAudioSettingsStore } from '../store/audioSettingsStore';

const REASON_LABEL: Record<string, string> = {
  silence: 'silent',
  low_confidence: 'low confidence',
  attack_settling: 'attack',
  inconsistent: 'unstable',
  cooldown: 'cooldown',
};

export function StabilityIndicator() {
  const status = useAudioSettingsStore((s) => s.status);

  let label = '—';
  let dot = 'bg-ink-mute';
  let cls = 'border-bg-line bg-bg-raised text-ink-dim';

  switch (status.kind) {
    case 'idle':
      label = 'idle';
      break;
    case 'gated':
      label = 'silent';
      break;
    case 'unstable':
      label = REASON_LABEL[status.reason] ?? 'unstable';
      dot = 'bg-warn';
      cls = 'border-warn/40 bg-warn/10 text-warn';
      break;
    case 'settling':
      label = 'settling';
      dot = 'bg-warn animate-pulse';
      cls = 'border-warn/40 bg-warn/10 text-warn';
      break;
    case 'stable':
      label = 'stable';
      dot = 'bg-ok';
      cls = 'border-ok/40 bg-ok/10 text-ok';
      break;
    case 'locked':
      label = 'locked';
      dot = 'bg-ok';
      cls = 'border-ok/50 bg-ok/15 text-ok';
      break;
  }

  return (
    <div
      className={`inline-flex h-7 items-center gap-1.5 rounded-full border px-2 font-mono text-[10px] uppercase tracking-widest transition-colors ${cls}`}
      title={`Pipeline status: ${label}`}
    >
      <span className={`block h-1.5 w-1.5 rounded-full ${dot}`} />
      {label}
    </div>
  );
}
