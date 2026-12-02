// Every sound is synthesised live with WebAudio: short oscillator blips
// and filtered noise, no audio files. The context is created on the first
// player gesture (browsers demand that) and every call is guarded, so the
// game never breaks when audio is unavailable.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this._noiseBuf = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.16;
      this.master.connect(this.ctx.destination);
      const len = Math.floor(this.ctx.sampleRate * 0.4);
      this._noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this._noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.16;
    return this.muted;
  }

  _tone(freq, endFreq, dur, type, vol, when = 0) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime + when;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(1, endFreq), t0 + dur);
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {
      /* audio is decoration; never let it break the game */
    }
  }

  _noise(dur, vol, filterFreq) {
    if (!this.ctx || this.muted || !this._noiseBuf) return;
    try {
      const t0 = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this._noiseBuf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = filterFreq;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.master);
      src.start(t0);
      src.stop(t0 + dur + 0.02);
    } catch {
      /* audio is decoration; never let it break the game */
    }
  }

  shoot() {
    this._tone(880, 320, 0.09, 'square', 0.25);
  }
  boom(big = false) {
    this._noise(big ? 0.5 : 0.25, big ? 0.8 : 0.45, big ? 700 : 1400);
    this._tone(big ? 160 : 220, 40, big ? 0.45 : 0.22, 'sine', 0.5);
  }
  graze() {
    this._tone(1320, 1980, 0.07, 'sine', 0.2);
  }
  hurt() {
    this._tone(220, 55, 0.35, 'sawtooth', 0.5);
    this._noise(0.3, 0.4, 900);
  }
  dash() {
    this._noise(0.14, 0.3, 3200);
  }
  pickup() {
    this._tone(660, 660, 0.07, 'sine', 0.3);
    this._tone(990, 990, 0.1, 'sine', 0.3, 0.06);
  }
  waveHorn() {
    this._tone(196, 196, 0.3, 'triangle', 0.35);
    this._tone(294, 294, 0.4, 'triangle', 0.35, 0.12);
  }
  gameOver() {
    this._tone(392, 392, 0.3, 'triangle', 0.35);
    this._tone(311, 311, 0.3, 'triangle', 0.35, 0.28);
    this._tone(233, 116, 0.7, 'triangle', 0.35, 0.56);
  }
}
