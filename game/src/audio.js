// Tiny WebAudio sound effects, synthesised on the fly — no audio files.
// Every effect is a short oscillator or noise burst; the game never needs
// the network for sound. Created lazily on the first user gesture so the
// browser's autoplay rules stay happy.
let context = null;
let muted = false;

function ensureContext() {
  if (context !== null) return context;
  try {
    const AudioContext = window.AudioContext ?? window.webkitAudioContext;
    context = AudioContext ? new AudioContext() : null;
  } catch {
    context = null;
  }
  return context;
}

function tone({ frequency, endFrequency, duration, type = 'sine', volume = 0.12, delay = 0 }) {
  const audio = ensureContext();
  if (audio === null || muted) return;
  const start = audio.currentTime + delay;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  if (endFrequency !== undefined) oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), start + duration);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
}

function noise({ duration, volume = 0.1, delay = 0, lowpass = 1200 }) {
  const audio = ensureContext();
  if (audio === null || muted) return;
  const start = audio.currentTime + delay;
  const length = Math.max(1, Math.floor(audio.sampleRate * duration));
  const buffer = audio.createBuffer(1, length, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = audio.createBufferSource();
  source.buffer = buffer;
  const filter = audio.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const gain = audio.createGain();
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  source.connect(filter).connect(gain).connect(audio.destination);
  source.start(start);
}

export const sfx = {
  /** Call once from a user gesture so later sounds are allowed to play. */
  unlock() {
    const audio = ensureContext();
    if (audio !== null && audio.state === 'suspended') audio.resume().catch(() => {});
  },
  toggleMute() {
    muted = !muted;
    return muted;
  },
  isMuted() {
    return muted;
  },
  jump() {
    tone({ frequency: 300, endFrequency: 620, duration: 0.14, type: 'triangle', volume: 0.1 });
  },
  doubleJump() {
    tone({ frequency: 420, endFrequency: 880, duration: 0.12, type: 'triangle', volume: 0.09 });
  },
  dash() {
    noise({ duration: 0.18, volume: 0.08, lowpass: 2400 });
  },
  slide() {
    noise({ duration: 0.12, volume: 0.05, lowpass: 900 });
  },
  corn() {
    tone({ frequency: 880, duration: 0.08, volume: 0.1 });
    tone({ frequency: 1318, duration: 0.1, volume: 0.09, delay: 0.07 });
  },
  feather() {
    tone({ frequency: 659, duration: 0.09, volume: 0.1 });
    tone({ frequency: 988, duration: 0.09, volume: 0.1, delay: 0.08 });
    tone({ frequency: 1318, duration: 0.14, volume: 0.1, delay: 0.16 });
  },
  pie() {
    tone({ frequency: 523, duration: 0.1, volume: 0.1 });
    tone({ frequency: 659, duration: 0.1, volume: 0.1, delay: 0.09 });
    tone({ frequency: 784, duration: 0.16, volume: 0.11, delay: 0.18 });
  },
  hit() {
    tone({ frequency: 160, endFrequency: 60, duration: 0.25, type: 'sawtooth', volume: 0.14 });
    noise({ duration: 0.2, volume: 0.12, lowpass: 700 });
  },
  gobble() {
    // The turkey's own two-note gobble: a low wobble, twice.
    tone({ frequency: 220, endFrequency: 140, duration: 0.12, type: 'square', volume: 0.06 });
    tone({ frequency: 200, endFrequency: 130, duration: 0.12, type: 'square', volume: 0.06, delay: 0.14 });
  },
  caught() {
    tone({ frequency: 392, endFrequency: 98, duration: 0.7, type: 'sawtooth', volume: 0.12 });
    tone({ frequency: 311, endFrequency: 82, duration: 0.7, type: 'sawtooth', volume: 0.1, delay: 0.1 });
  },
  escaped() {
    // A little fanfare: four rising notes.
    [523, 659, 784, 1047].forEach((frequency, index) => {
      tone({ frequency, duration: 0.18, type: 'triangle', volume: 0.11, delay: index * 0.13 });
    });
  },
  click() {
    tone({ frequency: 700, duration: 0.05, type: 'triangle', volume: 0.07 });
  },
};
