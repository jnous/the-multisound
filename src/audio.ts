import processorUrl from './worklet/processor.ts?worker&url';
import type { ToEngine } from './worklet/messages';

/** Main-thread handle to the worklet engine. Never generates audio itself. */
export class Audio {
  private readonly analyser: AnalyserNode;
  private readonly buf = new Float32Array(1024);

  private constructor(readonly ctx: AudioContext, private readonly node: AudioWorkletNode) {
    this.analyser = new AnalyserNode(ctx, { fftSize: 1024 });
    node.connect(this.analyser);
  }

  /** Peak level of the most recent output, for the meter. */
  peak(): number {
    this.analyser.getFloatTimeDomainData(this.buf);
    let p = 0;
    for (const s of this.buf) p = Math.max(p, Math.abs(s));
    return p;
  }

  static async create(channels: number): Promise<Audio> {
    const ctx = new AudioContext({ latencyHint: 'interactive' });
    await ctx.audioWorklet.addModule(processorUrl);
    const node = new AudioWorkletNode(ctx, 'multisound', { outputChannelCount: [2], processorOptions: { channels } });
    node.connect(ctx.destination);
    return new Audio(ctx, node);
  }

  send(m: ToEngine): void {
    this.node.port.postMessage(m);
  }
}
