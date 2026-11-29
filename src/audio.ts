import processorUrl from './worklet/processor.ts?worker&url';
import type { ToEngine } from './worklet/messages';

/** Main-thread handle to the worklet engine. Never generates audio itself. */
export class Audio {
  private constructor(readonly ctx: AudioContext, private readonly node: AudioWorkletNode) {}

  static async create(): Promise<Audio> {
    const ctx = new AudioContext({ latencyHint: 'interactive' });
    await ctx.audioWorklet.addModule(processorUrl);
    const node = new AudioWorkletNode(ctx, 'multisound', { outputChannelCount: [2] });
    node.connect(ctx.destination);
    return new Audio(ctx, node);
  }

  send(m: ToEngine): void {
    this.node.port.postMessage(m);
  }
}
