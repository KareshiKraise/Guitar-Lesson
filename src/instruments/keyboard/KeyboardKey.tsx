import type { NoteTone } from '../types';
import type { KeyLayout } from './geometry';

interface ToneStyle {
  /** Marker dot color for the bottom of the key. */
  marker: string;
  /** Optional tinted overlay above the base key fill. */
  overlay?: string;
  /** Label text color. */
  text: string;
  /** Whether to show a pulsing animation. */
  pulse?: boolean;
}

const WHITE_TONES: Record<Exclude<NoteTone, 'idle'>, ToneStyle> = {
  target:           { marker: '#7cc4ff', overlay: 'rgba(124,196,255,0.10)', text: '#1a2027' },
  completed:        { marker: '#4cb583', overlay: 'rgba(126,226,168,0.20)', text: '#1a2027' },
  detected:         { marker: '#7cc4ff', overlay: 'rgba(124,196,255,0.32)', text: '#1a2027' },
  root:             { marker: '#d2962e', overlay: 'rgba(255,210,122,0.22)', text: '#1a2027' },
  chord:            { marker: '#5aa6e8', overlay: 'rgba(124,196,255,0.16)', text: '#1a2027' },
  scale:            { marker: '#586471', overlay: 'rgba(154,164,173,0.10)', text: '#1a2027' },
  characteristic:   { marker: '#d2962e', overlay: 'rgba(255,210,122,0.16)', text: '#1a2027', pulse: true },
  'altered-add':    { marker: '#4cb583', overlay: 'rgba(126,226,168,0.22)', text: '#1a2027' },
  'altered-removed':{ marker: '#c75e5e', overlay: 'rgba(255,122,122,0.18)', text: '#7d3838' },
};

const BLACK_TONES: Record<Exclude<NoteTone, 'idle'>, ToneStyle> = {
  target:           { marker: '#7cc4ff', overlay: 'rgba(124,196,255,0.18)', text: '#e7ecf2' },
  completed:        { marker: '#7ee2a8', overlay: 'rgba(126,226,168,0.30)', text: '#cbf2dc' },
  detected:         { marker: '#7cc4ff', overlay: 'rgba(124,196,255,0.40)', text: '#e7ecf2' },
  root:             { marker: '#ffd27a', overlay: 'rgba(255,210,122,0.30)', text: '#ffd27a' },
  chord:            { marker: '#7cc4ff', overlay: 'rgba(124,196,255,0.22)', text: '#cce4f7' },
  scale:            { marker: '#9aa4ad', overlay: 'rgba(154,164,173,0.14)', text: '#9aa4ad' },
  characteristic:   { marker: '#ffd27a', overlay: 'rgba(255,210,122,0.20)', text: '#ffe6b8', pulse: true },
  'altered-add':    { marker: '#7ee2a8', overlay: 'rgba(126,226,168,0.26)', text: '#cbf2dc' },
  'altered-removed':{ marker: '#ff7a7a', overlay: 'rgba(255,122,122,0.22)', text: '#f4b5b5' },
};

interface KeyboardKeyProps {
  layout: KeyLayout;
  tone: NoteTone;
  label: string | null;
  /** Bumped to trigger a one-shot ping ring. */
  ping: number | null;
  onPlay?: (midi: number) => void;
}

export function KeyboardKey({ layout, tone, label, ping, onPlay }: KeyboardKeyProps) {
  const { x, midi, width, height, isBlack } = layout;
  const baseFill = isBlack ? '#14181d' : '#ebeef2';
  const baseStroke = isBlack ? '#0a0d10' : '#c0c4ca';
  const idleText = isBlack ? '#6a7480' : '#5e6770';

  const style = tone !== 'idle'
    ? (isBlack ? BLACK_TONES[tone] : WHITE_TONES[tone])
    : null;
  const text = style?.text ?? idleText;

  const labelY = isBlack ? height - 14 : height - 18;
  const markerY = height - 6;

  return (
    <g
      onClick={onPlay ? () => onPlay(midi) : undefined}
      style={{ cursor: onPlay ? 'pointer' : 'default' }}
      className={style?.pulse ? 'pulse-soft' : undefined}
    >
      <rect
        x={x}
        y={0}
        width={width}
        height={height}
        rx={isBlack ? 2 : 3}
        fill={baseFill}
        stroke={baseStroke}
        strokeWidth={1}
      />
      {style?.overlay && (
        <rect
          x={x}
          y={0}
          width={width}
          height={height}
          rx={isBlack ? 2 : 3}
          fill={style.overlay}
          pointerEvents="none"
        />
      )}
      {style && (
        <circle
          cx={x + width / 2}
          cy={markerY}
          r={isBlack ? 2.6 : 3.4}
          fill={style.marker}
          pointerEvents="none"
        />
      )}
      {ping != null && (
        <circle
          key={`ping-${ping}`}
          cx={x + width / 2}
          cy={markerY}
          r={isBlack ? 2.6 : 3.4}
          fill="none"
          stroke="#7ee2a8"
          strokeWidth={2}
          className="ping-once"
          pointerEvents="none"
        />
      )}
      {label && (
        <text
          x={x + width / 2}
          y={labelY}
          textAnchor="middle"
          fontFamily="JetBrains Mono, monospace"
          fontSize={isBlack ? 8 : 9}
          fill={text}
          pointerEvents="none"
        >
          {label}
        </text>
      )}
    </g>
  );
}
