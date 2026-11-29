import type { ParamValues } from './store';

export const SNAPSHOT_SLOTS = 8;

/** The subset of the Web Storage API the library needs (injectable for tests). */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const SNAPSHOTS_KEY = 'multisound.snapshots';
const PRESETS_KEY = 'multisound.presets';

function read<T>(storage: KeyValueStorage, key: string, fallback: T): T {
  try {
    const raw = storage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback; // corrupt storage must not break startup
  }
}

/**
 * Snapshots (8 quick slots for performance) and user presets (named),
 * both persisted. Factory presets are read-only and live in code.
 */
export class Library {
  readonly snapshots: (ParamValues | null)[];
  readonly userPresets: Record<string, ParamValues>;

  constructor(private readonly storage: KeyValueStorage, readonly factory: Readonly<Record<string, ParamValues>>) {
    const saved = read<(ParamValues | null)[]>(storage, SNAPSHOTS_KEY, []);
    this.snapshots = Array.from({ length: SNAPSHOT_SLOTS }, (_, i) => saved[i] ?? null);
    this.userPresets = read<Record<string, ParamValues>>(storage, PRESETS_KEY, {});
  }

  storeSnapshot(slot: number, values: ParamValues): void {
    if (slot < 0 || slot >= SNAPSHOT_SLOTS) return;
    this.snapshots[slot] = values;
    this.storage.setItem(SNAPSHOTS_KEY, JSON.stringify(this.snapshots));
  }

  snapshot(slot: number): ParamValues | null {
    return this.snapshots[slot] ?? null;
  }

  /** All preset names: factory first, then user presets. */
  presetNames(): string[] {
    return [...Object.keys(this.factory), ...Object.keys(this.userPresets).filter((n) => !(n in this.factory))];
  }

  preset(name: string): ParamValues | null {
    return this.userPresets[name] ?? this.factory[name] ?? null;
  }

  isFactory(name: string): boolean {
    return name in this.factory && !(name in this.userPresets);
  }

  /** Save a user preset. Factory names cannot be overwritten. */
  savePreset(name: string, values: ParamValues): boolean {
    if (!name || name in this.factory) return false;
    this.userPresets[name] = values;
    this.storage.setItem(PRESETS_KEY, JSON.stringify(this.userPresets));
    return true;
  }

  deletePreset(name: string): void {
    if (!(name in this.userPresets)) return;
    delete this.userPresets[name];
    this.storage.setItem(PRESETS_KEY, JSON.stringify(this.userPresets));
  }
}
