import { evalCurve } from './curve';

/** Modulation sources: per-sample values a slot can route. LFOs are bipolar, envelopes 0..1. */
export const enum Source { Off, Lfo1, Lfo2, AmpEnv, FilterEnv, ClockCurve }
/** `clock curve`: the channel's curve run by its clock phase — a looping envelope locked to the rhythm. */
export const SOURCE_NAMES = ['off', 'lfo 1', 'lfo 2', 'amp env', 'filter env', 'clock curve'] as const;

export const enum Target { Pitch, Cutoff, Resonance, Level, ClockRate, Lfo1Rate, Lfo2Rate }
export const TARGET_NAMES = ['pitch', 'cutoff', 'resonance', 'level', 'clock rate', 'lfo 1 rate', 'lfo 2 rate'] as const;

/**
 * What depth 1 means for each target. Pitch, cutoff and rates are in octaves;
 * clock rate is in ratio steps (ADR 0003: bound clocks change rate in steps).
 */
export const TARGET_RANGE = [2, 6, 1, 1, 8, 4, 4] as const;

export const MOD_SLOTS = 4;

export const enum LfoShape { Sine, Triangle, Ramp, Square, Curve }
export const LFO_SHAPE_NAMES = ['sine', 'triangle', 'ramp', 'square', 'curve'] as const;

/** Bipolar LFO output for a phase in [0, 1). `curve` is the channel's breakpoint curve. */
export function lfoShape(phase: number, shape: number, curve: number): number {
  switch (shape) {
    case LfoShape.Curve:
      return 2 * evalCurve(curve, phase) - 1;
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
