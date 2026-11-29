/**
 * Offline render: runs the DSP engine for N seconds and writes a WAV.
 *   npm run render -- [--seconds 8] [--out out/render.wav] [--rate 48000]
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { parseArgs } from 'node:util';
import { Engine } from '../src/dsp/engine';
import { encodeWav } from './wav';

const { values } = parseArgs({
  options: {
    seconds: { type: 'string', default: '8' },
    out: { type: 'string', default: 'out/render.wav' },
    rate: { type: 'string', default: '48000' },
  },
});

const rate = Number(values.rate);
const engine = new Engine(rate);
const total = Math.round(Number(values.seconds) * rate);
const samples = new Float32Array(total);
const BLOCK = 128;
for (let i = 0; i < total; i += BLOCK) engine.process(samples.subarray(i, Math.min(total, i + BLOCK)));

mkdirSync(dirname(values.out!), { recursive: true });
writeFileSync(values.out!, encodeWav(samples, rate));
let peak = 0;
for (const s of samples) peak = Math.max(peak, Math.abs(s));
console.log(`${values.out}: ${values.seconds}s @ ${rate} Hz, peak ${peak.toFixed(3)}`);
