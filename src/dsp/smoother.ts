/** One-pole lowpass used to de-zipper parameter changes. */
export class Smoother {
  value: number;
  private coef: number;

  constructor(sampleRate: number, timeSeconds: number, initial: number) {
    this.coef = 1 - Math.exp(-1 / (timeSeconds * sampleRate));
    this.value = initial;
  }

  next(target: number): number {
    this.value += this.coef * (target - this.value);
    return this.value;
  }
}
