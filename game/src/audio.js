// Tiny synthesized sound effects: no audio files, just a WebAudio
// oscillator shaped into a blip, a thunk or a howl. Silent until the
// player's first gesture unlocks the audio context.
export class Sfx {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  unlock() {
    if (!this.ctx) {
      try {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        if (Ctor) this.ctx = new Ctor();
      } catch {
        this.ctx = null;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') void this.ctx.resume();
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.enabled || !this.ctx) return;
    try {
      const t0 = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {
      // Sound is garnish: a failure here must never break the game.
    }
  }

  chop() {
    this.tone(140, 0.09, 'square', 0.08, 70);
  }

  mine() {
    this.tone(520, 0.06, 'triangle', 0.1, 240);
  }

  pick() {
    this.tone(660, 0.09, 'sine', 0.09, 990);
  }

  craft() {
    this.tone(440, 0.12, 'sine', 0.09, 660);
    setTimeout(() => this.tone(660, 0.14, 'sine', 0.08, 880), 90);
  }

  eat() {
    this.tone(500, 0.08, 'sine', 0.08, 700);
  }

  hurt() {
    this.tone(180, 0.22, 'sawtooth', 0.1, 60);
  }

  hit() {
    this.tone(220, 0.07, 'square', 0.08, 110);
  }

  wolfDown() {
    this.tone(320, 0.18, 'triangle', 0.09, 90);
  }

  howl() {
    this.tone(620, 0.9, 'sine', 0.05, 380);
  }

  dawn() {
    this.tone(392, 0.25, 'sine', 0.07, 523);
    setTimeout(() => this.tone(523, 0.3, 'sine', 0.06, 659), 160);
  }
}
