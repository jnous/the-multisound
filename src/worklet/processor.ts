/// <reference path="./globals.d.ts" />
import { Engine } from '../dsp/engine';
import type { ToEngine } from './messages';

class MultisoundProcessor extends AudioWorkletProcessor {
  private engine: Engine;

  constructor(options: { processorOptions: { channels: number } }) {
    super();
    this.engine = new Engine(sampleRate, options.processorOptions.channels);
    this.port.onmessage = (e: MessageEvent<ToEngine>) => {
      const m = e.data;
      if (m.type === 'param') this.engine.setParam(m.c, m.i, m.v);
      else if (m.type === 'trigger') this.engine.trigger(m.c);
    };
  }

  process(_inputs: Float32Array[][], outputs: Float32Array[][]): boolean {
    const out = outputs[0];
    this.engine.process(out[0]);
    for (let ch = 1; ch < out.length; ch++) out[ch].set(out[0]);
    return true;
  }
}

registerProcessor('multisound', MultisoundProcessor);
