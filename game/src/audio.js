// Gobble Run — every sound is synthesised with WebAudio; no audio files.
// The context starts lazily on the first user gesture (see Input.anyGesture).

export class SoundKit {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.bassTimer = 0;
    this.bassStep = 0;
  }

  unlock() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    } catch { this.ctx = null; }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone({ freq = 440, freqEnd = null, type = 'sine', dur = 0.15, vol = 0.3, at = 0 }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + at;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (freqEnd !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }

  noise({ dur = 0.3, vol = 0.25, freq = 800, q = 0.8, at = 0, sweepTo = null }) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + at;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.frequency.setValueAtTime(freq, t0); filter.Q.value = q;
    if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t0); src.stop(t0 + dur + 0.02);
  }

  gobble() { // a warbling two-syllable gobble
    for (let i = 0; i < 5; i++) {
      this.tone({ freq: 620 + Math.sin(i * 2.1) * 160, freqEnd: 300, type: 'sawtooth', dur: 0.07, vol: 0.16, at: i * 0.055 });
    }
    this.tone({ freq: 340, freqEnd: 180, type: 'square', dur: 0.16, vol: 0.10, at: 0.28 });
  }
  jump() { this.tone({ freq: 300, freqEnd: 660, type: 'sine', dur: 0.14, vol: 0.22 }); }
  dash() { // a rushing whoosh as the turkey bursts forward
    this.noise({ dur: 0.34, vol: 0.26, freq: 500, q: 0.7, sweepTo: 2600 });
    this.tone({ freq: 240, freqEnd: 540, type: 'triangle', dur: 0.22, vol: 0.14 });
  }
  corn() {
    this.tone({ freq: 880, type: 'sine', dur: 0.07, vol: 0.22 });
    this.tone({ freq: 1320, type: 'sine', dur: 0.1, vol: 0.22, at: 0.06 });
  }
  goldenCorn() { // a little sparkle arpeggio for the rare golden cob
    const notes = [1318, 1568, 2093, 2637];
    notes.forEach((f, i) => this.tone({ freq: f, type: 'sine', dur: 0.12, vol: 0.2, at: i * 0.055 }));
  }
  alert() { // the farmer's lunge telegraph: two sharp chirps
    this.tone({ freq: 1180, type: 'square', dur: 0.06, vol: 0.14 });
    this.tone({ freq: 1180, type: 'square', dur: 0.06, vol: 0.14, at: 0.09 });
  }
  closeCall() { this.tone({ freq: 1040, freqEnd: 1560, type: 'triangle', dur: 0.12, vol: 0.2 }); }
  knifeWhistle() { this.tone({ freq: 2400, freqEnd: 500, type: 'sine', dur: 0.42, vol: 0.16 }); }
  knifeThunk() {
    this.noise({ dur: 0.12, vol: 0.3, freq: 220, q: 0.6 });
    this.tone({ freq: 120, freqEnd: 55, type: 'sine', dur: 0.14, vol: 0.3 });
  }
  flame() { this.noise({ dur: 0.55, vol: 0.22, freq: 500, q: 0.5, sweepTo: 1600 }); }
  hit() {
    this.tone({ freq: 220, freqEnd: 90, type: 'sawtooth', dur: 0.25, vol: 0.3 });
    this.noise({ dur: 0.2, vol: 0.2, freq: 1200, q: 0.7 });
  }
  stumble() { this.tone({ freq: 180, freqEnd: 120, type: 'triangle', dur: 0.1, vol: 0.18 }); }
  caught() { // a sad descending slide, trombone-ish
    this.tone({ freq: 392, freqEnd: 370, type: 'sawtooth', dur: 0.35, vol: 0.22 });
    this.tone({ freq: 370, freqEnd: 349, type: 'sawtooth', dur: 0.35, vol: 0.22, at: 0.36 });
    this.tone({ freq: 349, freqEnd: 311, type: 'sawtooth', dur: 0.4, vol: 0.22, at: 0.72 });
    this.tone({ freq: 311, freqEnd: 233, type: 'sawtooth', dur: 0.8, vol: 0.24, at: 1.14 });
  }
  escaped() { // a happy little jingle
    const notes = [523, 659, 784, 1046, 784, 1046];
    notes.forEach((f, i) => this.tone({ freq: f, type: 'triangle', dur: 0.16, vol: 0.24, at: i * 0.13 }));
  }

  // A simple two-note running bass, ticked from the game loop while playing.
  tickBass(dt, running) {
    if (!this.ctx || this.muted || !running) return;
    this.bassTimer -= dt;
    if (this.bassTimer <= 0) {
      this.bassTimer = 0.24;
      this.bassStep = 1 - this.bassStep;
      this.tone({ freq: this.bassStep ? 98 : 147, type: 'triangle', dur: 0.16, vol: 0.13 });
    }
  }
}
