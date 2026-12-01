// Verdant Acres — sound.
// Every sound is synthesised live with the Web Audio API: short oscillator
// blips for planting, watering, harvesting and selling, and a gentle
// pentatonic music loop. No audio files, no network. The context starts
// only after the player's first gesture, and never in screenshot mode.
const MUSIC_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
const MUSIC_STEPS = [0, 2, 4, 3, 1, 4, 5, 3, 0, 2, 4, 5, 3, 2, 1, 0];

export function createAudio() {
  let context = null;
  let musicTimer = null;
  let musicStep = 0;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return null;
      context = new AudioContextClass();
    } catch {
      context = null;
    }
    return context;
  }

  /** Start the audio context after a user gesture; safe to call any time. */
  function unlock() {
    const ctx = ensure();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    if (ctx && !musicTimer && !muted) startMusic();
  }

  function tone(frequency, duration, type, volume, when, slideTo) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const start = ctx.currentTime + (when || 0);
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type || 'sine';
    oscillator.frequency.setValueAtTime(frequency, start);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume || 0.12, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.05);
  }

  function noiseBurst(duration, volume, lowpass) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const length = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass || 1200;
    const gain = ctx.createGain();
    gain.gain.value = volume || 0.1;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    source.start();
  }

  const sfx = {
    plant() {
      tone(392, 0.12, 'triangle', 0.14);
      tone(523.25, 0.16, 'triangle', 0.12, 0.06);
    },
    water() {
      noiseBurst(0.35, 0.12, 900);
      tone(660, 0.2, 'sine', 0.05, 0.05, 440);
    },
    harvest() {
      tone(523.25, 0.1, 'triangle', 0.14);
      tone(659.25, 0.1, 'triangle', 0.14, 0.07);
      tone(783.99, 0.18, 'triangle', 0.14, 0.14);
    },
    sell() {
      tone(880, 0.1, 'square', 0.06);
      tone(1174.66, 0.16, 'square', 0.06, 0.08);
    },
    day() {
      tone(261.63, 0.25, 'sine', 0.1);
      tone(392, 0.3, 'sine', 0.1, 0.12);
    },
    season() {
      tone(523.25, 0.2, 'triangle', 0.12);
      tone(659.25, 0.2, 'triangle', 0.12, 0.12);
      tone(783.99, 0.2, 'triangle', 0.12, 0.24);
      tone(1046.5, 0.35, 'triangle', 0.12, 0.36);
    },
    goal() {
      tone(783.99, 0.15, 'triangle', 0.14);
      tone(1046.5, 0.3, 'triangle', 0.14, 0.1);
    },
    error() {
      tone(196, 0.16, 'sawtooth', 0.06, 0, 147);
    },
    click() {
      tone(740, 0.05, 'square', 0.05);
    },
  };

  function startMusic() {
    const ctx = ensure();
    if (!ctx) return;
    musicTimer = window.setInterval(() => {
      if (muted || !context) return;
      const note = MUSIC_NOTES[MUSIC_STEPS[musicStep % MUSIC_STEPS.length]];
      tone(note, 0.5, 'sine', 0.045);
      if (musicStep % 4 === 0) tone(note / 2, 0.9, 'sine', 0.03);
      musicStep += 1;
    }, 420);
  }

  function setMuted(value) {
    muted = value;
    if (muted && musicTimer) {
      window.clearInterval(musicTimer);
      musicTimer = null;
    } else if (!muted && context) {
      startMusic();
    }
  }

  return { unlock, sfx, setMuted, get muted() { return muted; } };
}
