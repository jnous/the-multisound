/** Modulation sources: per-sample values a slot can route. LFOs are bipolar, envelopes 0..1. */
export const enum Source { Off, Lfo1, Lfo2, AmpEnv, FilterEnv }
export const SOURCE_NAMES = ['off', 'lfo 1', 'lfo 2', 'amp env', 'filter env'] as const;

export const enum Target { Pitch, Cutoff, Resonance, Level, ClockRate, Lfo1Rate, Lfo2Rate }
export const TARGET_NAMES = ['pitch', 'cutoff', 'resonance', 'level', 'clock rate', 'lfo 1 rate', 'lfo 2 rate'] as const;

/**
 * What depth 1 means for each target. Pitch, cutoff and rates are in octaves;
 * clock rate is in ratio steps (ADR 0003: bound clocks change rate in steps).
 */
export const TARGET_RANGE = [2, 6, 1, 1, 8, 4, 4] as const;

export const MOD_SLOTS = 4;

export const enum LfoShape { Sine, Triangle, Ramp, Square }
export const LFO_SHAPE_NAMES = ['sine', 'triangle', 'ramp', 'square'] as const;

/** Bipolar LFO output for a phase in [0, 1). */
export function lfoShape(phase: number, shape: number): number {
  switch (shape) {
    case LfoShape.Triangle:
      return phase < 0.5 ? 4 * phase - 1 : 3 - 4 * phase;
    case LfoShape.Ramp:
      return 2 * phase - 1;
    case LfoShape.Square:
      return phase < 0.5 ? 1 : -1;
    default:
      return Math.sin(2 * Math.PI * phase);
  }
}
