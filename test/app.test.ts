import { describe, expect, it } from 'vitest';
import { CH, CHANNEL_SPECS, GL, denormalize, normalize } from '../src/params/spec';
import { App } from '../src/state/app';
import { GLOBAL, ParamStore } from '../src/state/store';

const setup = (channels = 2) => {
  const store = new ParamStore(channels);
  const triggered: number[] = [];
  const app = new App(store, { trigger: (c) => triggered.push(c) });
  return { store, app, triggered };
};

describe('params', () => {
  it('normalize/denormalize round-trip for every spec', () => {
    for (const s of CHANNEL_SPECS)
      for (const v of [s.min, s.default, s.max])
        expect(denormalize(s, normalize(s, v))).toBeCloseTo(v, 6);
  });
});

describe('app actions', () => {
  it('pitch steps by a semitone, coarse by an octave', () => {
    const { store, app } = setup();
    app.dispatch({ type: 'selectParam', keys: ['pitch'] });
    const p0 = store.get(0, CH.pitch);
    app.dispatch({ type: 'adjust', dir: 1, step: 'normal' });
    expect(store.get(0, CH.pitch) / p0).toBeCloseTo(2 ** (1 / 12), 6);
    app.dispatch({ type: 'adjust', dir: -1, step: 'normal' });
    app.dispatch({ type: 'adjust', dir: 1, step: 'coarse' });
    expect(store.get(0, CH.pitch) / p0).toBeCloseTo(2, 6);
  });

  it('adjust affects only the selected channel and clamps to range', () => {
    const { store, app } = setup();
    app.dispatch({ type: 'selectChannel', channel: 1 });
    app.dispatch({ type: 'selectParam', keys: ['level'] });
    for (let i = 0; i < 50; i++) app.dispatch({ type: 'adjust', dir: 1, step: 'coarse' });
    expect(store.get(1, CH.level)).toBe(1);
    expect(store.get(0, CH.level)).toBe(CHANNEL_SPECS[CH.level].default);
  });

  it('setValue sets the exact value', () => {
    const { store, app } = setup();
    app.dispatch({ type: 'selectParam', keys: ['pitch'] });
    app.dispatch({ type: 'setValue', value: 440 });
    expect(store.get(0, CH.pitch)).toBe(440);
  });

  it('ignores selecting a channel that does not exist', () => {
    const { app } = setup(2);
    app.dispatch({ type: 'selectChannel', channel: 5 });
    expect(app.ui.channel).toBe(0);
  });

  it('selectParam cycles within a group', () => {
    const { app } = setup();
    app.dispatch({ type: 'selectParam', keys: ['level'] });
    app.dispatch({ type: 'selectParam', keys: ['pitch', 'level'] });
    expect(app.ui.param).toBe('pitch'); // current param in group → next (wraps)
    app.dispatch({ type: 'selectParam', keys: ['pitch', 'level'] });
    expect(app.ui.param).toBe('level');
    app.dispatch({ type: 'selectParam', keys: ['pitch'] });
    app.dispatch({ type: 'selectParam', keys: ['level', 'pitch'] });
    expect(app.ui.param).toBe('level'); // wraps
  });

  it('global adjust and store notifications', () => {
    const { store, app } = setup();
    const seen: [number, number, number][] = [];
    store.subscribe((c, i, v) => seen.push([c, i, v]));
    app.dispatch({ type: 'adjustGlobal', key: 'volume', dir: 1, step: 'coarse' });
    expect(seen).toEqual([[GLOBAL, GL.volume, store.get(GLOBAL, GL.volume)]]);
  });

  it('triggerSelected triggers the selected channel', () => {
    const { app, triggered } = setup();
    app.dispatch({ type: 'selectChannel', channel: 1 });
    app.dispatch({ type: 'triggerSelected' });
    expect(triggered).toEqual([1]);
  });

  it('load resets anything missing to defaults', () => {
    const s = setup().store;
    s.set(0, CH.pitch, 330);
    s.load({ global: {}, channels: [] });
    expect(s.get(0, CH.pitch)).toBe(CHANNEL_SPECS[CH.pitch].default);
  });

  it('values/load round-trip', () => {
    const a = setup().store;
    a.set(1, CH.pitch, 330);
    const b = setup().store;
    b.load(a.values());
    expect(b.get(1, CH.pitch)).toBe(330);
  });
});
