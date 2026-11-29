import { Audio } from './audio';
import { InputController } from './input/controller';
import { DEFAULT_PRESET, FACTORY_PRESETS } from './presets';
import { App } from './state/app';
import { Library } from './state/library';
import { ParamStore } from './state/store';
import { button, View } from './ui/view';

const CHANNELS = 4;

const HELP = `<b>Keys</b> · 1–9 channel · Shift+1–9 mute · letters select parameter (shown left of each row;
U/I/M cycle on repeated press) · −/= or ↓/↑ adjust (hold to ramp) · Shift coarse · Alt fine ·
Enter, type a value, Enter · Esc cancel · Space trigger channel · , then 1–8 recall snapshot · . then 1–8 store snapshot`;

const store = new ParamStore(CHANNELS);
const requested = new URLSearchParams(location.search).get('preset');
const initial = requested && requested in FACTORY_PRESETS ? requested : DEFAULT_PRESET;
store.load(FACTORY_PRESETS[initial]);
let audio: Audio | null = null;
const library = new Library(localStorage, FACTORY_PRESETS);
const app = new App(store, {
  trigger: (c) => audio?.send({ type: 'trigger', c }),
  snapshotStore: (slot) => {
    library.storeSnapshot(slot, store.values());
    view.setCurrent(null, slot);
  },
  snapshotRecall: (slot) => {
    const v = library.snapshot(slot);
    if (!v) return;
    store.load(v);
    view.setCurrent(null, slot);
  },
  loadPreset: (name) => {
    const v = library.preset(name);
    if (!v) return;
    store.load(v);
    view.setCurrent(name, -1);
  },
  savePreset: (name) => {
    if (library.savePreset(name, store.values())) view.setCurrent(name, -1);
    else alert(`"${name}" is a factory preset; choose another name.`);
  },
  deletePreset: (name) => {
    library.deletePreset(name);
    view.setCurrent(library.presetNames()[0], -1);
  },
});
store.subscribe((c, i, v) => audio?.send({ type: 'param', c, i, v }));

const root = document.getElementById('app')!;
const bar = document.createElement('div');
bar.className = 'bar';
const title = document.createElement('h1');
title.textContent = 'The Multisound';
const status = document.createElement('span');
status.id = 'status';
status.className = 'label';
const play = button('▶ play', () => void togglePlay());
play.id = 'play';
const meter = document.createElement('span');
meter.id = 'meter';
meter.className = 'meter';
bar.append(title, play, status, meter);
const view = new View(app, library);
view.setCurrent(initial, -1);
const help = document.createElement('div');
help.className = 'help';
help.innerHTML = HELP;
root.append(bar, view.root, help);

let starting: Promise<void> | null = null;

/** Create the audio engine once; later calls wait for the same start. */
function startAudio(): Promise<void> {
  starting ??= (async () => {
    try {
      const a = await Audio.create(CHANNELS);
      store.forEach((c, i, v) => a.send({ type: 'param', c, i, v }));
      await a.ctx.resume();
      audio = a;
    } catch (e) {
      status.textContent = `audio failed: ${e}`;
      console.error(e);
      starting = null; // allow a retry
      return;
    }
    showPlayState();
  })();
  return starting;
}

/**
 * Pause suspends the AudioContext: the engine stops being called, so the
 * master clock, LFOs and envelopes freeze and resume exactly where they were.
 */
async function togglePlay(): Promise<void> {
  if (!audio) return startAudio();
  if (audio.ctx.state === 'running') await audio.ctx.suspend();
  else await audio.ctx.resume();
  showPlayState();
}

function showPlayState(): void {
  const running = audio?.ctx.state === 'running';
  play.textContent = running ? '❚❚ pause' : '▶ play';
  status.textContent = audio ? `${running ? 'running' : 'paused'} @ ${audio.ctx.sampleRate} Hz` : '';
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
