import { WAVE_NAMES } from '../dsp/oscillator';
import { FILTER_NAMES } from '../dsp/svf';
import { MAX_CHANNELS } from '../dsp/pool';
import { CURVE_NAMES } from '../dsp/curve';
import { LFO_SHAPE_NAMES, MOD_SLOTS, SOURCE_NAMES, TARGET_NAMES } from '../dsp/modulation';

/** Parameter metadata shared by the engine, the store and the UI. */

export type Scale = 'lin' | 'exp' | 'enum' | 'bool';

export interface ParamSpec {
  key: string;
  label: string;
  min: number;
  max: number;
  default: number;
  scale: Scale;
  unit: string;
  /** Step sizes in normalized units (0..1 across the range); enum/bool step by one option. */
  steps: { fine: number; normal: number; coarse: number };
  /** Option labels for enum/bool params. */
  options?: readonly string[];
}

const lin = (key: string, label: string, min: number, max: number, def: number, unit = ''): ParamSpec => ({
  key, label, min, max, default: def, scale: 'lin', unit,
  steps: { fine: 0.002, normal: 0.01, coarse: 0.1 },
});

const exp = (key: string, label: string, min: number, max: number, def: number, unit = ''): ParamSpec => ({
  key, label, min, max, default: def, scale: 'exp', unit,
  steps: { fine: 0.002, normal: 0.01, coarse: 0.1 },
});

/** Pitch steps: fine = 10 cents, normal = 1 semitone, coarse = 1 octave. */
const PITCH_OCTAVES = 7;
const pitch: ParamSpec = {
  key: 'pitch', label: 'pitch', min: 27.5, max: 27.5 * 2 ** PITCH_OCTAVES, default: 220,
  scale: 'exp', unit: 'Hz',
  steps: { fine: 1 / (PITCH_OCTAVES * 120), normal: 1 / (PITCH_OCTAVES * 12), coarse: 1 / PITCH_OCTAVES },
};

const choice = (key: string, label: string, options: readonly string[], def = 0): ParamSpec => ({
  key, label, min: 0, max: options.length - 1, default: def, scale: 'enum', unit: '', options,
  steps: { fine: 1, normal: 1, coarse: 1 },
});

/** Clock ratios to the master beat (ADR 0003), as triggers per beat. */
export const RATIOS = [1 / 4, 1 / 3, 1 / 2, 2 / 3, 1, 3 / 2, 2, 3, 4, 6, 8] as const;
const RATIO_LABELS = ['1/4', '1/3', '1/2', '2/3', '1', '3/2', '2', '3', '4', '6', '8'];

const toggle = (key: string, label: string, def = 0): ParamSpec => ({ ...choice(key, label, ['off', 'on'], def), scale: 'bool' });

export const CHANNEL_SPECS: readonly ParamSpec[] = [
  choice('wave', 'wave', WAVE_NAMES),
  pitch,
  toggle('quantize', 'quantize'),
  choice('ratio', 'clock ×', RATIO_LABELS, RATIO_LABELS.indexOf('1')),
  // options cover the engine's whole pool; the store limits them to existing channels
  choice('reset', 'reset by', ['off', ...Array.from({ length: MAX_CHANNELS }, (_, i) => `ch ${i + 1}`)]),
  choice('curve', 'curve', CURVE_NAMES),
  choice('filter', 'filter', FILTER_NAMES),
  exp('cutoff', 'cutoff', 20, 20000, 2000, 'Hz'),
  lin('resonance', 'resonance', 0, 1, 0.2),
  lin('envAmount', 'f env amt', -6, 6, 0, 'oct'),
  exp('fAttack', 'f attack', 0.001, 2, 0.001, 's'),
  exp('fDecay', 'f decay', 0.01, 8, 0.2, 's'),
  lin('level', 'level', 0, 1, 0.7),
  toggle('mute', 'mute'),
  exp('attack', 'attack', 0.001, 2, 0.003, 's'),
  exp('decay', 'decay', 0.01, 8, 0.3, 's'),
  exp('lfo1Rate', 'lfo 1 rate', 0.02, 20, 1, 'Hz'),
  choice('lfo1Shape', 'lfo 1 shape', LFO_SHAPE_NAMES),
  exp('lfo2Rate', 'lfo 2 rate', 0.02, 20, 0.25, 'Hz'),
  choice('lfo2Shape', 'lfo 2 shape', LFO_SHAPE_NAMES),
  ...Array.from({ length: MOD_SLOTS }, (_, i) => [
    choice(`m${i + 1}Source`, `mod ${i + 1} src`, SOURCE_NAMES),
    choice(`m${i + 1}Target`, `mod ${i + 1} dst`, TARGET_NAMES),
    lin(`m${i + 1}Depth`, `mod ${i + 1} depth`, -1, 1, 0),
  ]).flat(),
];

export const GLOBAL_SPECS: readonly ParamSpec[] = [
  { ...lin('tempo', 'tempo', 40, 240, 120, 'BPM'), steps: { fine: 0.1 / 200, normal: 1 / 200, coarse: 10 / 200 } },
  lin('volume', 'volume', 0, 1, 0.5),
];

function indexOf(specs: readonly ParamSpec[]): Record<string, number> {
  return Object.fromEntries(specs.map((s, i) => [s.key, i]));
}

export const CH = indexOf(CHANNEL_SPECS);
export const GL = indexOf(GLOBAL_SPECS);

/** Normalized [0,1] position of a native value. */
export function normalize(s: ParamSpec, v: number): number {
  if (s.scale === 'exp') return Math.log(v / s.min) / Math.log(s.max / s.min);
  return (v - s.min) / (s.max - s.min);
}

/** Native value at a normalized [0,1] position. */
export function denormalize(s: ParamSpec, n: number): number {
  if (s.scale === 'exp') return s.min * (s.max / s.min) ** n;
  return s.min + n * (s.max - s.min);
}

export function clampValue(s: ParamSpec, v: number): number {
  const c = Math.min(s.max, Math.max(s.min, v));
  return s.scale === 'enum' || s.scale === 'bool' ? Math.round(c) : c;
}
