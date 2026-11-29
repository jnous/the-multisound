import { Engine } from '../src/dsp/engine';

export function render(engine: Engine, seconds: number): Float32Array {
  const out = new Float32Array(Math.round(seconds * engine.sampleRate));
  for (let i = 0; i < out.length; i += 128) engine.process(out.subarray(i, Math.min(out.length, i + 128)));
  return out;
}

/** Frequency estimate from upward zero crossings. */
export function zeroCrossingHz(x: Float32Array, sampleRate: number): number {
  let first = -1, last = -1, count = 0;
  for (let i = 1; i < x.length; i++) {
    if (x[i - 1] < 0 && x[i] >= 0) {
      const t = i - 1 + -x[i - 1] / (x[i] - x[i - 1]);
      if (first < 0) first = t; else count++;
      last = t;
    }
  }
  return (count * sampleRate) / (last - first);
}

export function peak(x: Float32Array): number {
  let p = 0;
  for (const s of x) p = Math.max(p, Math.abs(s));
  return p;
}

export function hasNaN(x: Float32Array): boolean {
  return x.some((s) => !Number.isFinite(s));
}

/** Magnitude of the `freq` component of `x` (Goertzel), normalized so a unit sine gives 1. */
export function magnitudeAt(x: Float32Array | Float64Array, freq: number, sampleRate: number): number {
  const w = (2 * Math.PI * freq) / sampleRate;
  const coeff = 2 * Math.cos(w);
  let s1 = 0, s2 = 0;
  for (let i = 0; i < x.length; i++) {
    const s0 = x[i] + coeff * s1 - s2;
    s2 = s1;
    s1 = s0;
  }
  return (2 * Math.sqrt(s1 * s1 + s2 * s2 - coeff * s1 * s2)) / x.length;
}
