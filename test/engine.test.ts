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

describe('rhythm', () => {
  it('channel sounds on the master clock: one onset per beat at 120 BPM', () => {
    const e = new Engine(48000);
    e.setParam(0, CH.decay, 0.05);
    const x = render(e, 2);
    // onset = first loud sample after a quiet stretch
    const onsets: number[] = [];
    let quiet = 1000;
    for (let i = 0; i < x.length; i++) {
      if (Math.abs(x[i]) > 0.05) { if (quiet >= 1000) onsets.push(i); quiet = 0; } else quiet++;
    }
    expect(onsets.length).toBe(4);
    expect(onsets[1] - onsets[0]).toBeCloseTo(24000, -2);
  });

  it('manual trigger fires the envelope between clock ticks', () => {
    const e = new Engine(48000);
    e.setParam(0, CH.decay, 0.02);
    render(e, 0.25); // past the first hit's decay
    e.trigger(0);
    expect(peak(render(e, 0.01))).toBeGreaterThan(0.1);
  });
});
