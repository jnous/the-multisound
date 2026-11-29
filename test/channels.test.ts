import { describe, expect, it } from 'vitest';
import { Engine } from '../src/dsp/engine';
import { CH, RATIOS } from '../src/params/spec';
import { FACTORY_PRESETS } from '../src/presets';
import { ParamStore } from '../src/state/store';
import { hasNaN, peak, render } from './helpers';

const SR = 48000;

/** Sample indices where channel `c` alone fires, found by soloing it. */
function hits(setup: (e: Engine) => void, solo: number, seconds: number, channels = 4): number[] {
  const e = new Engine(SR, channels);
  for (let c = 0; c < channels; c++) e.setParam(c, CH.decay, 0.01);
  setup(e);
  for (let c = 0; c < channels; c++) e.setParam(c, CH.mute, c === solo ? 0 : 1);
  const x = render(e, seconds);
  const out: number[] = [];
  let quiet = 500;
  for (let i = 0; i < x.length; i++) {
    if (Math.abs(x[i]) > 0.02) { if (quiet >= 500) out.push(i); quiet = 0; } else quiet++;
  }
  return out;
}

describe('channels and mixer', () => {
  it('mixes active channels only', () => {
    const one = peak(render(new Engine(SR, 1), 0.1));
    const two = peak(render(new Engine(SR, 2), 0.1));
    expect(two).toBeGreaterThan(one * 1.5);
  });

  it('mute silences a channel without clicks (smoothed)', () => {
    const e = new Engine(SR, 1);
    e.setParam(0, CH.decay, 8);
    render(e, 0.1);
    e.setParam(0, CH.mute, 1);
    const x = render(e, 0.2);
    expect(Math.abs(x[0])).toBeGreaterThan(0.01); // not cut instantly
    expect(peak(x.subarray(SR * 0.1))).toBeLessThan(1e-4);
  });

  it('cross-channel reset: ch 2 restarts its clock when ch 1 fires', () => {
    // ch1 every beat (0.5 s); ch2 ×2/3 would fire every 0.75 s, but is reset each beat
    const setup = (e: Engine) => {
      e.setParam(0, CH.ratio, RATIOS.indexOf(1));
      e.setParam(1, CH.ratio, RATIOS.indexOf(2 / 3));
      e.setParam(1, CH.reset, 1);
    };
    const h = hits(setup, 1, 2);
    expect(h.length).toBe(4);
    // onset detection depends on oscillator phase at the hit: allow 1 ms
    h.forEach((t, i) => expect(Math.abs(t - i * 24000)).toBeLessThanOrEqual(48));
  });

  it('reset chains resolve within one sample (1 → 2 → 3)', () => {
    const setup = (e: Engine) => {
      e.setParam(0, CH.ratio, RATIOS.indexOf(1));
      e.setParam(1, CH.ratio, RATIOS.indexOf(1 / 4));
      e.setParam(2, CH.ratio, RATIOS.indexOf(1 / 4));
      e.setParam(1, CH.reset, 1);
      e.setParam(2, CH.reset, 2);
    };
    const h = hits(setup, 2, 2);
    expect(h.length).toBe(4); // ch3 fires on every ch1 beat via ch2
  });

  it('a muted channel still resets others', () => {
    const setup = (e: Engine) => {
      e.setParam(0, CH.ratio, RATIOS.indexOf(2));
      e.setParam(1, CH.ratio, RATIOS.indexOf(1 / 4));
      e.setParam(1, CH.reset, 1);
    };
    expect(hits(setup, 1, 1).length).toBe(4);
  });

  it('a channel cannot reset itself', () => {
    const setup = (e: Engine) => e.setParam(0, CH.reset, 1);
    expect(hits(setup, 0, 1, 1).length).toBe(2);
  });

  it('store limits reset sources to existing channels', () => {
    const s = new ParamStore(4);
    s.set(0, CH.reset, 9);
    expect(s.get(0, CH.reset)).toBe(4);
  });

  it('factory presets render cleanly on 4 channels', () => {
    for (const p of Object.values(FACTORY_PRESETS)) {
      if (!p.channels.length) continue; // Init: default channel only, covered elsewhere
      const store = new ParamStore(4);
      store.load(p);
      const e = new Engine(SR, 4);
      store.forEach((c, i, v) => e.setParam(c, i, v));
      const x = render(e, 4);
      expect(hasNaN(x)).toBe(false);
      expect(peak(x)).toBeGreaterThan(0.1);
      expect(peak(x)).toBeLessThanOrEqual(1);
    }
  });
});
