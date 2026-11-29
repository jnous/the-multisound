import { GLOBAL_SPECS, GL } from '../params/spec';
import { Channel } from './channel';
import { Smoother } from './smoother';

const SMOOTH_SECONDS = 0.01;

export class Engine {
  readonly global = new Float64Array(GLOBAL_SPECS.length);
  private readonly channels: Channel[];
  private volume: Smoother;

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

  /** Render one block of mono audio into `out`. Allocation-free. */
  process(out: Float32Array): void {
    const chs = this.channels;
    for (let n = 0; n < out.length; n++) {
      let sum = 0;
      for (let c = 0; c < chs.length; c++) sum += chs[c].next();
      let y = sum * this.volume.next(this.global[GL.volume]);
      if (!(y === y)) y = 0; // NaN guard
      out[n] = y > 1 ? 1 : y < -1 ? -1 : y;
    }
  }
}
