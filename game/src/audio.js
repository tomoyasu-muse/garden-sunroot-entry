// Synthesised sound effects only — no audio files, no network. Every sound is a
// short WebAudio oscillator or filtered-noise burst, built lazily on the first
// interaction so a quiet page load stays quiet. M mutes everything.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function context() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const ac = context();
    if (!ac) return;
    try {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ac.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
      gain.gain.setValueAtTime(vol, ac.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
      osc.connect(gain).connect(ac.destination);
      osc.start();
      osc.stop(ac.currentTime + dur);
    } catch {
      // A browser that refuses audio never breaks the game.
    }
  }

  function noise(dur, vol, freq) {
    if (muted) return;
    const ac = context();
    if (!ac) return;
    try {
      const len = Math.floor(ac.sampleRate * dur);
      const buffer = ac.createBuffer(1, len, ac.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ac.createBufferSource();
      src.buffer = buffer;
      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = freq;
      const gain = ac.createGain();
      gain.gain.value = vol;
      src.connect(filter).connect(gain).connect(ac.destination);
      src.start();
    } catch {
      // See tone().
    }
  }

  return {
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    /** Unlock the audio context from a user gesture. */
    unlock() {
      context();
    },
    plant() {
      tone(520, 0.09, 'sine', 0.18, 780);
      tone(260, 0.08, 'triangle', 0.12, 320);
    },
    water() {
      noise(0.28, 0.22, 1400);
      tone(880, 0.12, 'sine', 0.06, 1320);
    },
    harvest() {
      tone(660, 0.1, 'sine', 0.2);
      setTimeout(() => tone(880, 0.12, 'sine', 0.2), 70);
      setTimeout(() => tone(1320, 0.16, 'sine', 0.16), 140);
    },
    coin() {
      tone(988, 0.08, 'square', 0.07);
      setTimeout(() => tone(1319, 0.14, 'square', 0.07), 60);
    },
    weed() {
      noise(0.12, 0.18, 700);
      tone(300, 0.1, 'triangle', 0.12, 180);
    },
    error() {
      tone(180, 0.16, 'sawtooth', 0.1, 140);
    },
    dayEnd() {
      [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.18, 'sine', 0.16), i * 90));
    },
    seasonEnd() {
      [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => tone(f, 0.28, 'sine', 0.16), i * 110));
    },
  };
}
