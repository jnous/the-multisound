export const enum Wave { Sine, Triangle, Saw, Square }
export const WAVE_NAMES = ['sine', 'triangle', 'saw', 'square'] as const;

/**
 * PolyBLEP residual: a 2-sample polynomial correction around a discontinuity
 * that cancels most of the aliasing a naive step would cause.
 * `t` is phase, `dt` the phase increment per sample.
 */
function polyBlep(t: number, dt: number): number {
  if (t < dt) {
    t /= dt;
    return t + t - t * t - 1;
  }
  if (t > 1 - dt) {
    t = (t - 1) / dt;
    return t * t + t + t + 1;
  }
  return 0;
}

/** Phase-accumulator oscillator. Saw and square are PolyBLEP anti-aliased. */
export class Oscillator {
  phase = 0;

  constructor(private readonly sampleRate: number) {}

  next(freq: number, wave: number): number {
    const dt = Math.min(0.5, Math.abs(freq) / this.sampleRate);
    const t = this.phase;
    let y: number;
    switch (wave) {
      case Wave.Triangle:
        // Corners are slope discontinuities; their alias energy falls at 12 dB/oct,
        // low enough to leave uncorrected for now.
        y = t < 0.5 ? 4 * t - 1 : 3 - 4 * t;
        break;
      case Wave.Saw:
        y = 2 * t - 1 - polyBlep(t, dt);
        break;
      case Wave.Square: {
        let t2 = t + 0.5;
        t2 -= Math.floor(t2);
        y = (t < 0.5 ? 1 : -1) + polyBlep(t, dt) - polyBlep(t2, dt);
        break;
      }
      default:
        y = Math.sin(2 * Math.PI * t);
    }
    this.phase = t + dt;
    if (this.phase >= 1) this.phase -= 1;
    return y;
  }
}
