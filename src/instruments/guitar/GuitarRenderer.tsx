import { useMemo } from 'react';
import { nameOf, pitchClassOf } from '../../music-theory/notes';
import type { PitchClass } from '../../music-theory/types';
import type { InstrumentRendererProps, NoteTone, VoicingNote } from '../types';
import {
  DEFAULT_FRET_COUNT,
  DOUBLE_INLAY_FRETS,
  INLAY_FRETS,
  STANDARD_TUNING,
  type Tuning,
} from './geometry';
import { TUNINGS } from './tunings';
import { FretboardNote } from './FretboardNote';
import { useAppStore } from '../../store/appStore';

interface GuitarRendererProps extends InstrumentRendererProps {
  tuning?: Tuning;
  fretCount?: number;
}

const STRING_GAUGE = [3.4, 3.0, 2.6, 2.2, 1.8, 1.4];
const STRING_COLORS = ['#cdd1d6', '#cdd1d6', '#cdd1d6', '#d6dade', '#d6dade', '#dee2e6'];

function pickVoicing(list: VoicingNote[], midi: number): VoicingNote | undefined {
  let fallback: VoicingNote | undefined;
  for (const x of list) {
    if (x.midi === midi) return x;
    if (x.midi == null) fallback = x;
  }
  return fallback;
}

