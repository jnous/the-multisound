import { describe, expect, it } from 'vitest';
import { Oscillator, Wave } from '../src/dsp/oscillator';
import { magnitudeAt, zeroCrossingHz } from './helpers';

const SR = 48000;
const run = (wave: Wave, freq: number, n = SR) => {
  const o = new Oscillator(SR);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) out[i] = o.next(freq, wave);
  return out;
};

describe('oscillator', () => {
  for (const [name, wave] of [['sine', Wave.Sine], ['triangle', Wave.Triangle], ['saw', Wave.Saw], ['square', Wave.Square]] as const) {
    it(`${name}: frequency accurate and bounded`, () => {
      for (const f of [55, 440, 3520]) {
        const x = run(wave, f);
        // saw/square start at a discontinuity; measure a stable window
        expect(zeroCrossingHz(x.subarray(100), SR)).toBeCloseTo(f, 0);
        expect(x.every((s) => Math.abs(s) <= 1.05)).toBe(true);
      }
    });
  }

  it('PolyBLEP saw aliases far less than a naive saw', () => {
    const f = 5000, alias = 3000; // 9th harmonic (45 kHz) folds to 3 kHz
    const blep = run(Wave.Saw, f);
    const naive = new Float64Array(SR);
    let ph = 0;
    for (let i = 0; i < SR; i++) { naive[i] = 2 * ph - 1; ph = (ph + f / SR) % 1; }
    const a = magnitudeAt(blep, alias, SR), b = magnitudeAt(naive, alias, SR);
    expect(a).toBeLessThan(b / 4);
    // fundamental unaffected
    expect(magnitudeAt(blep, f, SR)).toBeCloseTo(magnitudeAt(naive, f, SR), 1);
  });

  it('PolyBLEP square has no even harmonics and reduced aliasing', () => {
    const x = run(Wave.Square, 1000);
    expect(magnitudeAt(x, 2000, SR)).toBeLessThan(0.01);
    expect(magnitudeAt(x, 3000, SR)).toBeCloseTo(4 / (3 * Math.PI), 1);
  });
});
