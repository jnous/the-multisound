import { CH, CHANNEL_SPECS, RATIOS } from '../params/spec';
import { BoundClock } from './cycle';
import { Envelope } from './envelope';
import { quantize } from './scale';
import { Oscillator } from './oscillator';
import { Smoother } from './smoother';
import { Svf } from './svf';

const SMOOTH_SECONDS = 0.01;

/** One voice: oscillator → filter → amplifier. Allocation-free per sample. */
export class Channel {
  /** Target parameter values, indexed by CH. */
  readonly p = Float64Array.from(CHANNEL_SPECS, (s) => s.default);
  private readonly osc: Oscillator;
  private readonly filter: Svf;
  // pitch and cutoff are smoothed in octaves, so glides are even in pitch
  private readonly pitchOct: Smoother;
  private readonly cutoffOct: Smoother;
  private readonly resonance: Smoother;
  private readonly level: Smoother;
  readonly clock = new BoundClock();
  private readonly ampEnv: Envelope;
  /** Manual trigger requested from the UI; consumed on the next sample. */
  triggerPending = false;

  constructor(sampleRate: number) {
    const p = this.p;
    this.osc = new Oscillator(sampleRate);
    this.filter = new Svf(sampleRate);
    this.pitchOct = new Smoother(sampleRate, SMOOTH_SECONDS, Math.log2(p[CH.pitch]));
    this.cutoffOct = new Smoother(sampleRate, SMOOTH_SECONDS, Math.log2(p[CH.cutoff]));
    this.resonance = new Smoother(sampleRate, SMOOTH_SECONDS, p[CH.resonance]);
    this.level = new Smoother(sampleRate, SMOOTH_SECONDS, p[CH.level]);
    this.ampEnv = new Envelope(sampleRate);
  }

  /** Advance this channel's clock to the master position `beats`. */
  updateClock(beats: number): void {
    this.clock.update(beats, RATIOS[this.p[CH.ratio]]);
  }

  next(): number {
    const p = this.p;
    if (this.clock.cycle.triggered || this.triggerPending) {
      this.triggerPending = false;
      this.ampEnv.trigger();
    }
    let freq = 2 ** this.pitchOct.next(Math.log2(p[CH.pitch]));
    if (p[CH.quantize]) freq = quantize(freq);
    const cutoff = 2 ** this.cutoffOct.next(Math.log2(p[CH.cutoff]));
    const x = this.osc.next(freq, p[CH.wave]);
    const y = this.filter.next(x, cutoff, this.resonance.next(p[CH.resonance]), p[CH.filter]);
    return y * this.level.next(p[CH.level]) * this.ampEnv.next(p[CH.attack], p[CH.decay]);
  }
}
