/**
 * Breakpoint curves: (x, y) points with x rising from 0 to 1 and y in 0..1,
 * linearly interpolated. Two points sharing an x make a jump.
 * Used by the cycle's `curve` output (looping envelope / shaped LFO).
 */
const defs: [string, number[]][] = [
  ['ramp down', [0, 1, 1, 0]],
  ['ramp up', [0, 0, 1, 1]],
  ['triangle', [0, 0, 0.5, 1, 1, 0]],
  ['pluck', [0, 1, 0.08, 0.35, 1, 0]],
  ['swell', [0, 0, 0.75, 1, 1, 0]],
  ['gate', [0, 1, 0.5, 1, 0.5, 0, 1, 0]],
  ['stairs', [0, 0, 0.25, 0, 0.25, 1 / 3, 0.5, 1 / 3, 0.5, 2 / 3, 0.75, 2 / 3, 0.75, 1, 1, 1]],
  ['bounce', [0, 1, 0.3, 0, 0.5, 0.6, 0.7, 0, 0.82, 0.3, 1, 0]],
];

export const CURVE_NAMES = defs.map(([n]) => n);
/** Flat [x0, y0, x1, y1, …] per curve. */
export const CURVES: readonly Float64Array[] = defs.map(([, pts]) => Float64Array.from(pts));

/** Curve value (0..1) at `phase` in [0, 1). */
export function evalCurve(curve: number, phase: number): number {
  const pts = CURVES[curve] ?? CURVES[0];
  for (let k = 2; k < pts.length; k += 2) {
    const x1 = pts[k];
    if (phase < x1) {
      const x0 = pts[k - 2], y0 = pts[k - 1];
      return y0 + ((phase - x0) / (x1 - x0)) * (pts[k + 1] - y0);
    }
  }
  return pts[pts.length - 1];
}
