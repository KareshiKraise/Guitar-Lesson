import type { NoteTone } from '../types';

interface FretboardNoteProps {
  cx: number;
  cy: number;
  label: string;
  tone: NoteTone;
  pulse?: boolean;
  /** Ping animation key — bump to trigger one-shot ring on correct feedback. */
  ping: number | null;
  small?: boolean;
}

interface ToneStyle {
  fill: string;
  stroke: string;
  text: string;
  opacity?: number;
}

const TONE_STYLES: Record<NoteTone, ToneStyle> = {
  idle:           { fill: '#1a2027', stroke: '#2c3540', text: '#9aa4ad', opacity: 0.9 },
  target:         { fill: '#1d2630', stroke: '#3a4a5c', text: '#a9c8e3' },
  completed:      { fill: '#1e3328', stroke: '#7ee2a8', text: '#cbf2dc' },
  detected:       { fill: '#243748', stroke: '#7cc4ff', text: '#e7ecf2' },
  root:           { fill: '#2a2418', stroke: '#ffd27a', text: '#ffd27a' },
  chord:          { fill: '#1a2a36', stroke: '#7cc4ff', text: '#cce4f7' },
  scale:          { fill: '#171c22', stroke: '#3a4a5c', text: '#9aa4ad', opacity: 0.85 },
  characteristic: { fill: '#2a2418', stroke: '#ffd27a', text: '#ffe6b8' },
  'altered-add':  { fill: '#1e3328', stroke: '#7ee2a8', text: '#cbf2dc' },
  'altered-removed': { fill: '#2c1d1d', stroke: '#ff7a7a', text: '#f4b5b5', opacity: 0.7 },
};

export function FretboardNote({
  cx,
  cy,
  label,
  tone,
  pulse = false,
  ping,
  small = false,
}: FretboardNoteProps) {
  const style = TONE_STYLES[tone];
  const r = small ? 8.5 : 11;
  const fontSize = small ? 8 : 10;
  return (
    <g style={{ opacity: style.opacity ?? 1 }} className={pulse ? 'pulse-soft' : undefined}>
      {ping != null && (
        <circle
          key={`ping-${ping}`}
          cx={cx}
          cy={cy}
          r={r}
          fill="none"
          stroke="#7ee2a8"
          strokeWidth={2}
          className="ping-once"
        />
      )}
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill={style.fill}
        stroke={style.stroke}
        strokeWidth={tone === 'root' ? 2 : 1.4}
      />
      <text
        x={cx}
        y={cy + (small ? 2.8 : 3.6)}
        textAnchor="middle"
        fontFamily="JetBrains Mono, monospace"
        fontSize={fontSize}
        fill={style.text}
      >
        {label}
      </text>
    </g>
  );
}
