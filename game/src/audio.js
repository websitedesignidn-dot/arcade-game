// Synthesized sound effects for Comet Courier. No audio files: every sound is
// built live from WebAudio oscillators, so the game stays fully offline.
export class CourierAudio {
  constructor() {
    this.ctx = null;
    this.muted = false;
  }

  // Browsers only allow audio after a user gesture; call from the first key/click.
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
    } catch {
      this.ctx = null;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  // One short oscillator blip: frequency slides from `from` to `to` over `dur` seconds.
  blip(from, to, dur, type, volume) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type || 'square';
    osc.frequency.setValueAtTime(from, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), now + dur);
    gain.gain.setValueAtTime(volume || 0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  pickup() {
    // Bright rising chirp when a parcel is grabbed.
    this.blip(620, 940, 0.09, 'square', 0.07);
  }

  deliver() {
    // Two-note chime when parcels reach the dock.
    this.blip(520, 520, 0.08, 'triangle', 0.1);
    setTimeout(() => this.blip(780, 780, 0.14, 'triangle', 0.1), 70);
  }

  bigDelivery() {
    // Extra sparkle for a full-load triple delivery.
    this.deliver();
    setTimeout(() => this.blip(1040, 1560, 0.18, 'triangle', 0.09), 140);
  }

  hit() {
    // Low crunch when debris strikes the drone.
    this.blip(220, 55, 0.28, 'sawtooth', 0.12);
  }

  waveClear() {
    // Rising fanfare when a wave is completed.
    this.blip(440, 660, 0.12, 'triangle', 0.09);
    setTimeout(() => this.blip(660, 880, 0.16, 'triangle', 0.09), 110);
  }

  gameOver() {
    // Slow descending notes for the end of a run.
    this.blip(392, 392, 0.2, 'triangle', 0.1);
    setTimeout(() => this.blip(311, 311, 0.2, 'triangle', 0.1), 190);
    setTimeout(() => this.blip(233, 150, 0.4, 'triangle', 0.1), 380);
  }
}
