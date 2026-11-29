/**
 * The cycle primitive: a phase in [0, 1) that wraps at 1. One module covers
 * clocks (trigger on wrap), LFOs (phase through a waveform) and looping
 * envelopes (phase through a breakpoint curve).
 */
export class Cycle {
  phase = 0;
  /** True for the one sample in which the cycle wrapped or was reset. */
  triggered = false;

  /** Free-running advance by `inc` = rate / sampleRate. */
  advance(inc: number): void {
    let p = this.phase + inc;
    this.triggered = p >= 1;
    if (this.triggered) p -= Math.floor(p);
    this.phase = p;
  }

  reset(): void {
    this.phase = 0;
    this.triggered = true;
  }
}

/**
 * A cycle bound to the master clock (ADR 0003): its position is derived from
 * the master beat count, so bound clocks never drift apart.
 * `ratio` is triggers per beat. A ratio change re-derives the phase without
 * firing, so stepped rate modulation cannot cause spurious triggers.
 */
export class BoundClock {
  readonly cycle = new Cycle();
  private origin = 0;
  private lastCount = -1;
  private lastRatio = NaN;

  update(beats: number, ratio: number): void {
    const pos = (beats - this.origin) * ratio;
    const count = Math.floor(pos);
    const c = this.cycle;
    c.triggered = ratio === this.lastRatio && count > this.lastCount;
    if (ratio !== this.lastRatio && this.lastCount < 0) c.triggered = true; // first sample
    this.lastRatio = ratio;
    this.lastCount = count;
    c.phase = pos - count;
  }

  /** Restart the cycle at the current master position and fire. */
  reset(beats: number): void {
    this.origin = beats;
    this.lastCount = 0;
    this.cycle.reset();
  }
}
