import { midiToFreq } from '../music-theory/notes';

/**
 * Tiny shared synth for click feedback on the keyboard. A single AudioContext
 * is reused; each tone is a transient triangle-wave envelope. The keyboard
 * thus feels musically alive without bringing in a heavy audio framework.
 */
let ctx: AudioContext | null = null;

function getCtx(): AudioContext {
  if (ctx) return ctx;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  ctx = new Ctx({ latencyHint: 'interactive' });
  return ctx;
}

export async function playTone(midi: number, durationMs = 320, gain = 0.18): Promise<void> {
  const c = getCtx();
  if (c.state === 'suspended') {
    try {
      await c.resume();
    } catch {
      /* noop — autoplay policy may block */
    }
  }
  const now = c.currentTime;
  const dur = durationMs / 1000;

  const osc = c.createOscillator();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(midiToFreq(midi), now);

  const env = c.createGain();
  env.gain.setValueAtTime(0, now);
  env.gain.linearRampToValueAtTime(gain, now + 0.005);
  env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  osc.connect(env);
  env.connect(c.destination);
  osc.start(now);
  osc.stop(now + dur + 0.05);
}
