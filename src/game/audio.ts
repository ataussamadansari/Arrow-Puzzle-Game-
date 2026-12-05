/**
 * Procedural Web Audio synthesizer for crisp tactile puzzle feedback.
 * Zero external audio files required; respects mute state and auto-resumes on user gesture.
 */

// Pentatonic C-major scale frequencies for satisfying ascending escape combos
const PENTATONIC_HZ = [
  329.63, // E4
  392.0,  // G4
  440.0,  // A4
  523.25, // C5
  587.33, // D5
  659.25, // E5
  783.99, // G5
  880.0,  // A5
  1046.5, // C6
];

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted: boolean = false;
  private comboCount: number = 0;
  private lastEscapeAt: number = 0;

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  /** Tactile marimba/woodblock glide chime when an arrow escapes freely. */
  playEscape() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = performance.now();
    if (now - this.lastEscapeAt < 1300) {
      this.comboCount = Math.min(PENTATONIC_HZ.length - 1, this.comboCount + 1);
    } else {
      this.comboCount = 0;
    }
    this.lastEscapeAt = now;

    const freq = PENTATONIC_HZ[this.comboCount];
    const t = ctx.currentTime;

    // Warm sine fundamental + soft triangle harmonic
    const osc = ctx.createOscillator();
    const harm = ctx.createOscillator();
    const gain = ctx.createGain();
    const harmGain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.06, t + 0.09);

    harm.type = 'triangle';
    harm.frequency.setValueAtTime(freq * 2, t);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.16, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.22);

    harmGain.gain.setValueAtTime(0.001, t);
    harmGain.gain.linearRampToValueAtTime(0.045, t + 0.008);
    harmGain.gain.exponentialRampToValueAtTime(0.0008, t + 0.09);

    osc.connect(gain);
    harm.connect(harmGain);
    gain.connect(ctx.destination);
    harmGain.connect(ctx.destination);

    osc.start(t);
    harm.start(t);
    osc.stop(t + 0.24);
    harm.stop(t + 0.11);
  }

  /** Crisp muted wooden thud when an arrow collides with a blocker. */
  playBlocked() {
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.comboCount = 0;
    const t = ctx.currentTime;

    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(165, t);
    osc.frequency.exponentialRampToValueAtTime(72, t + 0.14);

    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(110, t);
    osc2.frequency.exponentialRampToValueAtTime(58, t + 0.16);

    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.22, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);

    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);

    osc.start(t);
    osc2.start(t);
    osc.stop(t + 0.19);
    osc2.stop(t + 0.19);
  }

  /** Gentle crystalline ping when revealing a hint. */
  playHint() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;

    [587.33, 880].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + idx * 0.065);
      gain.gain.setValueAtTime(0.001, t + idx * 0.065);
      gain.gain.linearRampToValueAtTime(0.1, t + idx * 0.065 + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + idx * 0.065 + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t + idx * 0.065);
      osc.stop(t + idx * 0.065 + 0.26);
    });
  }

  /** Soft undo rewind blip. */
  playUndo() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(420, t);
    osc.frequency.exponentialRampToValueAtTime(290, t + 0.11);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.09, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.13);
  }

  /** Celebratory warm harmonic chord on Level Clear. */
  playVictory() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];

    notes.forEach((freq, i) => {
      const start = t + i * 0.075;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.13, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.58);
    });
  }

  /** Gentle low cadence on Game Over (out of hearts). */
  playGameOver() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const notes = [329.63, 293.66, 246.94];

    notes.forEach((freq, i) => {
      const start = t + i * 0.12;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.11, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.32);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.35);
    });
  }

  /** Subtle mechanical button click. */
  playClick() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(640, t);
    osc.frequency.exponentialRampToValueAtTime(480, t + 0.035);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(0.055, t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.045);
  }
}

export const soundEngine = new SoundEngine();
