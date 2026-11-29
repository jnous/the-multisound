import { describe, expect, it } from 'vitest';
import { Engine } from '../src/dsp/engine';
import { CH, GL } from '../src/params/spec';
import { hasNaN, peak, render, zeroCrossingHz } from './helpers';

describe('engine skeleton', () => {
  it('renders a sine at the default pitch', () => {
    const e = new Engine(48000);
    e.setParam(-1, GL.volume, 1);
    e.setParam(0, CH.level, 1);
    const x = render(e, 1);
    expect(zeroCrossingHz(x.subarray(4800), 48000)).toBeCloseTo(220, 1);
    expect(peak(x)).toBeGreaterThan(0.99);
  });

  it('follows pitch changes accurately after smoothing', () => {
    const e = new Engine(44100);
    e.setParam(0, CH.pitch, 1000);
    const x = render(e, 1);
    expect(zeroCrossingHz(x.subarray(4410), 44100)).toBeCloseTo(1000, 0);
  });

  it('smooths level changes (no step)', () => {
    const e = new Engine(48000);
    render(e, 0.1);
    e.setParam(0, CH.level, 0);
    const x = render(e, 0.002);
    expect(peak(x)).toBeGreaterThan(0.01); // still fading, not cut
  });

  it('never outputs NaN and stays within [-1, 1]', () => {
    const e = new Engine(48000);
    e.setParam(-1, GL.volume, 1);
    e.setParam(0, CH.level, 1);
    const x = render(e, 0.5);
    expect(hasNaN(x)).toBe(false);
    expect(peak(x)).toBeLessThanOrEqual(1);
  });
});
