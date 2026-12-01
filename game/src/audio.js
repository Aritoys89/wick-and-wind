// Wick & Wind — every sound is synthesized with WebAudio; the game ships no audio files.
// A soft pluck for embers, a low thud for rain, a filtered whoosh for gusts, a small
// chime when a wave turns. Created lazily on the first gesture so browsers allow it.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return null;
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.22;
    master.connect(ctx.destination);
    return ctx;
  }

  function tone(freqStart, freqEnd, seconds, type, volume, delay = 0) {
    if (muted) return;
    const audio = ensure();
    if (!audio) return;
    const t0 = audio.currentTime + delay;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, freqEnd), t0 + seconds);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.02);
  }

  function noise(seconds, filterFreq, volume, delay = 0) {
    if (muted) return;
    const audio = ensure();
    if (!audio) return;
    const t0 = audio.currentTime + delay;
    const length = Math.max(1, Math.floor(audio.sampleRate * seconds));
    const buffer = audio.createBuffer(1, length, audio.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = audio.createBufferSource();
    source.buffer = buffer;
    const filter = audio.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const gain = audio.createGain();
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(t0);
  }

  return {
    /** Call from any user gesture so later sounds are allowed. */
    unlock() {
      const audio = ensure();
      if (audio && audio.state === 'suspended') audio.resume();
    },
    ember(combo) {
      const base = 620 + Math.min(combo, 12) * 32;
      tone(base, base * 1.6, 0.14, 'sine', 0.5);
      tone(base * 2, base * 2.4, 0.1, 'triangle', 0.18, 0.02);
    },
    rainHit() {
      tone(180, 55, 0.22, 'sawtooth', 0.4);
      noise(0.18, 420, 0.3);
    },
    nearMiss() {
      tone(980, 1420, 0.09, 'sine', 0.3);
    },
    gust() {
      noise(0.9, 900, 0.28);
    },
    moth() {
      tone(740, 1180, 0.12, 'triangle', 0.4);
      tone(1180, 1760, 0.12, 'triangle', 0.3, 0.08);
    },
    wave() {
      tone(523, 523, 0.12, 'triangle', 0.32);
      tone(784, 784, 0.16, 'triangle', 0.3, 0.1);
    },
    gameOver() {
      tone(392, 392, 0.2, 'triangle', 0.35);
      tone(311, 311, 0.2, 'triangle', 0.35, 0.18);
      tone(233, 130, 0.5, 'triangle', 0.35, 0.36);
    },
    relight() {
      tone(262, 523, 0.18, 'sine', 0.4);
      tone(523, 784, 0.2, 'sine', 0.3, 0.1);
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
  };
}
