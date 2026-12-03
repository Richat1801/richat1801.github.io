// Synthesised sound — one clear job: every hit, block, jump and bell is a
// small WebAudio patch, no audio files, nothing loaded over the network.
let ctx = null;
let master = null;
let muted = false;
let musicTimer = null;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return true;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.35;
    master.connect(ctx.destination);
    return true;
  } catch {
    return false;
  }
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.35;
  return muted;
}

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain).connect(master);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function noise(dur, vol, filterFreq) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(filter).connect(gain).connect(master);
  src.start(t);
}

export const sfx = {
  jab() { noise(0.08, 0.5, 1800); tone(180, 0.08, 'square', 0.25, 90); },
  heavy() { noise(0.16, 0.7, 900); tone(120, 0.18, 'sawtooth', 0.35, 45); },
  block() { tone(1200, 0.06, 'square', 0.18, 900); noise(0.05, 0.25, 4000); },
  jump() { noise(0.12, 0.2, 1200); tone(300, 0.12, 'sine', 0.15, 520); },
  special() { tone(520, 0.25, 'sawtooth', 0.25, 1400); noise(0.2, 0.3, 3000); },
  ko() { noise(0.5, 0.9, 500); tone(70, 0.5, 'sine', 0.6, 30); },
  bell() { tone(880, 0.5, 'sine', 0.4); tone(1320, 0.4, 'sine', 0.2); },
  round() { tone(660, 0.3, 'triangle', 0.4); tone(990, 0.35, 'triangle', 0.3); },
};

// A quiet taiko-and-bass pulse under the fight; started on first gesture.
export function startMusic() {
  if (!ctx || musicTimer) return;
  let beat = 0;
  musicTimer = setInterval(() => {
    if (muted || !ctx) return;
    beat = (beat + 1) % 8;
    if (beat === 0 || beat === 4) tone(55, 0.22, 'sine', 0.5, 40);
    if (beat === 2 || beat === 6) tone(220, 0.1, 'triangle', 0.12, 180);
  }, 300);
}
