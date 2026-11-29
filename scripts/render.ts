/**
 * Offline render: runs the DSP engine for N seconds and writes a WAV.
 *   npm run render -- [--seconds 8] [--out out/render.wav] [--rate 48000] [--preset name] [--channels 4]
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { parseArgs } from 'node:util';
import { Engine } from '../src/dsp/engine';
import { DEFAULT_PRESET, FACTORY_PRESETS } from '../src/presets';
import { ParamStore } from '../src/state/store';
import { encodeWav } from './wav';

const { values } = parseArgs({
  options: {
    seconds: { type: 'string', default: '8' },
    out: { type: 'string', default: 'out/render.wav' },
    rate: { type: 'string', default: '48000' },
    preset: { type: 'string', default: DEFAULT_PRESET },
    channels: { type: 'string', default: '4' },
  },
});

const rate = Number(values.rate);
const engine = new Engine(rate, Number(values.channels));
const preset = FACTORY_PRESETS[values.preset!];
if (!preset) throw new Error(`unknown preset "${values.preset}"; have: ${Object.keys(FACTORY_PRESETS).join(', ')}`);
// the same store the UI uses, so presets load identically
const store = new ParamStore(Number(values.channels));
store.load(preset);
store.forEach((c, i, v) => engine.setParam(c, i, v));
const total = Math.round(Number(values.seconds) * rate);
const samples = new Float32Array(total);
const BLOCK = 128;
for (let i = 0; i < total; i += BLOCK) engine.process(samples.subarray(i, Math.min(total, i + BLOCK)));

mkdirSync(dirname(values.out!), { recursive: true });
writeFileSync(values.out!, encodeWav(samples, rate));
let peak = 0, clipped = 0;
for (const s of samples) {
  peak = Math.max(peak, Math.abs(s));
  if (Math.abs(s) >= 1) clipped++;
}
console.log(`${values.out}: ${values.seconds}s @ ${rate} Hz, peak ${peak.toFixed(3)}, clipped samples ${clipped}`);
