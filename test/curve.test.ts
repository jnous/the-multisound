import { describe, expect, it } from 'vitest';
import { CURVES, CURVE_NAMES, evalCurve } from '../src/dsp/curve';
import { Engine } from '../src/dsp/engine';
import { Source, Target } from '../src/dsp/modulation';
import { CH, RATIOS } from '../src/params/spec';
import { render, zeroCrossingHz } from './helpers';

const idx = (n: string) => CURVE_NAMES.indexOf(n);

describe('breakpoint curves', () => {
  it('interpolate linearly between points', () => {
    expect(evalCurve(idx('triangle'), 0.25)).toBeCloseTo(0.5, 9);
    expect(evalCurve(idx('triangle'), 0.5)).toBeCloseTo(1, 9);
    expect(evalCurve(idx('ramp down'), 0.9)).toBeCloseTo(0.1, 9);
  });

  it('jump where two points share an x', () => {
    expect(evalCurve(idx('gate'), 0.4999)).toBeCloseTo(1, 9);
    expect(evalCurve(idx('gate'), 0.5)).toBe(0);
    expect(evalCurve(idx('stairs'), 0.3)).toBeCloseTo(1 / 3, 9);
  });

  it('every curve is well-formed: x rises 0 → 1, y in [0, 1]', () => {
    for (const pts of CURVES) {
      expect(pts[0]).toBe(0);
      expect(pts[pts.length - 2]).toBe(1);
      for (let k = 2; k < pts.length; k += 2) expect(pts[k]).toBeGreaterThanOrEqual(pts[k - 2]);
      for (let k = 1; k < pts.length; k += 2) expect(pts[k] >= 0 && pts[k] <= 1).toBe(true);
    }
  });

  it('clock curve source: a looping envelope locked to the channel clock', () => {
    // gate curve → pitch +1 oct for the first half of each clock cycle
    const e = new Engine(48000);
    const set = (k: string, v: number) => e.setParam(0, CH[k], v);
    set('ratio', RATIOS.indexOf(1 / 4)); set('decay', 8); set('cutoff', 20000); set('pitch', 220);
    set('curve', idx('gate'));
    set('m1Source', Source.ClockCurve); set('m1Target', Target.Pitch); set('m1Depth', 0.5);
    const x = render(e, 2); // one clock cycle = 4 beats = 2 s at 120 BPM
    expect(zeroCrossingHz(x.subarray(4800, 43200), 48000)).toBeCloseTo(440, 0);
    expect(zeroCrossingHz(x.subarray(52800, 91200), 48000)).toBeCloseTo(220, 0);
  });
});
