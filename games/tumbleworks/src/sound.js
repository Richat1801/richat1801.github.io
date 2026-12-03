// Tumbleworks sound: tiny synthesized effects through WebAudio, no assets.
// Everything is an oscillator burst, created lazily on the first user gesture.

export function createSound() {
  return { context: null, enabled: true };
}

function ensureContext(sound) {
  if (sound.context) return sound.context;
  try {
    const Ctor = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctor) return null;
    sound.context = new Ctor();
  } catch {
    return null;
  }
  return sound.context;
}

function blip(sound, frequency, duration, type, gainValue, slideTo = null) {
  if (!sound.enabled) return;
  const context = ensureContext(sound);
  if (!context) return;
  if (context.state === 'suspended') void context.resume();
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, context.currentTime);
  if (slideTo !== null) oscillator.frequency.exponentialRampToValueAtTime(slideTo, context.currentTime + duration);
  gain.gain.setValueAtTime(gainValue, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + duration);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + duration);
}

/** A low thud, scaled by impact strength 0..1. */
export function playThud(sound, strength) {
  blip(sound, 90 + strength * 40, 0.14, 'sine', 0.12 + strength * 0.25, 45);
}

/** A short pop when a piece is spawned. */
export function playPop(sound) {
  blip(sound, 420, 0.09, 'triangle', 0.12, 700);
}

/** A two-note chime when a challenge is completed. */
export function playChime(sound) {
  blip(sound, 660, 0.18, 'sine', 0.14);
  window.setTimeout(() => blip(sound, 990, 0.3, 'sine', 0.14), 110);
}

/** A click for toolbar buttons. */
export function playClick(sound) {
  blip(sound, 900, 0.05, 'square', 0.05);
}
