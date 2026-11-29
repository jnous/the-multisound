import type { Action, StepSize } from '../state/actions';
import {
  CANCEL_KEY, DECREMENT_KEYS, ENTRY_KEY, INCREMENT_KEYS, PARAM_KEYS,
  SNAPSHOT_RECALL_KEY, SNAPSHOT_STORE_KEY, TRIGGER_KEY, digitOf,
} from './keymap';

export interface Key {
  code: string;
  shift: boolean;
  alt: boolean;
  ctrl: boolean;
  meta: boolean;
  /** OS auto-repeat; ignored, hold-to-ramp is timed here instead. */
  repeat: boolean;
}

/** Hold-to-ramp timing (ms). */
export const RAMP = { delay: 350, interval: 110, minInterval: 15, accel: 0.88 };

interface Hold { code: string; dir: 1 | -1; step: StepSize; next: number; interval: number }

/**
 * Raw key events → abstract actions. The only module that knows about keys.
 * Time is passed in, so behaviour is deterministic under test.
 */
export class InputController {
  private hold: Hold | null = null;
  private entry: string | null = null;
  private prefix: string | null = null;

  constructor(private readonly emit: (a: Action) => void) {}

  /** Returns true when the key was handled (caller should preventDefault). */
  keyDown(k: Key, now: number): boolean {
    if (k.ctrl || k.meta) return false; // browser-reserved, never claim
    if (k.repeat) return this.claims(k);

    if (this.entry !== null) return this.entryKey(k);
    if (this.prefix !== null) return this.prefixKey(k);

    const digit = digitOf(k.code);
    if (digit !== null && digit >= 1) {
      this.emit(k.shift ? { type: 'toggleMute', channel: digit - 1 } : { type: 'selectChannel', channel: digit - 1 });
      return true;
    }
    const params = PARAM_KEYS[k.code];
    if (params) {
      this.emit({ type: 'selectParam', keys: params });
      return true;
    }
    const dir = DECREMENT_KEYS.has(k.code) ? -1 : INCREMENT_KEYS.has(k.code) ? 1 : 0;
    if (dir) {
      const step: StepSize = k.shift ? 'coarse' : k.alt ? 'fine' : 'normal';
      this.emit({ type: 'adjust', dir, step });
      this.hold = { code: k.code, dir, step, next: now + RAMP.delay, interval: RAMP.interval };
      return true;
    }
    switch (k.code) {
      case TRIGGER_KEY:
        this.emit({ type: 'triggerSelected' });
        return true;
      case ENTRY_KEY:
        this.setEntry('');
        return true;
      case SNAPSHOT_RECALL_KEY:
      case SNAPSHOT_STORE_KEY:
        this.setPrefix(k.code === SNAPSHOT_STORE_KEY ? 'store' : 'recall');
        return true;
      case CANCEL_KEY:
        return true;
    }
    return false;
  }

  keyUp(k: Pick<Key, 'code'>): void {
    if (this.hold?.code === k.code) this.hold = null;
  }

  /** Advance hold-to-ramp; call every frame. */
  tick(now: number): void {
    const h = this.hold;
    if (!h) return;
    while (now >= h.next) {
      this.emit({ type: 'adjust', dir: h.dir, step: h.step });
      h.interval = Math.max(RAMP.minInterval, h.interval * RAMP.accel);
      h.next += h.interval;
    }
  }

  /** Window lost focus: key-ups will not arrive. */
  releaseAll(): void {
    this.hold = null;
  }

  private claims(k: Key): boolean {
    return digitOf(k.code) !== null || k.code in PARAM_KEYS || DECREMENT_KEYS.has(k.code) || INCREMENT_KEYS.has(k.code)
      || [TRIGGER_KEY, ENTRY_KEY, CANCEL_KEY, SNAPSHOT_RECALL_KEY, SNAPSHOT_STORE_KEY].includes(k.code);
  }

  private setEntry(text: string | null): void {
    this.entry = text;
    this.emit({ type: 'entry', text });
  }

  private setPrefix(p: string | null): void {
    this.prefix = p;
    this.emit({ type: 'prefix', prefix: p });
  }

  private entryKey(k: Key): boolean {
    const text = this.entry!;
    const digit = digitOf(k.code);
    if (digit !== null) this.setEntry(text + digit);
    else if ((k.code === 'Period' || k.code === 'NumpadDecimal') && !text.includes('.')) this.setEntry(text + '.');
    else if ((k.code === 'Minus' || k.code === 'NumpadSubtract') && text === '') this.setEntry('-');
    else if (k.code === 'Backspace') this.setEntry(text.slice(0, -1));
    else if (k.code === CANCEL_KEY) this.setEntry(null);
    else if (k.code === ENTRY_KEY || k.code === 'NumpadEnter') {
      const v = Number(text);
      this.setEntry(null);
      if (text !== '' && text !== '-' && Number.isFinite(v)) this.emit({ type: 'setValue', value: v });
    }
    return true; // entry mode swallows everything
  }

  private prefixKey(k: Key): boolean {
    const digit = digitOf(k.code);
    const p = this.prefix;
    this.setPrefix(null);
    if (digit !== null && digit >= 1)
      this.emit({ type: p === 'store' ? 'snapshotStore' : 'snapshotRecall', slot: digit - 1 });
    return true;
  }
}
