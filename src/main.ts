import { Audio } from './audio';

const app = document.getElementById('app')!;
app.innerHTML = '<h1>The Multisound</h1><button id="start">Start audio</button><p id="status"></p>';
const status = document.getElementById('status')!;
document.getElementById('start')!.addEventListener('click', async () => {
  try {
    const audio = await Audio.create();
    await audio.ctx.resume();
    status.textContent = `running @ ${audio.ctx.sampleRate} Hz`;
  } catch (e) {
    status.textContent = `audio failed: ${e}`;
    console.error(e);
  }
});
