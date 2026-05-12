import { useExploreStore } from '../../explore/store';
import { ChordPicker } from './ChordPicker';
import { DisplayModeToggle } from './DisplayModeToggle';
import { RootPicker } from './RootPicker';
import { ScalePicker } from './ScalePicker';
import { ViewTabs } from './ViewTabs';

export function ExploreToolbar() {
  const view = useExploreStore((s) => s.view);
  const setView = useExploreStore((s) => s.setView);
  const displayMode = useExploreStore((s) => s.displayMode);
  const setDisplayMode = useExploreStore((s) => s.setDisplayMode);
  const scale = useExploreStore((s) => s.scale);
  const chord = useExploreStore((s) => s.chord);
  const setRoot = useExploreStore((s) => s.setRoot);
  const setScaleId = useExploreStore((s) => s.setScaleId);
  const setChordId = useExploreStore((s) => s.setChordId);

  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-bg-line bg-bg-panel/60 px-5 py-2.5">
      <ViewTabs value={view} onChange={setView} />

      {view === 'scale' && (
        <>
          <RootPicker selected={scale.rootPc} onChange={setRoot} />
          <ScalePicker selected={scale.scaleId} onChange={setScaleId} />
        </>
      )}

      {view === 'chord' && (
        <>
          <RootPicker selected={chord.rootPc} onChange={setRoot} />
          <ChordPicker selected={chord.chordId} onChange={setChordId} />
        </>
      )}

      {view === 'compare' && <CompareControls />}

      <div className="ml-auto">
        <DisplayModeToggle value={displayMode} onChange={setDisplayMode} />
      </div>
    </div>
  );
}

function CompareControls() {
  const cmp = useExploreStore((s) => s.compare);
  const setA = useExploreStore((s) => s.setCompareA);
  const setB = useExploreStore((s) => s.setCompareB);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div className="flex items-center gap-2 rounded-md border border-bad/20 bg-bad/5 px-2 py-1">
        <span className="font-mono text-[10px] uppercase tracking-widest text-bad">A</span>
        <RootPicker
          size="sm"
          selected={cmp.a.rootPc}
          onChange={(pc) => setA({ ...cmp.a, rootPc: pc })}
        />
        <ScalePicker
          label=""
          selected={cmp.a.scaleId}
          onChange={(id) => setA({ ...cmp.a, scaleId: id })}
        />
      </div>
      <div className="flex items-center gap-2 rounded-md border border-ok/20 bg-ok/5 px-2 py-1">
        <span className="font-mono text-[10px] uppercase tracking-widest text-ok">B</span>
        <RootPicker
          size="sm"
          selected={cmp.b.rootPc}
          onChange={(pc) => setB({ ...cmp.b, rootPc: pc })}
        />
        <ScalePicker
          label=""
          selected={cmp.b.scaleId}
          onChange={(id) => setB({ ...cmp.b, scaleId: id })}
        />
      </div>
    </div>
  );
}
