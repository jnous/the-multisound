import { describe, expect, it } from 'vitest';
import { Envelope } from '../src/dsp/envelope';
import { quantize } from '../src/dsp/scale';

const SR = 48000;

describe('envelope', () => {
  it('attack reaches 1 after the attack time; decay reaches -60 dB after the decay time', () => {
    const e = new Envelope(SR);
    e.trigger();
    let peakAt = -1, floorAt = -1;
    for (let i = 0; i < SR * 2; i++) {
      const v = e.next(0.01, 0.5);
      if (peakAt < 0 && v >= 1) peakAt = i;
      if (peakAt >= 0 && floorAt < 0 && v <= 0.001) floorAt = i;
    }
    expect(peakAt).toBeCloseTo(0.01 * SR, -1);
    expect((floorAt - peakAt) / SR).toBeCloseTo(0.5, 2);
  });

  it('retrigger attacks from the current level (no jump to 0)', () => {
    const e = new Envelope(SR);
    e.trigger();
    for (let i = 0; i < SR * 0.1; i++) e.next(0.001, 0.5);
    const before = e.value;
    e.trigger();
    expect(e.next(0.001, 0.5)).toBeGreaterThan(before);
  });

  it('idles at exactly 0', () => {
    const e = new Envelope(SR);
    e.trigger();
    for (let i = 0; i < SR; i++) e.next(0.001, 0.05);
    expect(e.value).toBe(0);
  });
});

describe('scale quantization (A natural minor)', () => {
  const midi = (hz: number) => Math.round(69 + 12 * Math.log2(hz / 440));
  it('keeps scale notes and snaps others to the nearest scale note', () => {
    expect(quantize(440)).toBeCloseTo(440, 6); // A4
    expect(midi(quantize(466.16))).toBe(69); // A#4 → A4 (tie rounds down)
    expect(midi(quantize(277.18))).toBe(60); // C#4 → C4
    expect(midi(quantize(392))).toBe(67); // G4 stays
    expect(midi(quantize(415.3))).toBe(67); // G#4 → G4
    expect(midi(quantize(110))).toBe(45); // A2
  });
  it('only ever outputs A minor pitch classes', () => {
    const allowed = new Set([9, 11, 0, 2, 4, 5, 7]); // A B C D E F G
    for (let hz = 30; hz < 4000; hz *= 1.01) expect(allowed.has(midi(quantize(hz)) % 12)).toBe(true);
  });
});
