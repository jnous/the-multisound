import { CHANNEL_SPECS, GLOBAL_SPECS, type ParamSpec } from './params/spec';
import type { ParamValues } from './state/store';

type Patch = Record<string, number | string>;

/** Patches may name enum options by label ('saw', '3/2', 'lfo 1'); resolve them to indices. */
function resolve(specs: readonly ParamSpec[], patch: Patch): Record<string, number> {
  return Object.fromEntries(Object.entries(patch).map(([k, v]) => {
    if (typeof v === 'number') return [k, v];
    const spec = specs.find((s) => s.key === k);
    const i = spec?.options?.indexOf(v) ?? -1;
    if (i < 0) throw new Error(`preset: ${k} has no option "${v}"`);
    return [k, i];
  }));
}

function preset(global: Patch, channels: Patch[]): ParamValues {
  return { global: resolve(GLOBAL_SPECS, global), channels: channels.map((c) => resolve(CHANNEL_SPECS, c)) };
}

/** Factory presets. Anything not listed is at its default. */
export const FACTORY_PRESETS: Record<string, ParamValues> = {
  Init: preset({}, []),
  'Minor machine': preset({ tempo: 112, volume: 0.5 }, [
    // kick: sine with a fast pitch drop from the filter envelope
    { wave: 'sine', pitch: 55, ratio: '1', cutoff: 20000, decay: 0.35, level: 0.9, fDecay: 0.06,
      m1Source: 'filter env', m1Target: 'pitch', m1Depth: 0.5 },
    // bass arpeggio: quantized saw, slow triangle LFO stepping through A minor
    { wave: 'saw', pitch: 110, quantize: 1, ratio: '2', cutoff: 300, resonance: 0.5, envAmount: 3, fDecay: 0.15,
      decay: 0.25, level: 0.5, lfo1Rate: 0.13, lfo1Shape: 'triangle', m1Source: 'lfo 1', m1Target: 'pitch', m1Depth: 0.5 },
    // bleeps: ×3/2 clock re-aligned to the kick every beat
    { wave: 'square', pitch: 880, quantize: 1, ratio: '3/2', reset: 'ch 1', filter: 'highpass', cutoff: 600,
      decay: 0.08, level: 0.25, lfo1Rate: 0.5, lfo1Shape: 'ramp', m1Source: 'lfo 1', m1Target: 'pitch', m1Depth: 0.25 },
    // pad: slow triangle with a drifting filter
    { wave: 'triangle', pitch: 220, quantize: 1, ratio: '1/4', attack: 0.4, decay: 3, cutoff: 800, level: 0.35,
      lfo1Rate: 0.1, m1Source: 'lfo 1', m1Target: 'cutoff', m1Depth: 0.3 },
  ]),
};

export const DEFAULT_PRESET = 'Minor machine';
