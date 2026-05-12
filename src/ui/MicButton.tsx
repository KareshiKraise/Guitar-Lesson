import type { MicStatus } from '../store/appStore';

interface MicButtonProps {
  status: MicStatus;
  onStart: () => void;
  onStop: () => void;
}

const LABEL: Record<MicStatus, string> = {
  idle: 'Mic off',
  requesting: 'Connecting…',
  on: 'Mic on',
  denied: 'Mic blocked',
  error: 'Mic error',
};

const TITLE: Record<MicStatus, string> = {
  idle: 'Click to enable microphone',
  requesting: 'Requesting microphone access…',
  on: 'Click to disable microphone',
  denied: 'Browser blocked microphone access',
  error: 'Microphone error — try again',
};

export function MicButton({ status, onStart, onStop }: MicButtonProps) {
  const isOn = status === 'on';
  const isBusy = status === 'requesting';
  const isError = status === 'denied' || status === 'error';
  const onClick = isOn ? onStop : onStart;

  return (
    <button
      onClick={onClick}
      disabled={isBusy}
      title={TITLE[status]}
      aria-label={LABEL[status]}
      aria-pressed={isOn}
      className={[
        'group inline-flex items-center gap-2 rounded-full border px-2.5 py-1 text-xs font-medium transition',
        isOn
          ? 'border-ok/50 bg-ok/10 text-ok hover:bg-ok/15'
          : isError
            ? 'border-bad/40 bg-bad/10 text-bad hover:bg-bad/15'
            : 'border-bg-line bg-bg-raised text-ink-dim hover:border-accent/40 hover:text-accent',
        isBusy ? 'cursor-wait opacity-70' : '',
      ].join(' ')}
    >
      <Switch on={isOn} pulsing={isBusy} disabled={isError} />
      <span className="font-mono text-[11px] uppercase tracking-widest">
        {LABEL[status]}
      </span>
    </button>
  );
}

function Switch({
  on,
  pulsing,
  disabled,
}: {
  on: boolean;
  pulsing?: boolean;
  disabled?: boolean;
}) {
  // Tiny iOS-style toggle: track + sliding knob.
  return (
    <span
      className={[
        'relative inline-block h-3.5 w-7 shrink-0 rounded-full border transition-colors',
        on
          ? 'border-ok/60 bg-ok/30'
          : disabled
            ? 'border-bad/40 bg-bad/15'
            : 'border-bg-line bg-bg-line',
        pulsing ? 'animate-pulse' : '',
      ].join(' ')}
    >
      <span
        className={[
          'absolute top-[1px] h-2.5 w-2.5 rounded-full transition-[left,background-color] duration-150',
          on ? 'left-[15px] bg-ok' : disabled ? 'left-[1px] bg-bad' : 'left-[1px] bg-ink-mute',
        ].join(' ')}
      />
    </span>
  );
}
