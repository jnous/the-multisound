import { GLOBAL_SPECS, GL } from '../params/spec';
import { Channel } from './channel';
import { Smoother } from './smoother';

const SMOOTH_SECONDS = 0.01;

export class Engine {
  readonly global = new Float64Array(GLOBAL_SPECS.length);
  private readonly channels: Channel[];
  private volume: Smoother;
  /** Master clock position in beats. */
  beats = 0;

  constructor(readonly sampleRate: number, channelCount = 1) {
    GLOBAL_SPECS.forEach((s, i) => (this.global[i] = s.default));
    this.channels = Array.from({ length: channelCount }, () => new Channel(sampleRate));
    this.volume = new Smoother(sampleRate, SMOOTH_SECONDS, this.global[GL.volume]);
  }

  /** Set a parameter. `channel` -1 addresses the global parameters. */
  setParam(channel: number, index: number, value: number): void {
    if (channel < 0) this.global[index] = value;
    else this.channels[channel].p[index] = value;
  }

  /** Fire a channel's envelopes now, independent of its clock. */
  trigger(channel: number): void {
    if (channel >= 0 && channel < this.channels.length) this.channels[channel].triggerPending = true;
  }

  /** Render one block of mono audio into `out`. Allocation-free. */
  process(out: Float32Array): void {
    const chs = this.channels;
    const beatInc = this.global[GL.tempo] / 60 / this.sampleRate;
    for (let n = 0; n < out.length; n++) {
      for (let c = 0; c < chs.length; c++) chs[c].updateClock(this.beats);
      this.beats += beatInc;
      let sum = 0;
      for (let c = 0; c < chs.length; c++) sum += chs[c].next();
      let y = sum * this.volume.next(this.global[GL.volume]);
      if (!(y === y)) y = 0; // NaN guard
      out[n] = y > 1 ? 1 : y < -1 ? -1 : y;
    }
  }
}
