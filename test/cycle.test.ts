import { describe, expect, it } from 'vitest';
import { BoundClock, Cycle } from '../src/dsp/cycle';

const SR = 48000;

describe('cycle', () => {
  it('free-running: wraps and triggers once per period', () => {
    const c = new Cycle();
    const triggers: number[] = [];
    let lo = 1, hi = 0;
    for (let i = 0; i < SR * 3; i++) {
      c.advance(2 / SR); // 2 Hz
      if (c.triggered) triggers.push(i);
      lo = Math.min(lo, c.phase);
      hi = Math.max(hi, c.phase);
    }
    expect(lo).toBeGreaterThanOrEqual(0);
    expect(hi).toBeLessThan(1);
    expect(triggers.length).toBe(6);
    expect(triggers[1] - triggers[0]).toBe(SR / 2);
  });

  it('rate modulation: doubling the rate halves the period', () => {
    const c = new Cycle();
    const triggers: number[] = [];
    for (let i = 0; i < SR * 2; i++) {
      c.advance((i < SR ? 1 : 2) / SR);
      if (c.triggered) triggers.push(i);
    }
    expect(triggers.at(-1)! - triggers.at(-2)!).toBe(SR / 2);
  });

  it('reset sets phase to 0 and fires', () => {
    const c = new Cycle();
    c.advance(0.3);
    c.reset();
    expect(c.phase).toBe(0);
    expect(c.triggered).toBe(true);
  });
});

describe('bound clock', () => {
  const run = (ratioAt: (i: number) => number, seconds: number, bpm = 120) => {
    const clock = new BoundClock();
    const triggers: number[] = [];
    let beats = 0;
    for (let i = 0; i < SR * seconds; i++) {
      clock.update(beats, ratioAt(i));
      if (clock.cycle.triggered) triggers.push(i);
      beats += bpm / 60 / SR;
    }
    return triggers;
  };

  /** Equal within ±1 sample (beat accumulation rounds in floating point). */
  const near = (got: number[], want: number[]) => {
    expect(got.length).toBe(want.length);
    got.forEach((g, i) => expect(Math.abs(g - want[i])).toBeLessThanOrEqual(1));
  };

  it('fires on the first sample and every 1/ratio beats', () => {
    near(run(() => 1, 2), [0, 24000, 48000, 72000]); // 120 BPM: a beat per 0.5 s
    near(run(() => 4, 0.5), [0, 6000, 12000, 18000]);
    near(run(() => 1 / 2, 2), [0, 48000]);
  });

  it('clocks at different ratios stay aligned to the master', () => {
    const a = new Set(run(() => 1, 60));
    const b = run(() => 3, 60);
    // every third trigger of the ×3 clock coincides with a ×1 trigger, even after a minute
    for (let i = 0; i < b.length; i += 3) expect(a.has(b[i]) || a.has(b[i] - 1) || a.has(b[i] + 1)).toBe(true);
    expect(b.length).toBe(360);
  });

  it('a ratio change does not fire a spurious trigger', () => {
    const t = run((i) => (i < 30000 ? 1 : 2), 1);
    // ×1 fires at 0 and 24000; switching to ×2 at 30000 (position 2.5 → 2.5 beats×2 = 5.0)
    // must not fire at 30000 itself; next ×2 grid point is 36000
    near(t, [0, 24000, 36000]);
  });

  it('reset restarts the clock at the current master position', () => {
    const clock = new BoundClock();
    let beats = 0;
    const triggers: number[] = [];
    for (let i = 0; i < SR; i++) {
      if (i === 10000) clock.reset(beats);
      else clock.update(beats, 1);
      if (clock.cycle.triggered) triggers.push(i);
      beats += 2 / SR;
    }
    near(triggers, [0, 10000, 34000]);
  });
});
