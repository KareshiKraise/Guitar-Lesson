import { CHORDS } from '../../music-theory/chords';
import { nameOf } from '../../music-theory/notes';
import {
  SCALES,
  characteristicPitchClasses,
  pitchesFor,
} from '../../music-theory/scales';
import { defaultIntervalName } from '../../music-theory/intervalRoles';
import { useExploreStore } from '../../explore/store';

export function BottomPanel() {
  const view = useExploreStore((s) => s.view);
  if (view === 'scale') return <ScaleBottom />;
  if (view === 'chord') return <ChordBottom />;
  return <CompareBottom />;
}

function Row({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline gap-3">
      <span className="font-mono text-[10px] uppercase tracking-widest text-ink-mute">
        {title}
      </span>
      <span className="text-xs text-ink">{children}</span>
    </div>
  );
}

function ScaleBottom() {
  const { rootPc, scaleId } = useExploreStore((s) => s.scale);
  const scale = SCALES[scaleId];
  if (!scale) return null;
  const pitches = pitchesFor(scale, rootPc);
  const chars = characteristicPitchClasses(scale, rootPc);

  // Step intervals between adjacent scale tones (W/H pattern).
  const steps: number[] = [];
  for (let i = 0; i < scale.intervals.length; i++) {
    const next = scale.intervals[(i + 1) % scale.intervals.length] + (i + 1 >= scale.intervals.length ? 12 : 0);
    steps.push(next - scale.intervals[i]);
  }

  return (
    <div className="flex flex-col gap-1">
      <Row title="Scale">
        <span className="text-ink">{nameOf(rootPc)} {scale.name}</span>
        {' · '}
        <span className="text-ink-dim">{pitches.map((p) => nameOf(p)).join(' ')}</span>
      </Row>
      <Row title="Steps">
        <span className="font-mono text-ink-dim">
          {steps.map((s) => (s === 1 ? 'H' : s === 2 ? 'W' : s === 3 ? 'W+H' : `${s}`)).join(' · ')}
        </span>
      </Row>
      {chars.length > 0 && (
        <Row title="Color tone">
          <span className="text-warn">
            {chars.map((pc) => nameOf(pc)).join(', ')} — defines this scale&apos;s flavor
          </span>
        </Row>
      )}
    </div>
  );
}

function ChordBottom() {
  const { rootPc, chordId } = useExploreStore((s) => s.chord);
  const chord = CHORDS[chordId];
  if (!chord) return null;
  const pitches = chord.tones.map(
    (t) => (((rootPc + t.semitones) % 12) + 12) % 12,
  );
  const intervalNames = chord.tones.map((t) => t.name || defaultIntervalName(t.semitones));

  return (
    <div className="flex flex-col gap-1">
      <Row title="Chord">
        <span className="text-ink">
          {nameOf(rootPc)}
          {chord.symbol === '' ? ' major' : chord.symbol}
        </span>
        {' · '}
        <span className="text-ink-dim">{pitches.map((p) => nameOf(p as 0)).join(' ')}</span>
      </Row>
      <Row title="Stack">
        <span className="text-ink-dim">{intervalNames.join(' + ')}</span>
      </Row>
    </div>
  );
}

function CompareBottom() {
  const cmp = useExploreStore((s) => s.compare);
  const a = SCALES[cmp.a.scaleId];
  const b = SCALES[cmp.b.scaleId];
  if (!a || !b) return null;
  return (
    <div className="flex flex-col gap-1">
      <Row title="A">
        <span className="text-bad">
          {nameOf(cmp.a.rootPc)} {a.name}
        </span>
        {' · '}
        <span className="text-ink-dim">
          {pitchesFor(a, cmp.a.rootPc).map((p) => nameOf(p)).join(' ')}
        </span>
      </Row>
      <Row title="B">
        <span className="text-ok">
          {nameOf(cmp.b.rootPc)} {b.name}
        </span>
        {' · '}
        <span className="text-ink-dim">
          {pitchesFor(b, cmp.b.rootPc).map((p) => nameOf(p)).join(' ')}
        </span>
      </Row>
    </div>
  );
}
