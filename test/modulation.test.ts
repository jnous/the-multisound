import { describe, expect, it } from 'vitest';
import { Engine } from '../src/dsp/engine';
import { Source, Target } from '../src/dsp/modulation';
import { CH, GL, RATIOS } from '../src/params/spec';
import { hasNaN, magnitudeAt, render, zeroCrossingHz } from './helpers';

const SR = 48000;
const engine = (params: Record<string, number>) => {
  const e = new Engine(SR);
  for (const [k, v] of Object.entries(params)) e.setParam(0, CH[k], v);
  return e;
};
/** Sustained tone: slow clock, long decay, open filter. */
const SUSTAIN = { ratio: RATIOS.indexOf(1 / 4), decay: 8, cutoff: 20000, level: 1 };

const onsets = (x: Float32Array) => {
  const out: number[] = [];
  let quiet = 1000;
  for (let i = 0; i < x.length; i++) {
    if (Math.abs(x[i]) > 0.05) { if (quiet >= 1000) out.push(i); quiet = 0; } else quiet++;
  }
  return out;
};

describe('modulation matrix', () => {
  it('LFO → pitch: square LFO at depth 0.5 switches ±1 octave', () => {
    const e = engine({ ...SUSTAIN, pitch: 440, lfo1Rate: 1, lfo1Shape: 3, m1Source: Source.Lfo1, m1Target: Target.Pitch, m1Depth: 0.5 });
    const x = render(e, 1);
    expect(zeroCrossingHz(x.subarray(2400, 21600), SR)).toBeCloseTo(880, 0);
    expect(zeroCrossingHz(x.subarray(26400, 45600), SR)).toBeCloseTo(220, 0);
  });

  it('two slots on the same target add up', () => {
    const e = engine({
      ...SUSTAIN, pitch: 220, lfo1Rate: 0.02, lfo1Shape: 3,
      m1Source: Source.Lfo1, m1Target: Target.Pitch, m1Depth: 0.25,
      m2Source: Source.Lfo1, m2Target: Target.Pitch, m2Depth: 0.25,
    });
    expect(zeroCrossingHz(render(e, 0.5).subarray(2400), SR)).toBeCloseTo(440, 0);
  });

  it('a slot with source off has no effect', () => {
    const e = engine({ ...SUSTAIN, pitch: 220, m1Source: Source.Off, m1Target: Target.Pitch, m1Depth: 1 });
    expect(zeroCrossingHz(render(e, 0.5).subarray(2400), SR)).toBeCloseTo(220, 0);
  });

  it('clock rate is modulated in ratio steps and stays on the grid', () => {
    // ratio 1 (one hit per beat = 0.5 s); LFO square +1 for the first 25 s; depth 1/8 = +1 step → ratio 3/2
    const e = engine({ decay: 0.05, lfo1Rate: 0.02, lfo1Shape: 3, m1Source: Source.Lfo1, m1Target: Target.ClockRate, m1Depth: 1 / 8 });
    const o = onsets(render(e, 2));
    expect(o.length).toBe(6);
    expect(o[2] - o[1]).toBeCloseTo(SR / 3, -2);
  });

  it('LFO → LFO rate: one cycle drives another\'s tempo', () => {
    // lfo2 square +1 for first 25 s → lfo1 rate ×2^4 = 16× (1 Hz → 16 Hz), routed to pitch
    const e = engine({
      ...SUSTAIN, pitch: 440, lfo1Rate: 1, lfo1Shape: 3, lfo2Rate: 0.02, lfo2Shape: 3,
      m1Source: Source.Lfo1, m1Target: Target.Pitch, m1Depth: 0.5,
      m2Source: Source.Lfo2, m2Target: Target.Lfo1Rate, m2Depth: 1,
    });
    const x = render(e, 1);
    // pitch flips every 1/32 s, so the 880/220 Hz segments alternate 32 times per second
    let flips = 0, prev = 0;
    for (let i = 0; i < x.length; i += 300) {
      const f = zeroCrossingHz(x.subarray(i, i + 300), SR);
      const hi = f > 440 ? 1 : -1;
      if (prev && hi !== prev) flips++;
      prev = hi;
    }
    expect(flips).toBeGreaterThan(25);
  });

  it('filter envelope opens the cutoff after each trigger', () => {
    const e = engine({ wave: 2, pitch: 110, cutoff: 100, decay: 8, ratio: RATIOS.indexOf(1 / 4), envAmount: 6, fDecay: 0.1 });
    const x = render(e, 1);
    const early = magnitudeAt(x.subarray(0, 2400), 1650, SR); // 15th harmonic
    const late = magnitudeAt(x.subarray(24000, 26400), 1650, SR);
    expect(early).toBeGreaterThan(late * 10);
  });

  it('extreme modulation never produces NaN or exceeds [-1, 1]', () => {
    const e = engine({
      level: 1, resonance: 1, decay: 0.05, ratio: RATIOS.indexOf(8), lfo1Rate: 20, lfo2Rate: 20,
      m1Source: Source.Lfo1, m1Target: Target.Cutoff, m1Depth: 1,
      m2Source: Source.Lfo2, m2Target: Target.Pitch, m2Depth: 1,
      m3Source: Source.AmpEnv, m3Target: Target.Resonance, m3Depth: -1,
      m4Source: Source.FilterEnv, m4Target: Target.ClockRate, m4Depth: -1,
    });
    e.setParam(-1, GL.volume, 1);
    const x = render(e, 3);
    expect(hasNaN(x)).toBe(false);
    expect(x.every((s) => Math.abs(s) <= 1)).toBe(true);
  });
});
