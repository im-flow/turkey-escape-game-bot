// Synthesised sound, no audio files and no network. Every effect is a
// short WebAudio oscillator/noise burst built on first user gesture.
export class Sfx {
  constructor() { this.ctx = null; this.muted = false; }
  ensure() {
    if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { this.ctx = null; } }
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }
  tone(freq, dur, type = 'sine', vol = 0.12, slide = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const o = this.ctx.createOscillator(); const g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(this.ctx.destination); o.start(t); o.stop(t + dur);
  }
  gobble() { this.tone(320, 0.09, 'square', 0.08, -120); setTimeout(() => this.tone(260, 0.09, 'square', 0.08, -80), 90); setTimeout(() => this.tone(300, 0.12, 'square', 0.08, -140), 180); }
  pickup() { this.tone(660, 0.08, 'sine', 0.1, 220); }
  feather() { this.tone(880, 0.12, 'triangle', 0.1, 440); }
  hurt() { this.tone(180, 0.25, 'sawtooth', 0.14, -100); }
  alarm() { this.tone(520, 0.14, 'square', 0.09, 180); setTimeout(() => this.tone(520, 0.14, 'square', 0.09, 180), 170); }
  decoy() { this.tone(440, 0.07, 'sine', 0.09, 120); }
  dash() { this.tone(300, 0.12, 'sine', 0.07, 300); }
  win() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.tone(f, 0.22, 'triangle', 0.11), i * 130)); }
  lose() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => this.tone(f, 0.25, 'sawtooth', 0.08), i * 150)); }
  level() { [440, 587, 659].forEach((f, i) => setTimeout(() => this.tone(f, 0.14, 'triangle', 0.1), i * 110)); }
}
