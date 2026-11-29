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
