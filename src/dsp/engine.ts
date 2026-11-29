import { CH, GLOBAL_SPECS, GL } from '../params/spec';
import { Channel } from './channel';
import { MAX_CHANNELS } from './pool';
import { Smoother } from './smoother';

const SMOOTH_SECONDS = 0.01;

export class Engine {
  readonly global = Float64Array.from(GLOBAL_SPECS, (s) => s.default);
  private readonly channels: Channel[];
  private readonly muteGain: Smoother[];
  private readonly resetDone = new Uint8Array(MAX_CHANNELS);
  private readonly volume: Smoother;
  /** Number of channels currently playing; the rest of the pool is idle. */
  active: number;
  /** Master clock position in beats. */
  beats = 0;

  constructor(readonly sampleRate: number, channelCount = 1) {
    this.active = Math.min(MAX_CHANNELS, channelCount);
    this.channels = Array.from({ length: MAX_CHANNELS }, () => new Channel(sampleRate));
    this.muteGain = Array.from({ length: MAX_CHANNELS }, () => new Smoother(sampleRate, SMOOTH_SECONDS, 1));
    this.volume = new Smoother(sampleRate, SMOOTH_SECONDS, this.global[GL.volume]);
  }

  /** Set a parameter. `channel` -1 addresses the global parameters. */
  setParam(channel: number, index: number, value: number): void {
    if (channel < 0) this.global[index] = value;
    else if (channel < MAX_CHANNELS) this.channels[channel].p[index] = value;
  }

  /** Fire a channel's envelopes now, independent of its clock. */
  trigger(channel: number): void {
    if (channel >= 0 && channel < this.active) this.channels[channel].triggerPending = true;
  }

  /**
   * Cross-channel reset: a channel whose reset source fired this sample
   * restarts its clock (and fires). Repeats so chains (1 → 2 → 3) resolve
   * within the same sample; each channel resets at most once per sample.
   */
  private resolveResets(): void {
    const chs = this.channels;
    const n = this.active;
    this.resetDone.fill(0);
    for (let pass = 0; pass < n; pass++) {
      let changed = false;
      for (let c = 0; c < n; c++) {
        const src = chs[c].p[CH.reset] - 1;
        if (src < 0 || src === c || src >= n || this.resetDone[c]) continue;
        if (chs[src].clock.cycle.triggered) {
          chs[c].clock.reset(this.beats);
          this.resetDone[c] = 1;
          changed = true;
        }
      }
      if (!changed) break;
    }
  }

  /** Render one block of mono audio into `out`. Allocation-free. */
  process(out: Float32Array): void {
    const chs = this.channels;
    const n = this.active;
    const beatInc = this.global[GL.tempo] / 60 / this.sampleRate;
    for (let i = 0; i < out.length; i++) {
      for (let c = 0; c < n; c++) chs[c].updateClock(this.beats);
      this.resolveResets();
      this.beats += beatInc;
      let sum = 0;
      // muted channels keep running so their clocks can still reset others
      for (let c = 0; c < n; c++) sum += chs[c].next() * this.muteGain[c].next(chs[c].p[CH.mute] ? 0 : 1);
      let y = sum * this.volume.next(this.global[GL.volume]);
      if (!(y === y)) y = 0; // NaN guard
      out[i] = y > 1 ? 1 : y < -1 ? -1 : y;
    }
  }
}
