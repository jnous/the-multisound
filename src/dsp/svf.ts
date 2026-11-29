export const enum FilterMode { Lowpass, Highpass }
export const FILTER_NAMES = ['lowpass', 'highpass'] as const;

/**
 * Topology-preserving-transform state-variable filter (Zavalishin / Simper).
 * Trapezoidal integrators keep it stable and free of zipper artifacts under
 * fast cutoff modulation; `tan` prewarping puts the cutoff exactly where asked.
 */
export class Svf {
  private ic1 = 0;
  private ic2 = 0;

  constructor(private readonly sampleRate: number) {}

  /** `resonance` 0..1 maps to Q 0.5..20. */
  next(x: number, cutoff: number, resonance: number, mode: number): number {
    const fc = Math.min(cutoff, this.sampleRate * 0.49);
    const g = Math.tan((Math.PI * Math.max(fc, 5)) / this.sampleRate);
    const k = 1 / (0.5 * 40 ** Math.min(1, Math.max(0, resonance)));
    const a1 = 1 / (1 + g * (g + k));
    const a2 = g * a1;
    const a3 = g * a2;
    const v3 = x - this.ic2;
    const v1 = a1 * this.ic1 + a2 * v3;
    const v2 = this.ic2 + a2 * this.ic1 + a3 * v3;
    this.ic1 = 2 * v1 - this.ic1;
    this.ic2 = 2 * v2 - this.ic2;
    // flush denormals and recover from NaN
    if (!(Math.abs(this.ic1) > 1e-20)) this.ic1 = 0;
    if (!(Math.abs(this.ic2) > 1e-20)) this.ic2 = 0;
    return mode === FilterMode.Highpass ? x - k * v1 - v2 : v2;
  }
}
