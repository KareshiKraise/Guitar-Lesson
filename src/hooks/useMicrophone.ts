import { useCallback, useEffect, useRef, useState } from 'react';
import { openMicrophone, type MicrophoneSession } from '../audio/microphone';
import { useAppStore } from '../store/appStore';

interface UseMicrophoneResult {
  session: MicrophoneSession | null;
  start: () => Promise<void>;
  stop: () => Promise<void>;
}

export function useMicrophone(): UseMicrophoneResult {
  const sessionRef = useRef<MicrophoneSession | null>(null);
  const [session, setSession] = useState<MicrophoneSession | null>(null);
  const setMicStatus = useAppStore((s) => s.setMicStatus);

  const start = useCallback(async () => {
    if (sessionRef.current) return;
    setMicStatus('requesting');
    try {
      const s = await openMicrophone({ fftSize: 2048, raw: true });
      sessionRef.current = s;
      setSession(s);
      setMicStatus('on');
    } catch (err) {
      const e = err as DOMException;
      const denied = e?.name === 'NotAllowedError' || e?.name === 'PermissionDeniedError';
      setMicStatus(denied ? 'denied' : 'error', e?.message ?? String(err));
    }
  }, [setMicStatus]);

  const stop = useCallback(async () => {
    const s = sessionRef.current;
    sessionRef.current = null;
    setSession(null);
    setMicStatus('idle');
    if (s) await s.close();
  }, [setMicStatus]);

  useEffect(() => {
    return () => {
      const s = sessionRef.current;
      sessionRef.current = null;
      if (s) void s.close();
    };
  }, []);

  return { session, start, stop };
}
