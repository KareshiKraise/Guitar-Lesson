interface MeterProps {
  value: number;
  max?: number;
  width?: number;
  tone?: 'accent' | 'ok' | 'warn' | 'bad';
}

const TONE: Record<NonNullable<MeterProps['tone']>, string> = {
  accent: 'bg-accent',
  ok: 'bg-ok',
  warn: 'bg-warn',
  bad: 'bg-bad',
};

export function Meter({ value, max = 1, width = 80, tone = 'accent' }: MeterProps) {
  const pct = Math.max(0, Math.min(1, value / max)) * 100;
  return (
    <div
      className="h-1.5 overflow-hidden rounded-full bg-bg-line"
      style={{ width }}
      role="meter"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
    >
      <div
        className={`h-full ${TONE[tone]} transition-[width] duration-75 ease-out`}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
