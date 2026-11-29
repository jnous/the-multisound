import { CHANNEL_SPECS, GLOBAL_SPECS, clampValue, type ParamSpec } from '../params/spec';

/** Address of a parameter: channel index, or -1 for global. */
export const GLOBAL = -1;

export type ParamListener = (channel: number, index: number, value: number) => void;

/** Plain-data copy of every parameter value, for snapshots and presets. */
export interface ParamValues {
  global: Record<string, number>;
  channels: Record<string, number>[];
}

/** Single source of truth for parameter values. */
export class ParamStore {
  private readonly global: Float64Array;
  private readonly channels: Float64Array[];
  private readonly listeners = new Set<ParamListener>();

  constructor(readonly channelCount: number) {
    this.global = Float64Array.from(GLOBAL_SPECS, (s) => s.default);
    this.channels = Array.from({ length: channelCount }, () => Float64Array.from(CHANNEL_SPECS, (s) => s.default));
  }

  spec(channel: number, index: number): ParamSpec {
    return channel === GLOBAL ? GLOBAL_SPECS[index] : CHANNEL_SPECS[index];
  }

  get(channel: number, index: number): number {
    return channel === GLOBAL ? this.global[index] : this.channels[channel][index];
  }

  set(channel: number, index: number, value: number): void {
    const v = clampValue(this.spec(channel, index), value);
    const arr = channel === GLOBAL ? this.global : this.channels[channel];
    if (arr[index] === v) return;
    arr[index] = v;
    for (const l of this.listeners) l(channel, index, v);
  }

  subscribe(l: ParamListener): () => void {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  }

  /** Call `fn` for every parameter with its current value. */
  forEach(fn: ParamListener): void {
    this.global.forEach((v, i) => fn(GLOBAL, i, v));
    this.channels.forEach((arr, c) => arr.forEach((v, i) => fn(c, i, v)));
  }

  values(): ParamValues {
    const rec = (specs: readonly ParamSpec[], arr: Float64Array) =>
      Object.fromEntries(specs.map((s, i) => [s.key, arr[i]]));
    return { global: rec(GLOBAL_SPECS, this.global), channels: this.channels.map((a) => rec(CHANNEL_SPECS, a)) };
  }

  /** Load values by key; unknown keys are ignored and missing ones keep their value. */
  load(values: ParamValues): void {
    GLOBAL_SPECS.forEach((s, i) => s.key in values.global && this.set(GLOBAL, i, values.global[s.key]));
    values.channels.slice(0, this.channelCount).forEach((rec, c) =>
      CHANNEL_SPECS.forEach((s, i) => s.key in rec && this.set(c, i, rec[s.key])));
  }
}
