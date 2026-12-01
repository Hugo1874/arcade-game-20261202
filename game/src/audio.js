// Bloomguard — sound. Every effect is synthesised live with the Web
// Audio API: short oscillator sweeps through one quiet master gain, no
// audio files, nothing fetched. The context is created on the first user
// gesture (browsers demand that) and the M key silences it.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (muted) return false;
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return false;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = 0.16;
    master.connect(ctx.destination);
    return true;
  }

  // One swept blip: frequency glides from freq to endFreq over duration.
  function tone(freq, endFreq, duration, type, volume, delay = 0) {
    if (!ensure()) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + duration);
    gain.gain.setValueAtTime(volume, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    osc.connect(gain).connect(master);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  return {
    unlock() { ensure(); },
    setMuted(value) {
      muted = value;
      if (master) master.gain.value = muted ? 0 : 0.16;
    },
    shoot() { tone(880, 320, 0.07, 'square', 0.25); },
    hit() { tone(220, 90, 0.08, 'sawtooth', 0.3); },
    kill() { tone(520, 1040, 0.12, 'triangle', 0.4); },
    graze() { tone(1320, 1760, 0.06, 'sine', 0.22); },
    spark() { tone(990, 1480, 0.09, 'sine', 0.35); },
    heart() {
      tone(660, 990, 0.16, 'sine', 0.4);
      tone(880, 1320, 0.16, 'sine', 0.3, 0.08);
    },
    hurt() { tone(300, 55, 0.32, 'sawtooth', 0.5); },
    dash() { tone(240, 720, 0.12, 'sine', 0.25); },
    wave() {
      tone(392, 392, 0.1, 'triangle', 0.35);
      tone(587, 587, 0.14, 'triangle', 0.35, 0.1);
    },
    boss() {
      tone(98, 65, 0.5, 'sawtooth', 0.45);
      tone(147, 98, 0.5, 'sawtooth', 0.3, 0.12);
    },
    over() { tone(440, 110, 0.7, 'triangle', 0.4); },
  };
}
