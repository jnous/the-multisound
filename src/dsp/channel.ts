import { CH, CHANNEL_SPECS, RATIOS } from '../params/spec';
import { evalCurve } from './curve';
import { BoundClock, Cycle } from './cycle';
import { Envelope } from './envelope';
import { MOD_SLOTS, Source, TARGET_RANGE, Target, lfoShape } from './modulation';
import { Oscillator } from './oscillator';
import { quantize } from './scale';
import { Smoother } from './smoother';
import { Svf } from './svf';

const SMOOTH_SECONDS = 0.01;
const MAX_CUTOFF_OCT = Math.log2(20000);
const MIN_CUTOFF_OCT = Math.log2(20);

// parameter indices resolved once, not per sample
const P = {
  wave: CH.wave, pitch: CH.pitch, quantize: CH.quantize, ratio: CH.ratio,
  filter: CH.filter, cutoff: CH.cutoff, resonance: CH.resonance,
  envAmount: CH.envAmount, fAttack: CH.fAttack, fDecay: CH.fDecay,
  level: CH.level, attack: CH.attack, decay: CH.decay,
  lfo1Rate: CH.lfo1Rate, lfo1Shape: CH.lfo1Shape, lfo2Rate: CH.lfo2Rate, lfo2Shape: CH.lfo2Shape,
  curve: CH.curve,
  m1Source: CH.m1Source, // slots are laid out as [source, target, depth] × MOD_SLOTS
};

/**
 * One voice: oscillator → filter → amplifier, clocked by a bound clock,
 * with two LFOs, two envelopes and a slot-based modulation matrix.
 * Allocation-free per sample.
 */
export class Channel {
  /** Target parameter values, indexed by CH. */
  readonly p = Float64Array.from(CHANNEL_SPECS, (s) => s.default);
  readonly clock = new BoundClock();
  /** Manual trigger requested from the UI; consumed on the next sample. */
  triggerPending = false;

  private readonly osc: Oscillator;
  private readonly filter: Svf;
  // pitch and cutoff are smoothed in octaves, so glides are even in pitch
  private readonly pitchOct: Smoother;
  private readonly cutoffOct: Smoother;
  private readonly resonance: Smoother;
  private readonly level: Smoother;
  private readonly ampEnv: Envelope;
  private readonly filterEnv: Envelope;
  private readonly lfo1 = new Cycle();
  private readonly lfo2 = new Cycle();
  private readonly sources = new Float64Array(6);
  /** Summed modulation per target, from the most recent sample. */
  private readonly mod = new Float64Array(7);

  constructor(private readonly sampleRate: number) {
    const p = this.p;
    this.osc = new Oscillator(sampleRate);
    this.filter = new Svf(sampleRate);
    this.pitchOct = new Smoother(sampleRate, SMOOTH_SECONDS, Math.log2(p[P.pitch]));
    this.cutoffOct = new Smoother(sampleRate, SMOOTH_SECONDS, Math.log2(p[P.cutoff]));
    this.resonance = new Smoother(sampleRate, SMOOTH_SECONDS, p[P.resonance]);
    this.level = new Smoother(sampleRate, SMOOTH_SECONDS, p[P.level]);
    this.ampEnv = new Envelope(sampleRate);
    this.filterEnv = new Envelope(sampleRate);
  }

  /** Current ratio index, including stepped clock-rate modulation. */
  ratioIndex(): number {
    const i = this.p[P.ratio] + Math.round(this.mod[Target.ClockRate] * TARGET_RANGE[Target.ClockRate]);
    return i < 0 ? 0 : i >= RATIOS.length ? RATIOS.length - 1 : i;
  }

  /** Advance this channel's clock to the master position `beats`. */
  updateClock(beats: number): void {
    this.clock.update(beats, RATIOS[this.ratioIndex()]);
  }

  next(): number {
    const p = this.p;
    const src = this.sources;
    const mod = this.mod;

    if (this.clock.cycle.triggered || this.triggerPending) {
      this.triggerPending = false;
      this.ampEnv.trigger();
      this.filterEnv.trigger();
    }

    // sources
    const ampEnv = this.ampEnv.next(p[P.attack], p[P.decay]);
    const fEnv = this.filterEnv.next(p[P.fAttack], p[P.fDecay]);
    this.lfo1.advance((p[P.lfo1Rate] * 2 ** (mod[Target.Lfo1Rate] * TARGET_RANGE[Target.Lfo1Rate])) / this.sampleRate);
    this.lfo2.advance((p[P.lfo2Rate] * 2 ** (mod[Target.Lfo2Rate] * TARGET_RANGE[Target.Lfo2Rate])) / this.sampleRate);
    src[Source.Off] = 0;
    src[Source.Lfo1] = lfoShape(this.lfo1.phase, p[P.lfo1Shape], p[P.curve]);
    src[Source.Lfo2] = lfoShape(this.lfo2.phase, p[P.lfo2Shape], p[P.curve]);
    src[Source.AmpEnv] = ampEnv;
    src[Source.FilterEnv] = fEnv;
    src[Source.ClockCurve] = evalCurve(p[P.curve], this.clock.cycle.phase);

    // matrix: sum each slot's source × depth into its target
    mod.fill(0);
    for (let s = 0, i = P.m1Source; s < MOD_SLOTS; s++, i += 3) {
      if (p[i] !== Source.Off) mod[p[i + 1]] += src[p[i]] * p[i + 2];
    }

    // audio path
    let freq = 2 ** (this.pitchOct.next(Math.log2(p[P.pitch])) + mod[Target.Pitch] * TARGET_RANGE[Target.Pitch]);
    if (p[P.quantize]) freq = quantize(freq);
    let cutoffOct = this.cutoffOct.next(Math.log2(p[P.cutoff]))
      + p[P.envAmount] * fEnv + mod[Target.Cutoff] * TARGET_RANGE[Target.Cutoff];
    cutoffOct = cutoffOct < MIN_CUTOFF_OCT ? MIN_CUTOFF_OCT : cutoffOct > MAX_CUTOFF_OCT ? MAX_CUTOFF_OCT : cutoffOct;
    const res = this.resonance.next(p[P.resonance]) + mod[Target.Resonance];
    let level = this.level.next(p[P.level]) + mod[Target.Level];
    level = level < 0 ? 0 : level > 1 ? 1 : level;

    const x = this.osc.next(freq, p[P.wave]);
    const y = this.filter.next(x, 2 ** cutoffOct, res, p[P.filter]);
    return y * level * ampEnv;
  }
}
