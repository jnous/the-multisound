/** A natural minor (ADR 0002): pitch classes relative to A. */
const A_MINOR = [0, 2, 3, 5, 7, 8, 10];
/** Nearest scale degree for each semitone 0..11 above A (ties round down). */
const SNAP = Array.from({ length: 12 }, (_, s) =>
  A_MINOR.reduce((best, d) => (Math.abs(d - s) < Math.abs(best - s) ? d : best), 0));

/** Snap a frequency to the nearest A natural minor note (12-TET, A4 = 440 Hz). */
export function quantize(hz: number): number {
  const semis = Math.round(12 * Math.log2(hz / 440));
  const oct = Math.floor(semis / 12);
  const s = semis - oct * 12;
  return 440 * 2 ** (oct + SNAP[s] / 12);
}
