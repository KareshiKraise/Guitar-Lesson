import { useEffect, useRef } from 'react';
import { rms, type MicrophoneSession } from '../audio/microphone';
import { PitchEstimator } from '../pitch-detection/detector';
import { StabilizationPipeline } from '../audio/pipeline';
import { useAppStore } from '../store/appStore';
import { useAudioSettingsStore } from '../store/audioSettingsStore';
import { useExpectedPitchClasses } from './useExpectedPitchClasses';
import { useIntervalStore } from '../intervals/store';
import { useCagedStore } from '../caged/store';

/**
 * Drives the pitch-detection rAF loop while a microphone session is open.
 * Per frame:
 *   1. Read time-domain buffer + RMS.
 *   2. Run pitchy (raw reading).
 *   3. Feed into the stabilization pipeline (gate / smooth / lock).
 *   4. Push the pipeline's display reading + status to stores; on a freshly
 *      accepted note, dispatch to the exercise validator.
 */
export function usePitchDetection(session: MicrophoneSession | null) {
  const rafRef = useRef<number | null>(null);
  const pipelineRef = useRef<StabilizationPipeline | null>(null);
  const expectedPitchClasses = useExpectedPitchClasses();
  const expectedRef = useRef(expectedPitchClasses);
  expectedRef.current = expectedPitchClasses;

  // Keep pipeline settings in sync with the store (without resetting the loop).
  useEffect(() => {
    const sync = (s: ReturnType<typeof useAudioSettingsStore.getState>) => {
      pipelineRef.current?.setSettings(s.settings);
      // Push band-pass changes into the audio graph too.
      const sess = sessionRef.current;
      if (sess) {
        sess.setBandPass(s.settings.bandPass.enabled, s.settings.bandPass.low, s.settings.bandPass.high);
      }
    };
    sync(useAudioSettingsStore.getState());
    return useAudioSettingsStore.subscribe(sync);
  }, []);

  const sessionRef = useRef<MicrophoneSession | null>(null);
  sessionRef.current = session;

  useEffect(() => {
    if (!session) return;

    const initialSettings = useAudioSettingsStore.getState().settings;
    const estimator = new PitchEstimator(session.analyser.fftSize);
    const pipeline = new StabilizationPipeline(initialSettings);
    pipelineRef.current = pipeline;

    // Apply initial band-pass to the freshly-opened mic session.
    session.setBandPass(initialSettings.bandPass.enabled, initialSettings.bandPass.low, initialSettings.bandPass.high);

    const sampleRate = session.context.sampleRate;
    const appStore = useAppStore;
    const audioStore = useAudioSettingsStore;

    const tick = () => {
      const buf = session.read();
      const level = rms(buf);
      const rawReading = estimator.detect(buf, sampleRate);
      const nowMs = performance.now();

      const result = pipeline.process({
        level,
        rawReading,
        nowMs,
        expectedPitchClasses: expectedRef.current,
      });

      audioStore.getState().setStatus(result.status);
      // Push the best display reading into appStore for the existing UI bits.
      const a = appStore.getState();
      a.setLevel(level);
      // setReading also bumps confidence; pass null when nothing to show.
      a.setReading(result.display ?? null);

      if (result.accepted) {
        const a = appStore.getState();
        if (a.mode === 'intervals') {
          useIntervalStore.getState().registerPlayedReading(result.accepted);
        } else if (a.mode === 'caged') {
          useCagedStore.getState().registerPlayedReading(result.accepted);
        } else {
          a.registerPlayedNote(result.accepted);
        }
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      pipeline.reset();
      pipelineRef.current = null;
      audioStore.getState().setStatus({ kind: 'idle' });
    };
  }, [session]);
}
