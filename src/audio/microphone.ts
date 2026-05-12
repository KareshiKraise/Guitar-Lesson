/**
 * Microphone capture + audio graph. Local-only — audio never leaves the
 * AudioContext.
 *
 * Graph:
 *   MediaStreamSource → BiquadFilter (highpass) → BiquadFilter (lowpass) → AnalyserNode
 *
 * The two biquads are always present; when the user disables band-pass
 * filtering they're set to transparent cutoffs (≈DC and Nyquist). This
 * avoids reconnecting nodes at runtime, which would glitch and complicate
 * the analyser's buffer continuity.
 */

export interface MicrophoneSession {
  context: AudioContext;
  source: MediaStreamAudioSourceNode;
  analyser: AnalyserNode;
  buffer: Float32Array;
  read: () => Float32Array;
  close: () => Promise<void>;
  /** Update band-pass cutoffs at runtime. */
  setBandPass: (enabled: boolean, lowHz: number, highHz: number) => void;
}

export interface MicrophoneOptions {
  fftSize?: number;
  /** Disable echo/noise/AGC processing — important for instrument input. */
  raw?: boolean;
  /** Initial band-pass settings. */
  bandPass?: { enabled: boolean; low: number; high: number };
}

export async function openMicrophone(opts: MicrophoneOptions = {}): Promise<MicrophoneSession> {
  const fftSize = opts.fftSize ?? 2048;
  const raw = opts.raw ?? true;
  const bandPass = opts.bandPass ?? { enabled: true, low: 75, high: 1400 };

  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: !raw,
      noiseSuppression: !raw,
      autoGainControl: !raw,
      channelCount: 1,
    },
    video: false,
  });

  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const context = new Ctx({ latencyHint: 'interactive' });
  if (context.state === 'suspended') {
    await context.resume();
  }

  const source = context.createMediaStreamSource(stream);

  const highpass = context.createBiquadFilter();
  highpass.type = 'highpass';
  highpass.Q.value = 0.7;

  const lowpass = context.createBiquadFilter();
  lowpass.type = 'lowpass';
  lowpass.Q.value = 0.7;

  const analyser = context.createAnalyser();
  analyser.fftSize = fftSize;
  analyser.smoothingTimeConstant = 0;

  source.connect(highpass);
  highpass.connect(lowpass);
  lowpass.connect(analyser);

  const buffer = new Float32Array(analyser.fftSize);

  const setBandPass = (enabled: boolean, lowHz: number, highHz: number) => {
    if (enabled) {
      highpass.frequency.setTargetAtTime(lowHz, context.currentTime, 0.01);
      lowpass.frequency.setTargetAtTime(highHz, context.currentTime, 0.01);
    } else {
      // Transparent: HP at near-DC, LP at near-Nyquist.
      highpass.frequency.setTargetAtTime(1, context.currentTime, 0.01);
      lowpass.frequency.setTargetAtTime(context.sampleRate / 2, context.currentTime, 0.01);
    }
  };
  setBandPass(bandPass.enabled, bandPass.low, bandPass.high);

  const read = () => {
    analyser.getFloatTimeDomainData(buffer);
    return buffer;
  };

  const close = async () => {
    try {
      stream.getTracks().forEach((t) => t.stop());
      source.disconnect();
      highpass.disconnect();
      lowpass.disconnect();
      analyser.disconnect();
    } catch {
      /* noop */
    }
    if (context.state !== 'closed') {
      await context.close();
    }
  };

  return { context, source, analyser, buffer, read, close, setBandPass };
}

/** RMS level in [0, 1] for a meter / silence gate. */
export function rms(buffer: Float32Array): number {
  let sum = 0;
  for (let i = 0; i < buffer.length; i++) {
    const v = buffer[i];
    sum += v * v;
  }
  return Math.sqrt(sum / buffer.length);
}
