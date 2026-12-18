let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function unlockAudio(): void {
  getAudioContext();
}

function playTone(
  ctx: AudioContext,
  frequency: number,
  startTime: number,
  duration: number,
  peakGain: number
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(frequency, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.04);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.05);
}

/**
 * Gentle descending warm chime signaling time to rest your eyes.
 */
export function playBreakStartChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  // Soft Fmaj7-inspired calming intervals (F5 -> C5 -> A4)
  playTone(ctx, 698.46, now, 1.1, 0.12);
  playTone(ctx, 523.25, now + 0.18, 1.25, 0.1);
  playTone(ctx, 440.0, now + 0.36, 1.4, 0.08);
}

/**
 * Gentle ascending two-note chime signaling break is complete.
 */
export function playBreakEndChime(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  // Soft C5 -> G5 gentle lift
  playTone(ctx, 523.25, now, 0.9, 0.1);
  playTone(ctx, 783.99, now + 0.16, 1.1, 0.11);
}
