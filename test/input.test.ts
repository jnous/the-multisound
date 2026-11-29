import { describe, expect, it } from 'vitest';
import { InputController, RAMP, type Key } from '../src/input/controller';
import type { Action } from '../src/state/actions';

const key = (code: string, mods: Partial<Key> = {}): Key =>
  ({ code, shift: false, alt: false, ctrl: false, meta: false, repeat: false, ...mods });

function setup() {
  const actions: Action[] = [];
  const input = new InputController((a) => actions.push(a));
  return { input, actions };
}

describe('input layer', () => {
  it('number keys select channels, shift+number toggles mute', () => {
    const { input, actions } = setup();
    input.keyDown(key('Digit3'), 0);
    input.keyDown(key('Digit2', { shift: true }), 0);
    expect(actions).toEqual([{ type: 'selectChannel', channel: 2 }, { type: 'toggleMute', channel: 1 }]);
  });

  it('letter keys select parameters', () => {
    const { input, actions } = setup();
    expect(input.keyDown(key('KeyS'), 0)).toBe(true);
    expect(actions).toEqual([{ type: 'selectParam', keys: ['cutoff'] }]);
  });

  it('adjust keys step with modifier-dependent size', () => {
    const { input, actions } = setup();
    input.keyDown(key('Equal'), 0);
    input.keyDown(key('Minus', { shift: true }), 0);
    input.keyDown(key('ArrowUp', { alt: true }), 0);
    expect(actions).toEqual([
      { type: 'adjust', dir: 1, step: 'normal' },
      { type: 'adjust', dir: -1, step: 'coarse' },
      { type: 'adjust', dir: 1, step: 'fine' },
    ]);
  });

  it('ignores ctrl/meta combinations and leaves them to the browser', () => {
    const { input, actions } = setup();
    expect(input.keyDown(key('KeyW', { ctrl: true }), 0)).toBe(false);
    expect(input.keyDown(key('KeyR', { meta: true }), 0)).toBe(false);
    expect(actions).toEqual([]);
  });

  it('ignores OS key repeat but still claims the key', () => {
    const { input, actions } = setup();
    expect(input.keyDown(key('Equal', { repeat: true }), 0)).toBe(true);
    expect(actions).toEqual([]);
  });

  it('hold-to-ramp: repeats after the delay and accelerates; stops on keyup', () => {
    const { input, actions } = setup();
    input.keyDown(key('Equal'), 0);
    input.tick(RAMP.delay - 1);
    expect(actions.length).toBe(1);
    input.tick(RAMP.delay);
    expect(actions.length).toBe(2);
    // count repeats in two equal windows: the later window has more (acceleration)
    input.tick(RAMP.delay + 500);
    const first = actions.length;
    input.tick(RAMP.delay + 1000);
    expect(actions.length - first).toBeGreaterThan(first - 2);
    input.keyUp({ code: 'Equal' });
    const n = actions.length;
    input.tick(10_000);
    expect(actions.length).toBe(n);
  });

  it('releaseAll stops a ramp when focus is lost', () => {
    const { input, actions } = setup();
    input.keyDown(key('Minus'), 0);
    input.releaseAll();
    input.tick(5000);
    expect(actions.length).toBe(1);
  });

  it('typed values: Enter, digits, decimal, Enter', () => {
    const { input, actions } = setup();
    for (const c of ['Enter', 'Digit4', 'Digit4', 'Period', 'Digit5', 'Enter']) input.keyDown(key(c), 0);
    expect(actions.at(-1)).toEqual({ type: 'setValue', value: 44.5 });
    expect(actions.filter((a) => a.type === 'selectChannel')).toEqual([]); // digits did not select channels
  });

  it('typed values: negative, backspace, escape cancels', () => {
    const { input, actions } = setup();
    for (const c of ['Enter', 'Minus', 'Digit1', 'Digit2', 'Backspace', 'Enter']) input.keyDown(key(c), 0);
    expect(actions.at(-1)).toEqual({ type: 'setValue', value: -1 });
    actions.length = 0;
    for (const c of ['Enter', 'Digit5', 'Escape']) input.keyDown(key(c), 0);
    expect(actions.some((a) => a.type === 'setValue')).toBe(false);
    expect(actions.at(-1)).toEqual({ type: 'entry', text: null });
  });

  it('snapshot prefixes: comma recalls, period stores', () => {
    const { input, actions } = setup();
    for (const c of ['Comma', 'Digit3', 'Period', 'Digit1']) input.keyDown(key(c), 0);
    expect(actions.filter((a) => a.type.startsWith('snapshot'))).toEqual([
      { type: 'snapshotRecall', slot: 2 }, { type: 'snapshotStore', slot: 0 },
    ]);
  });

  it('space triggers the selected channel', () => {
    const { input, actions } = setup();
    input.keyDown(key('Space'), 0);
    expect(actions).toEqual([{ type: 'triggerSelected' }]);
  });
});
