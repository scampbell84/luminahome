/**
 * Zero-dependency Web Audio API sound synthesizer
 * Produces crisp, harmonious chimes, fanfare, and feedback sounds without external audio assets.
 * Works seamlessly offline and on Raspberry Pi hardware.
 */

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

/**
 * Pleasant sparkling star award chime (ascending major chord triad: C5, E5, G5, C6)
 */
export function playStarChime() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [
      { freq: 523.25, time: 0.00, dur: 0.35, gain: 0.22 }, // C5
      { freq: 659.25, time: 0.08, dur: 0.40, gain: 0.25 }, // E5
      { freq: 783.99, time: 0.16, dur: 0.45, gain: 0.28 }, // G5
      { freq: 1046.50, time: 0.24, dur: 0.65, gain: 0.30 }, // C6 (sparkling high bell)
    ];

    notes.forEach(({ freq, time, dur, gain }) => {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + time);

      // Subtle vibrato / shimmer
      gainNode.gain.setValueAtTime(0.001, now + time);
      gainNode.gain.exponentialRampToValueAtTime(gain, now + time + 0.02);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + time + dur);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc.start(now + time);
      osc.stop(now + time + dur + 0.05);
    });
  } catch (err) {
    // Gracefully ignore audio failures (e.g. autoplay browser restrictions)
  }
}

/**
 * Celebratory fanfare when redeeming an item from the Reward Shop
 */
export function playRedeemFanfare() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [
      { freq: 523.25, time: 0.00, dur: 0.15 }, // C5
      { freq: 659.25, time: 0.12, dur: 0.15 }, // E5
      { freq: 783.99, time: 0.24, dur: 0.18 }, // G5
      { freq: 1046.50, time: 0.38, dur: 0.50 }, // C6
      { freq: 1318.51, time: 0.48, dur: 0.70 }, // E6
    ];

    notes.forEach(({ freq, time, dur }) => {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + time);

      gainNode.gain.setValueAtTime(0.001, now + time);
      gainNode.gain.exponentialRampToValueAtTime(0.28, now + time + 0.02);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + time + dur);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc.start(now + time);
      osc.stop(now + time + dur + 0.05);
    });
  } catch (err) {
    // Ignore
  }
}

/**
 * Subtle soft pop when removing / refunding an accidental star
 */
export function playRemovePop() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.08);

    gainNode.gain.setValueAtTime(0.18, now);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);

    osc.connect(gainNode);
    gainNode.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.1);
  } catch (err) {
    // Ignore
  }
}

/**
 * Gentle error / denial buzz (e.g. incorrect parent PIN)
 */
export function playErrorBuzzer() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.setValueAtTime(130, now + 0.1);

    gainNode.gain.setValueAtTime(0.2, now);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + 0.25);

    osc.connect(gainNode);
    gainNode.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.26);
  } catch (err) {
    // Ignore
  }
}

/**
 * Magical sleigh-bell / glockenspiel arpeggio when opening an Advent Calendar door
 */
export function playAdventDoorOpenChime() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [
      { freq: 659.25, time: 0.00, dur: 0.35, gain: 0.20 }, // E5
      { freq: 783.99, time: 0.08, dur: 0.35, gain: 0.22 }, // G5
      { freq: 987.77, time: 0.16, dur: 0.40, gain: 0.24 }, // B5
      { freq: 1318.51, time: 0.24, dur: 0.55, gain: 0.26 }, // E6
      { freq: 1567.98, time: 0.34, dur: 0.70, gain: 0.24 }, // G6
    ];

    notes.forEach(({ freq, time, dur, gain }) => {
      const osc = ctx.createOscillator();
      const harmonic = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc.type = 'sine';
      harmonic.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + time);
      harmonic.frequency.setValueAtTime(freq * 2, now + time);

      gainNode.gain.setValueAtTime(0.001, now + time);
      gainNode.gain.exponentialRampToValueAtTime(gain, now + time + 0.015);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + time + dur);

      const harmonicGain = ctx.createGain();
      harmonicGain.gain.setValueAtTime(0.25, now + time);

      osc.connect(gainNode);
      harmonic.connect(harmonicGain);
      harmonicGain.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc.start(now + time);
      harmonic.start(now + time);
      osc.stop(now + time + dur + 0.05);
      harmonic.stop(now + time + dur + 0.05);
    });
  } catch {
    // Ignore audio errors
  }
}

/**
 * Playful double wooden door knock when tapping a locked future Advent door
 */
export function playAdventKnockSound() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    [0, 0.13].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(195, now + offset);
      osc.frequency.exponentialRampToValueAtTime(95, now + offset + 0.06);

      gainNode.gain.setValueAtTime(0.22, now + offset);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.075);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc.start(now + offset);
      osc.stop(now + offset + 0.09);
    });
  } catch {
    // Ignore audio errors
  }
}

/**
 * Soft sparkling chime when revealing a joke punchline, riddle answer, or correct trivia
 */
export function playAdventRevealSparkle() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const notes = [
      { freq: 880.0, time: 0.00, dur: 0.22, gain: 0.16 },   // A5
      { freq: 1174.66, time: 0.07, dur: 0.30, gain: 0.18 }, // D6
      { freq: 1760.0, time: 0.14, dur: 0.45, gain: 0.18 },  // A6
    ];

    notes.forEach(({ freq, time, dur, gain }) => {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + time);

      gainNode.gain.setValueAtTime(0.001, now + time);
      gainNode.gain.exponentialRampToValueAtTime(gain, now + time + 0.015);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + time + dur);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc.start(now + time);
      osc.stop(now + time + dur + 0.04);
    });
  } catch {
    // Ignore audio errors
  }
}

