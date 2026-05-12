import { useMemo } from 'react';
import { nameOf, octaveOf, pitchClassOf } from '../../music-theory/notes';
import type { PitchClass } from '../../music-theory/types';
import type { InstrumentRendererProps, NoteTone, VoicingNote } from '../types';
import { buildKeyboardLayout } from './geometry';
import { KeyboardKey } from './KeyboardKey';
import { playTone } from '../../audio/synth';

export function KeyboardRenderer({
  voicing,
  rootPitchClass = null,
  targetPitchClasses,
  completedMidis,
  detectedMidi = null,
  feedback = null,
  onUserPlay,
  compact = false,
}: InstrumentRendererProps) {
  const layout = useMemo(
    () =>
      buildKeyboardLayout({
        whiteWidth: compact ? 22 : 30,
        whiteHeight: compact ? 110 : 140,
        blackWidth: compact ? 14 : 19,
        blackHeight: compact ? 70 : 88,
      }),
    [compact],
  );

  // See GuitarRenderer for shape — a pitch class can hold multiple voicings,
  // one per specific MIDI plus an optional fallback.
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

  const padX = 16;
  const padTop = 14;
  const padBottom = 22;
  const labelStripHeight = 14;
  const totalWidth = layout.width + padX * 2;
  const totalHeight = layout.height + padTop + padBottom + labelStripHeight;

  const handleClick = (midi: number) => {
    if (onUserPlay) onUserPlay(midi);
    // Play a soft tone so click is musically present.
    void playTone(midi, 320);
  };

  // Pre-compute octave label positions: place "C{n}" under each C key.
  const octaveLabels = layout.keys
    .filter((k) => !k.isBlack && pitchClassOf(k.midi) === 0)
    .map((k) => ({
      x: k.x + k.width / 2 + padX,
      label: `C${octaveOf(k.midi)}`,
    }));

  return (
    <div className="w-full overflow-x-auto rounded-2xl border border-bg-line bg-bg-panel p-2 shadow-inner">
      <svg
        viewBox={`0 0 ${totalWidth} ${totalHeight}`}
        className="block w-full select-none"
        style={{ minWidth: compact ? 600 : 760, maxWidth: '100%' }}
        role="img"
        aria-label="Piano keyboard"
      >
        <g transform={`translate(${padX}, ${padTop})`}>
          {/* White keys first */}
          {layout.keys
            .filter((k) => !k.isBlack)
            .map((k) => {
              const cell = computeCell(k.midi, voicingByPc, targetSet, completedMidis, detectedMidi, rootPitchClass);
              return (
                <KeyboardKey
                  key={`w-${k.midi}`}
                  layout={k}
                  tone={cell.tone}
                  label={cell.label}
                  ping={
                    feedback != null && feedback.midi === k.midi && feedback.kind === 'correct'
                      ? feedback.tick
                      : null
                  }
                  onPlay={onUserPlay ? handleClick : undefined}
                />
              );
            })}
          {/* Black keys overlay */}
          {layout.keys
            .filter((k) => k.isBlack)
            .map((k) => {
              const cell = computeCell(k.midi, voicingByPc, targetSet, completedMidis, detectedMidi, rootPitchClass);
              return (
                <KeyboardKey
                  key={`b-${k.midi}`}
                  layout={k}
                  tone={cell.tone}
                  label={cell.label}
                  ping={
                    feedback != null && feedback.midi === k.midi && feedback.kind === 'correct'
                      ? feedback.tick
                      : null
                  }
                  onPlay={onUserPlay ? handleClick : undefined}
                />
              );
            })}
        </g>

        {/* Octave markers */}
        <g>
          {octaveLabels.map((o, i) => (
            <text
              key={i}
              x={o.x}
              y={padTop + layout.height + 14}
              textAnchor="middle"
              fontFamily="JetBrains Mono, monospace"
              fontSize={10}
              className="fill-ink-mute"
            >
              {o.label}
            </text>
          ))}
        </g>
      </svg>
    </div>
  );
}

function pickVoicing(list: VoicingNote[], midi: number): VoicingNote | undefined {
  let fallback: VoicingNote | undefined;
  for (const x of list) {
    if (x.midi === midi) return x;
    if (x.midi == null) fallback = x;
  }
  return fallback;
}

function computeCell(
  midi: number,
  voicingByPc: Map<PitchClass, VoicingNote[]> | null,
  targetSet: Set<PitchClass>,
  completedMidis: Set<number> | undefined,
  detectedMidi: number | null,
  rootPitchClass: PitchClass | null,
): { tone: NoteTone; label: string | null } {
  const pc = pitchClassOf(midi);
  let tone: NoteTone = 'idle';
  let label: string | null = null;

  const list = voicingByPc?.get(pc);
  // See GuitarRenderer — midi-specific wins; otherwise last midi-undefined.
  const v = list ? pickVoicing(list, midi) : undefined;
  if (v) {
    tone = v.tone;
    label = v.label ?? nameOf(pc);
  }
  if (targetSet.has(pc)) tone = 'target';
  if (completedMidis?.has(midi)) tone = 'completed';
  if (detectedMidi != null && midi === detectedMidi) tone = 'detected';
  if (
    rootPitchClass != null &&
    pc === rootPitchClass &&
    (tone === 'idle' || tone === 'scale' || tone === 'chord')
  ) {
    tone = 'root';
    label = v?.label ?? nameOf(pc);
  }

  // Show labels for ALL non-idle keys when a voicing is active, plus on
  // the live-detected key. Labels otherwise stay hidden — keys read clean.
  if (label == null && tone !== 'idle') {
    label = nameOf(pc);
  }
  return { tone, label };
}
