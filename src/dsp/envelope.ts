const FLOOR = 0.001; // -60 dB: decay time is the time to reach this

/**
 * One-shot attack–decay envelope fired by a trigger. Linear attack from the
 * current level (no click on retrigger), exponential decay to -60 dB.
 */
export class Envelope {
  value = 0;
  private stage: 0 | 1 | 2 = 0; // idle, attack, decay
  private decaySeconds = -1;
  private decayCoef = 0;

  constructor(private readonly sampleRate: number) {}

  trigger(): void {
    this.stage = 1;
  }

  next(attack: number, decay: number): number {
    if (this.stage === 1) {
      this.value += 1 / Math.max(1, attack * this.sampleRate);
      if (this.value >= 1) {
        this.value = 1;
        this.stage = 2;
      }
    } else if (this.stage === 2) {
      if (decay !== this.decaySeconds) {
        this.decaySeconds = decay;
        this.decayCoef = Math.exp(Math.log(FLOOR) / Math.max(1, decay * this.sampleRate));
      }
      this.value *= this.decayCoef;
      if (this.value < FLOOR * 0.01) {
        this.value = 0;
        this.stage = 0;
      }
    }
    return this.value;
  }
}
