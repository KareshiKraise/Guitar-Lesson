import { INTERVAL_LIST } from '../../music-theory/intervals';
import { useIntervalStore } from '../../intervals/store';

/**
 * Button bank for the `identify_interval` drill — the user picks the
 * interval they think the highlighted target represents. Buttons are
 * disabled once the drill is done.
 */
export function IdentifyButtons() {
  const drill = useIntervalStore((s) => s.drill);
  const progress = useIntervalStore((s) => s.progress);
  const answer = useIntervalStore((s) => s.answerIdentification);
  const feedback = useIntervalStore((s) => s.feedback);

  if (drill.kind !== 'identify_interval') return null;

  const actualSemitones = drill.targetMidi - drill.rootMidi;

  return (
    <div className="mt-3 rounded-2xl border border-bg-line bg-bg-panel/60 p-3">
      <div className="mb-2 font-mono text-[10px] uppercase tracking-widest text-ink-mute">
        Pick the interval
      </div>
      <div className="flex flex-wrap gap-1.5">
        {INTERVAL_LIST.map((iv) => {
          const isAnswer = iv.semitones === actualSemitones;
          const reveal = progress.done && isAnswer;
          return (
            <button
              key={iv.id}
              disabled={progress.done}
              onClick={() => answer(iv.semitones)}
              className={[
                'flex min-w-[68px] flex-col items-center justify-center rounded-md border px-2 py-2 font-mono text-[11px] transition',
                progress.done
                  ? reveal
                    ? 'border-ok/60 bg-ok/15 text-ok'
                    : 'border-bg-line bg-bg-raised text-ink-mute'
                  : 'border-bg-line bg-bg-raised text-ink-dim hover:border-accent/40 hover:text-accent',
              ].join(' ')}
            >
              <span className="text-[10px] tabular-nums text-ink-mute">
                {iv.semitones}st
              </span>
              <span>{iv.short}</span>
              <span className="text-[10px] text-ink-dim">{iv.label}</span>
            </button>
          );
        })}
      </div>
      {feedback?.kind === 'incorrect' && !progress.done && (
        <div className="mt-2 text-[11px] text-bad">Try again — listen to the distance.</div>
      )}
      {progress.done && (
        <div className="mt-2 text-[11px] text-ok">
          Correct — that interval spans {actualSemitones}{' '}
          {actualSemitones === 1 ? 'semitone' : 'semitones'}.
        </div>
      )}
    </div>
  );
}
