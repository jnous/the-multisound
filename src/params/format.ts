import type { ParamSpec } from './spec';

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

/** Nearest equal-tempered note name, e.g. 220 → "A3". */
export function noteName(hz: number): string {
  const midi = Math.round(69 + 12 * Math.log2(hz / 440));
  return NOTE_NAMES[((midi % 12) + 12) % 12] + (Math.floor(midi / 12) - 1);
}

const fixed = (v: number, digits: number) => v.toFixed(digits);
const sig = (v: number) => (Math.abs(v) < 10 ? fixed(v, 2) : Math.abs(v) < 100 ? fixed(v, 1) : fixed(v, 0));

export function formatValue(s: ParamSpec, v: number): string {
  if (s.options) return s.options[Math.round(v)] ?? String(v);
  switch (s.unit) {
    case 'Hz':
      return v >= 1000 ? `${fixed(v / 1000, 2)} kHz` : `${sig(v)} Hz`;
    case 's':
      return v < 1 ? `${sig(v * 1000)} ms` : `${fixed(v, 2)} s`;
    case 'oct':
      return `${v >= 0 ? '+' : ''}${fixed(v, 2)} oct`;
    case 'BPM':
      return `${fixed(v, 1)} BPM`;
    default:
      return fixed(v, 2);
  }
}
