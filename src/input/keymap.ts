/**
 * Physical key layout (ADR 0004). Bound by KeyboardEvent.code, so it is the
 * same on any keyboard language. Rows follow the signal chain.
 * A key bound to several params cycles through them on repeated presses.
 */
export const PARAM_KEYS: Record<string, readonly string[]> = {
  // oscillator / clock
  KeyQ: ['wave'], KeyW: ['pitch'], KeyE: ['quantize'], KeyR: ['reset'], KeyT: ['ratio'], KeyY: ['curve'],
  // filter
  KeyA: ['filter'], KeyS: ['cutoff'], KeyD: ['resonance'], KeyF: ['envAmount'], KeyG: ['fAttack'], KeyH: ['fDecay'],
  // amplifier
  KeyZ: ['level'], KeyX: ['attack'], KeyC: ['decay'],
  // LFOs and modulation slots (cycling groups)
  KeyU: ['lfo1Rate', 'lfo1Shape'],
  KeyI: ['lfo2Rate', 'lfo2Shape'],
  KeyM: ['m1Source', 'm1Target', 'm1Depth', 'm2Source', 'm2Target', 'm2Depth',
    'm3Source', 'm3Target', 'm3Depth', 'm4Source', 'm4Target', 'm4Depth'],
};

export const DECREMENT_KEYS = new Set(['Minus', 'ArrowDown', 'NumpadSubtract', 'F13']);
export const INCREMENT_KEYS = new Set(['Equal', 'ArrowUp', 'NumpadAdd', 'F14']);

export const TRIGGER_KEY = 'Space';
export const ENTRY_KEY = 'Enter';
export const CANCEL_KEY = 'Escape';
export const SNAPSHOT_RECALL_KEY = 'Comma';
export const SNAPSHOT_STORE_KEY = 'Period';

/** Digit1..Digit9 → 0..8; null for other codes. */
export function digitOf(code: string): number | null {
  const m = /^(?:Digit|Numpad)([0-9])$/.exec(code);
  return m ? Number(m[1]) : null;
}

/** Reverse lookup for the display: param key → key label. */
export function keyLabelFor(param: string): string | null {
  for (const [code, params] of Object.entries(PARAM_KEYS))
    if (params.includes(param)) return code.replace('Key', '');
  return null;
}
