import { Audio } from './audio';
import { InputController } from './input/controller';
import { DEFAULT_PRESET, FACTORY_PRESETS } from './presets';
import { App } from './state/app';
import { ParamStore } from './state/store';
import { button, View } from './ui/view';

const CHANNELS = 4;

const HELP = `<b>Keys</b> · 1–9 channel · Shift+1–9 mute · letters select parameter (shown left of each row;
U/I/M cycle on repeated press) · −/= or ↓/↑ adjust (hold to ramp) · Shift coarse · Alt fine ·
Enter, type a value, Enter · Esc cancel · Space trigger channel · , then 1–8 recall snapshot · . then 1–8 store snapshot`;

const store = new ParamStore(CHANNELS);
const initial = new URLSearchParams(location.search).get('preset') ?? DEFAULT_PRESET;
store.load(FACTORY_PRESETS[initial] ?? FACTORY_PRESETS[DEFAULT_PRESET]);
let audio: Audio | null = null;
const app = new App(store, { trigger: (c) => audio?.send({ type: 'trigger', c }) });
store.subscribe((c, i, v) => audio?.send({ type: 'param', c, i, v }));

const root = document.getElementById('app')!;
const bar = document.createElement('div');
bar.className = 'bar';
const title = document.createElement('h1');
title.textContent = 'The Multisound';
const status = document.createElement('span');
status.id = 'status';
status.className = 'label';
const start = button('Start audio', () => void startAudio());
start.id = 'start';
const meter = document.createElement('span');
meter.id = 'meter';
meter.className = 'meter';
bar.append(title, start, status, meter);
const view = new View(app);
const help = document.createElement('div');
help.className = 'help';
help.innerHTML = HELP;
root.append(bar, view.root, help);

async function startAudio(): Promise<void> {
  if (audio) return;
  try {
    audio = await Audio.create(CHANNELS);
    store.forEach((c, i, v) => audio!.send({ type: 'param', c, i, v }));
    await audio.ctx.resume();
    status.textContent = `running @ ${audio.ctx.sampleRate} Hz`;
    start.remove();
  } catch (e) {
    status.textContent = `audio failed: ${e}`;
    console.error(e);
  }
}

const input = new InputController((a) => app.dispatch(a));
const isTextField = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || ['INPUT', 'SELECT', 'TEXTAREA'].includes(t.tagName));

window.addEventListener('keydown', (e) => {
  if (isTextField(e.target)) return;
  const k = { code: e.code, shift: e.shiftKey, alt: e.altKey, ctrl: e.ctrlKey, meta: e.metaKey, repeat: e.repeat };
  if (input.keyDown(k, performance.now())) {
    e.preventDefault();
    void startAudio(); // first handled key also starts audio (user gesture)
  }
});
window.addEventListener('keyup', (e) => input.keyUp({ code: e.code }));
window.addEventListener('blur', () => input.releaseAll());
const frame = (t: number) => {
  input.tick(t);
  if (audio) {
    const p = audio.peak();
    meter.style.setProperty('--level', String(Math.min(1, p)));
    meter.dataset.peak = p.toFixed(3);
  }
  requestAnimationFrame(frame);
};
requestAnimationFrame(frame);
