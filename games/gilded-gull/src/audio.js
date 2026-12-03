// All sound is synthesised with WebAudio: no audio files, nothing fetched. Cannon booms are
// filtered noise with a low thump, splashes are softer noise, coins are a little arpeggio, and
// the shanty is a looped square-wave melody ("The Gilded Gull", an original tune) over a soft
// bass, toggled with M. Audio starts only after the first user gesture.

const SHANTY = [
  // [midi note, beats] — an original sea-shanty-ish melody in A minor.
  [69, 1], [72, 1], [76, 1], [76, 1], [74, 1], [72, 1], [69, 1], [0, 1],
  [67, 1], [69, 1], [72, 1], [72, 1], [71, 1], [69, 1], [67, 1], [0, 1],
  [69, 1], [72, 1], [76, 1], [79, 1], [76, 1], [74, 1], [72, 1], [71, 1],
  [72, 2], [69, 2], [67, 2], [0, 2],
];
const BASS = [45, 45, 52, 45, 40, 40, 47, 45];
const BEAT = 0.34;

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export function createAudio() {
  let context = null;
  let master = null;
  let musicGain = null;
  let musicOn = true;
  let shantyTimer = null;
  let step = 0;

  function ensure() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
      musicGain = context.createGain();
      musicGain.gain.value = 0.16;
      musicGain.connect(master);
    } catch {
      return false;
    }
    return true;
  }

  function noiseBuffer(seconds) {
    const length = Math.floor(context.sampleRate * seconds);
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  function burst(duration, filterFreq, gainValue, type = 'lowpass') {
    if (!ensure()) return;
    const now = context.currentTime;
    const source = context.createBufferSource();
    source.buffer = noiseBuffer(duration);
    const filter = context.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = filterFreq;
    const gain = context.createGain();
    gain.gain.setValueAtTime(gainValue, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    source.connect(filter).connect(gain).connect(master);
    source.start(now);
    source.stop(now + duration);
  }

  function tone(freq, duration, gainValue, type = 'sine', when = 0) {
    if (!ensure()) return;
    const now = context.currentTime + when;
    const osc = context.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainValue, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain).connect(master);
    osc.start(now);
    osc.stop(now + duration + 0.05);
  }

  function playShantyStep() {
    if (!musicOn || !context) return;
    const [note, beats] = SHANTY[step % SHANTY.length];
    if (note > 0) {
      const now = context.currentTime;
      const osc = context.createOscillator();
      osc.type = 'square';
      osc.frequency.value = midiToFreq(note);
      const gain = context.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.5, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + beats * BEAT * 0.95);
      osc.connect(gain).connect(musicGain);
      osc.start(now);
      osc.stop(now + beats * BEAT);
      const bass = context.createOscillator();
      bass.type = 'triangle';
      bass.frequency.value = midiToFreq(BASS[Math.floor(step / 4) % BASS.length]);
      const bassGain = context.createGain();
      bassGain.gain.setValueAtTime(0.0001, now);
      bassGain.gain.exponentialRampToValueAtTime(0.6, now + 0.03);
      bassGain.gain.exponentialRampToValueAtTime(0.001, now + beats * BEAT * 0.95);
      bass.connect(bassGain).connect(musicGain);
      bass.start(now);
      bass.stop(now + beats * BEAT);
    }
    step += 1;
    shantyTimer = window.setTimeout(playShantyStep, beats * BEAT * 1000);
  }

  return {
    /** Call on the first gesture so the browser lets sound start. */
    unlock() {
      if (!ensure()) return;
      if (context.state === 'suspended') context.resume().catch(() => {});
      if (musicOn && shantyTimer === null) playShantyStep();
    },
    cannon() {
      burst(0.5, 320, 0.9);
      tone(70, 0.35, 0.7);
    },
    enemyCannon() {
      burst(0.4, 260, 0.45);
      tone(60, 0.3, 0.35);
    },
    splash() {
      burst(0.35, 900, 0.35, 'bandpass');
    },
    hit() {
      burst(0.25, 500, 0.6);
      tone(110, 0.18, 0.5, 'triangle');
    },
    coin() {
      tone(880, 0.12, 0.35);
      tone(1174, 0.14, 0.35, 'sine', 0.09);
      tone(1568, 0.22, 0.35, 'sine', 0.18);
    },
    dig() {
      tone(220, 0.1, 0.3, 'triangle');
      burst(0.12, 1200, 0.2, 'bandpass');
    },
    victory() {
      [69, 72, 76, 81].forEach((note, i) => tone(midiToFreq(note), 0.5, 0.4, 'triangle', i * 0.14));
    },
    toggleMusic() {
      musicOn = !musicOn;
      if (musicOn) {
        if (context && shantyTimer === null) playShantyStep();
      } else if (shantyTimer !== null) {
        window.clearTimeout(shantyTimer);
        shantyTimer = null;
      }
      return musicOn;
    },
    get musicOn() {
      return musicOn;
    },
  };
}
