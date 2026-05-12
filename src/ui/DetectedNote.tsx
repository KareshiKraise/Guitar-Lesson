import { useAppStore } from '../store/appStore';

export function DetectedNote() {
  const reading = useAppStore((s) => s.lastReading);
  const feedback = useAppStore((s) => s.feedback);

  const note = reading?.note;
  const cents = reading?.cents ?? 0;
  const tuningPct = Math.max(-50, Math.min(50, cents)) / 50; // -1..1
  const inTune = Math.abs(cents) < 6;

  const feedbackTone =
    feedback?.kind === 'correct'
      ? 'text-ok'
      : feedback?.kind === 'incorrect'
        ? 'text-bad'
        : feedback?.kind === 'redundant'
          ? 'text-ink-dim'
          : 'text-ink';

  return (
    <div className="flex items-center gap-5">
      <div>
        <div className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">
          Detected
        </div>
        <div className="flex items-baseline gap-2">
          <span
            key={feedback?.tick ?? 'idle'}
            className={`font-mono text-3xl font-medium tabular-nums transition-colors duration-200 ${feedbackTone}`}
          >
            {note ? `${note.name}` : '—'}
          </span>
          <span className="font-mono text-base text-ink-mute">
            {note ? note.octave : ''}
          </span>
          <span className="font-mono text-xs text-ink-mute">
            {reading ? `${reading.freq.toFixed(1)} Hz` : ''}
          </span>
        </div>
      </div>
      <TuningStrip pct={tuningPct} active={!!reading} inTune={inTune} cents={cents} />
    </div>
  );
}

function TuningStrip({ pct, active, inTune, cents }: { pct: number; active: boolean; inTune: boolean; cents: number }) {
  // 80px wide strip, marker at center.
  const w = 120;
  const markerX = w / 2 + (pct * w) / 2;
  return (
    <div className="flex flex-col items-center gap-1">
      <div className="relative h-2 rounded-full bg-bg-line" style={{ width: w }}>
        <div
          className="absolute top-0 h-2 w-px bg-ink-mute"
          style={{ left: w / 2 }}
          aria-hidden
        />
        {active && (
          <div
            className={`absolute -top-0.5 h-3 w-1 rounded-full transition-[left] duration-100 ${inTune ? 'bg-ok' : 'bg-warn'}`}
            style={{ left: markerX - 2 }}
          />
        )}
      </div>
      <span className="font-mono text-[10px] text-ink-mute tabular-nums">
        {active ? `${cents > 0 ? '+' : ''}${cents.toFixed(0)} cents` : '—'}
      </span>
    </div>
  );
}
