import { describe, expect, it } from 'vitest';
import { FilterMode, Svf } from '../src/dsp/svf';
import { magnitudeAt } from './helpers';

const SR = 48000;
/** Steady-state gain of the filter for a sine at `f`. */
function gain(f: number, cutoff: number, res: number, mode: FilterMode): number {
  const svf = new Svf(SR);
  const n = SR;
  const out = new Float64Array(n);
  for (let i = 0; i < n; i++) out[i] = svf.next(Math.sin((2 * Math.PI * f * i) / SR), cutoff, res, mode);
  return magnitudeAt(out.subarray(n / 2), f, SR);
}

// resonance r → Q = 0.5 * 40^r; Q = 1/√2 (Butterworth) at r = log40(√2)
const BUTTERWORTH = Math.log(Math.SQRT2) / Math.log(40);

describe('state-variable filter', () => {
  it('lowpass: -3 dB at cutoff, flat below, -40 dB a decade above', () => {
    expect(gain(1000, 1000, BUTTERWORTH, FilterMode.Lowpass)).toBeCloseTo(Math.SQRT1_2, 2);
    expect(gain(100, 1000, BUTTERWORTH, FilterMode.Lowpass)).toBeCloseTo(1, 2);
    expect(gain(10000, 1000, BUTTERWORTH, FilterMode.Lowpass)).toBeLessThan(0.012);
  });

  it('highpass mirrors lowpass', () => {
    expect(gain(1000, 1000, BUTTERWORTH, FilterMode.Highpass)).toBeCloseTo(Math.SQRT1_2, 2);
    expect(gain(10000, 1000, BUTTERWORTH, FilterMode.Highpass)).toBeCloseTo(1, 2);
    expect(gain(100, 1000, BUTTERWORTH, FilterMode.Highpass)).toBeLessThan(0.012);
  });

  it('resonance boosts the cutoff frequency to ≈ Q', () => {
    expect(gain(1000, 1000, 1, FilterMode.Lowpass)).toBeCloseTo(20, 0);
  });

  it('stays stable and finite under audio-rate cutoff modulation at max resonance', () => {
    const svf = new Svf(SR);
    let peak = 0;
    for (let i = 0; i < SR; i++) {
      const cutoff = 20 * 1000 ** (0.5 + 0.5 * Math.sin(i * 0.05)); // 20 Hz..20 kHz sweeping at ~380 Hz
      const y = svf.next(Math.sign(Math.sin(i * 0.01)), cutoff, 1, FilterMode.Lowpass);
      expect(Number.isFinite(y)).toBe(true);
      peak = Math.max(peak, Math.abs(y));
    }
    expect(peak).toBeLessThan(100);
  });
});
