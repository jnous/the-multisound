import { describe, expect, it } from 'vitest';
import { CH } from '../src/params/spec';
import { FACTORY_PRESETS } from '../src/presets';
import { App } from '../src/state/app';
import { Library, type KeyValueStorage } from '../src/state/library';
import { ParamStore } from '../src/state/store';

const memory = (): KeyValueStorage & { data: Map<string, string> } => {
  const data = new Map<string, string>();
  return { data, getItem: (k) => data.get(k) ?? null, setItem: (k, v) => void data.set(k, v) };
};

function setup(storage = memory()) {
  const store = new ParamStore(4);
  const lib = new Library(storage, FACTORY_PRESETS);
  const app = new App(store, {
    trigger: () => {},
    snapshotStore: (slot) => lib.storeSnapshot(slot, store.values()),
    snapshotRecall: (slot) => { const v = lib.snapshot(slot); if (v) store.load(v); },
  });
  return { store, lib, app, storage };
}

describe('snapshots', () => {
  it('store and recall restore every parameter', () => {
    const { store, app } = setup();
    store.set(2, CH.pitch, 330);
    app.dispatch({ type: 'snapshotStore', slot: 0 });
    store.set(2, CH.pitch, 500);
    store.set(1, CH.cutoff, 100);
    app.dispatch({ type: 'snapshotRecall', slot: 0 });
    expect(store.get(2, CH.pitch)).toBe(330);
    expect(store.get(1, CH.cutoff)).not.toBe(100);
  });

  it('recalling an empty slot changes nothing', () => {
    const { store, app } = setup();
    store.set(0, CH.pitch, 330);
    app.dispatch({ type: 'snapshotRecall', slot: 5 });
    expect(store.get(0, CH.pitch)).toBe(330);
  });

  it('persist across sessions', () => {
    const a = setup();
    a.store.set(0, CH.pitch, 123);
    a.app.dispatch({ type: 'snapshotStore', slot: 3 });
    const b = setup(a.storage);
    b.app.dispatch({ type: 'snapshotRecall', slot: 3 });
    expect(b.store.get(0, CH.pitch)).toBe(123);
  });

  it('survive corrupt storage', () => {
    const storage = memory();
    storage.setItem('multisound.snapshots', '{not json');
    expect(new Library(storage, {}).snapshot(0)).toBeNull();
  });
});

describe('presets', () => {
  it('save, list, load, delete user presets', () => {
    const { store, lib } = setup();
    store.set(0, CH.pitch, 77);
    expect(lib.savePreset('mine', store.values())).toBe(true);
    expect(lib.presetNames()).toContain('mine');
    store.load(lib.preset('Init')!);
    expect(store.get(0, CH.pitch)).not.toBe(77);
    store.load(lib.preset('mine')!);
    expect(store.get(0, CH.pitch)).toBe(77);
    lib.deletePreset('mine');
    expect(lib.presetNames()).not.toContain('mine');
  });

  it('factory presets cannot be overwritten or deleted', () => {
    const { store, lib } = setup();
    expect(lib.savePreset('Init', store.values())).toBe(false);
    lib.deletePreset('Init');
    expect(lib.presetNames()).toContain('Init');
    expect(lib.isFactory('Init')).toBe(true);
  });
});