export function GuitarRenderer({
  tuning,
  fretCount = DEFAULT_FRET_COUNT,
  voicing,
  rootPitchClass = null,
  targetPitchClasses,
  completedMidis,
  detectedMidi = null,
  feedback = null,
  compact = false,
}: GuitarRendererProps) {
  // If no tuning is provided, follow the user's selection in the store.
  const storeTuning = useAppStore((s) => TUNINGS[s.guitarTuningId] ?? STANDARD_TUNING);
  const activeTuning = tuning ?? storeTuning;
  const numStrings = activeTuning.strings.length;

  const padTop = compact ? 16 : 24;
  const padBottom = compact ? 18 : 28;
  const padLeft = 48;
  const padRight = 16;
  const stringSpacing = compact ? 22 : 30;
  const fretWidth = compact ? 44 : 56;

  const boardHeight = (numStrings - 1) * stringSpacing;
  const boardWidth = fretCount * fretWidth;
  const totalWidth = boardWidth + padLeft + padRight;
  const totalHeight = boardHeight + padTop + padBottom;

  const yForString = (s: number) => padTop + (numStrings - 1 - s) * stringSpacing;
  const xForFret = (f: number) => padLeft + f * fretWidth - fretWidth / 2;
  const xAtFretLine = (f: number) => padLeft + f * fretWidth;

  // A pitch class may have multiple voicings — one keyed to a specific MIDI
  // and a generic fallback. Voicings with `midi` set take precedence on
  // that exact MIDI; voicings without `midi` apply to every other position
  // of the same pitch class.
  const voicingByPc = useMemo(() => {
    if (!voicing) return null;
    const m = new Map<PitchClass, VoicingNote[]>();
    for (const v of voicing) {
      const list = m.get(v.pitchClass);
      if (list) list.push(v);
      else m.set(v.pitchClass, [v]);
    }
    return m;
  }, [voicing]);

  const targetSet = useMemo(
    () => new Set<PitchClass>(targetPitchClasses ?? []),
    [targetPitchClasses],
  );

  type Cell = {
    key: string;
    cx: number;
    cy: number;
    tone: NoteTone;
    label: string;
    midi: number;
    pulse: boolean;
  };

  const cells: Cell[] = [];

  for (let s = 0; s < numStrings; s++) {
    for (let f = 0; f <= fretCount; f++) {
      const midi = activeTuning.strings[s] + f;
      const pc = pitchClassOf(midi);
      const isTarget = targetSet.has(pc);
      const isCompleted = !!completedMidis?.has(midi);
      const isDetectedExact = detectedMidi != null && midi === detectedMidi;

      let tone: NoteTone = 'idle';
      let label = nameOf(pc);
      let pulse = false;

      const list = voicingByPc?.get(pc);
      // midi-specific voicings take precedence over midi-undefined ones.
      // Among midi-undefined matches, last wins — preserves the layered
      // voicings (e.g. chord-over-scale) that existing builders rely on.
      const v = list ? pickVoicing(list, midi) : undefined;
      if (v) {
        tone = v.tone;
        label = v.label ?? nameOf(pc);
        if (v.tone === 'characteristic') pulse = true;
      }

      // Practice flags override theory voicing.
      if (isTarget) tone = 'target';
      if (isCompleted) tone = 'completed';
      if (isDetectedExact) tone = 'detected';
      if (
        rootPitchClass != null &&
        pc === rootPitchClass &&
        (tone === 'idle' || tone === 'scale' || tone === 'chord')
      ) {
        tone = 'root';
        label = v?.label ?? nameOf(pc);
      }

      // Intervals/Practice can request "show this position even if idle"
      // by providing a voicing-only label. Already handled above.

      if (tone === 'idle') continue;

      cells.push({
        key: `${s}:${f}`,
        cx: f === 0 ? padLeft - 24 : xForFret(f),
        cy: yForString(s),
        tone,
        label,
        midi,
        pulse,
      });
    }
  }

  return (
    <div className="w-full overflow-x-auto rounded-2xl border border-bg-line bg-bg-panel p-2 shadow-inner">
      <svg
        viewBox={`0 0 ${totalWidth} ${totalHeight}`}
        className="block w-full select-none"
        style={{ minWidth: compact ? 600 : 720, maxWidth: '100%' }}
        role="img"
        aria-label="Guitar fretboard"
      >
        <rect
          x={padLeft}
          y={padTop - 8}
          width={boardWidth}
          height={boardHeight + 16}
          rx={6}
          fill="#0e1217"
          stroke="#1f262e"
        />

        {/* Inlays */}
        {Array.from({ length: fretCount }, (_, i) => i + 1).map((f) => {
          if (!INLAY_FRETS.has(f) && !DOUBLE_INLAY_FRETS.has(f)) return null;
          const cx = xForFret(f);
          const r = 4.5;
          if (DOUBLE_INLAY_FRETS.has(f)) {
            return (
              <g key={`inlay-${f}`} fill="#2b333d">
                <circle cx={cx} cy={padTop + boardHeight * 0.32} r={r} />
                <circle cx={cx} cy={padTop + boardHeight * 0.68} r={r} />
              </g>
            );
          }
          return (
            <circle
              key={`inlay-${f}`}
              cx={cx}
              cy={padTop + boardHeight / 2}
              r={r}
              fill="#222a33"
            />
          );
        })}

        {/* Frets */}
        {Array.from({ length: fretCount + 1 }, (_, i) => i).map((f) => {
          const x = xAtFretLine(f);
          const isNut = f === 0;
          return (
            <line
              key={`fret-${f}`}
              x1={x}
              y1={padTop - 4}
              x2={x}
              y2={padTop + boardHeight + 4}
              stroke={isNut ? '#e7ecf2' : '#3a444f'}
              strokeWidth={isNut ? 4 : 1.4}
              strokeLinecap="round"
            />
          );
        })}

        {/* Strings */}
        {Array.from({ length: numStrings }, (_, s) => {
          const y = yForString(s);
          return (
            <line
              key={`string-${s}`}
              x1={padLeft - 30}
              y1={y}
              x2={padLeft + boardWidth}
              y2={y}
              stroke={STRING_COLORS[s]}
              strokeWidth={STRING_GAUGE[s]}
              strokeLinecap="round"
              opacity={0.85}
            />
          );
        })}

        {/* Open-string labels */}
        {Array.from({ length: numStrings }, (_, s) => (
          <text
            key={`label-${s}`}
            x={padLeft - 36}
            y={yForString(s) + 4}
            textAnchor="end"
            className="fill-ink-mute"
            fontFamily="JetBrains Mono, monospace"
            fontSize={11}
            letterSpacing="0.04em"
          >
            {activeTuning.labels[s]}
          </text>
        ))}

        {!compact &&
          Array.from({ length: fretCount + 1 }, (_, f) => (
            <text
              key={`fnum-${f}`}
              x={f === 0 ? padLeft - 24 : xForFret(f)}
              y={padTop + boardHeight + 22}
              textAnchor="middle"
              className="fill-ink-mute"
              fontFamily="JetBrains Mono, monospace"
              fontSize={10}
            >
              {f}
            </text>
          ))}

        {cells.map((c) => (
          <FretboardNote
            key={c.key}
            cx={c.cx}
            cy={c.cy}
            label={c.label}
            tone={c.tone}
            pulse={c.pulse}
            ping={
              feedback != null && feedback.midi === c.midi && feedback.kind === 'correct'
                ? feedback.tick
                : null
            }
            small={compact}
          />
        ))}
      </svg>
    </div>
  );
}
