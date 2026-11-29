import { CH, CHANNEL_SPECS, GL, denormalize, normalize, type ParamSpec } from '../params/spec';
import type { Action, StepSize } from './actions';
import { GLOBAL, ParamStore } from './store';

/** Selection and entry state for the UI; not sound parameters. */
export interface UiState {
  channel: number;
  param: string;
  /** Text typed in value-entry mode, or null when not entering. */
  entry: string | null;
  /** Pending two-key command prefix (e.g. snapshot store/recall), or null. */
  prefix: string | null;
}

export interface Effects {
  trigger(channel: number): void;
  snapshotStore?(slot: number): void;
  snapshotRecall?(slot: number): void;
  loadPreset?(name: string): void;
  savePreset?(name: string): void;
  deletePreset?(name: string): void;
}

export function stepValue(spec: ParamSpec, value: number, dir: 1 | -1, step: StepSize): number {
  if (spec.scale === 'enum' || spec.scale === 'bool') return value + dir;
  return denormalize(spec, normalize(spec, value) + dir * spec.steps[step]);
}

/** Applies actions to the store and UI state. */
export class App {
  readonly ui: UiState = { channel: 0, param: CHANNEL_SPECS[0].key, entry: null, prefix: null };
  private readonly uiListeners = new Set<() => void>();

  constructor(readonly store: ParamStore, private readonly effects: Effects) {}

  onUiChange(l: () => void): void {
    this.uiListeners.add(l);
  }

  dispatch(a: Action): void {
    const ui = this.ui;
    const ch = ui.channel;
    const pi = CH[ui.param];
    switch (a.type) {
      case 'selectChannel':
        if (a.channel < this.store.channelCount) ui.channel = a.channel;
        break;
      case 'selectParam': {
        const keys = a.keys.filter((k) => k in CH);
        if (!keys.length) return;
        const at = keys.indexOf(ui.param);
        ui.param = keys[(at + 1) % keys.length];
        break;
      }
      case 'adjust':
        this.store.set(ch, pi, stepValue(CHANNEL_SPECS[pi], this.store.get(ch, pi), a.dir, a.step));
        return;
      case 'adjustGlobal': {
        const gi = GL[a.key];
        if (gi === undefined) return;
        this.store.set(GLOBAL, gi, stepValue(this.store.spec(GLOBAL, gi), this.store.get(GLOBAL, gi), a.dir, a.step));
        return;
      }
      case 'setValue': {
        const s = CHANNEL_SPECS[pi];
        this.store.set(ch, pi, s.scale === 'enum' ? a.value - 1 : a.value);
        return;
      }
      case 'entry':
        ui.entry = a.text;
        break;
      case 'prefix':
        ui.prefix = a.prefix;
        break;
      case 'toggleMute':
        if (a.channel < this.store.channelCount && 'mute' in CH)
          this.store.set(a.channel, CH.mute, this.store.get(a.channel, CH.mute) ? 0 : 1);
        return;
      case 'trigger':
        this.effects.trigger(a.channel);
        return;
      case 'triggerSelected':
        this.effects.trigger(ch);
        return;
      case 'snapshotStore':
        this.effects.snapshotStore?.(a.slot);
        break;
      case 'snapshotRecall':
        this.effects.snapshotRecall?.(a.slot);
        break; // UI shows the active slot
      case 'loadPreset':
        this.effects.loadPreset?.(a.name);
        break;
      case 'savePreset':
        this.effects.savePreset?.(a.name);
        break;
      case 'deletePreset':
        this.effects.deletePreset?.(a.name);
        break;
    }
    for (const l of this.uiListeners) l();
  }
}
