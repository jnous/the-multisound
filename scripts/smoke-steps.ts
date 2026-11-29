import type { Page } from 'playwright';

/** Poll until the element's text matches (up to 5 s). */
export const expectText = async (page: Page, sel: string, re: RegExp) => {
  let t = '';
  for (let i = 0; i < 50; i++) {
    t = (await page.locator(sel).first().textContent()) ?? '';
    if (re.test(t)) return;
    await page.waitForTimeout(100);
  }
  throw new Error(`${sel}: "${t}" !~ ${re}`);
};

const cell = (ch: number, param: string) => `td[data-channel="${ch}"][data-param="${param}"]`;

const peak = async (p: Page) => Number(await p.locator('#meter').getAttribute('data-peak'));

export const expectSound = async (p: Page) => {
  for (let i = 0; i < 30; i++) {
    if ((await peak(p)) > 0.01) return;
    await p.waitForTimeout(100);
  }
  throw new Error(`output silent (peak ${await peak(p)})`);
};

const keys = async (p: Page, ...ks: string[]) => {
  for (const k of ks) await p.keyboard.press(k);
};

export const steps: [string, (p: Page) => Promise<void>][] = [
  ['audio starts', async (p) => {
    await p.click('#play');
    await expectText(p, '#status', /running/);
    await expectText(p, '#play', /pause/);
  }],
  ['output is not silent', expectSound],
  ['pause silences, play resumes', async (p) => {
    await p.click('#play');
    await expectText(p, '#status', /paused/);
    await expectText(p, '#play', /play/);
    await p.waitForTimeout(300);
    const before = await p.locator('#meter').getAttribute('data-peak');
    await p.waitForTimeout(300);
    // suspended: the analyser sees no new audio, so the meter does not move
    if ((await p.locator('#meter').getAttribute('data-peak')) !== before) throw new Error('audio still running while paused');
    await p.click('#play');
    await expectText(p, '#status', /running/);
    await expectSound(p);
  }],
  ['W selects pitch, ↑ raises a semitone', async (p) => {
    await keys(p, 'w', 'ArrowUp');
    await expectText(p, cell(0, 'pitch'), /233 Hz A#3/);
  }],
  ['Shift+= raises an octave', async (p) => {
    await keys(p, 'Shift+Equal');
    await expectText(p, cell(0, 'pitch'), /466 Hz A#4/);
  }],
  ['Enter 440 Enter sets an exact value', async (p) => {
    await keys(p, 'Enter', '4', '4', '0');
    await expectText(p, '.status', /= 440/);
    await keys(p, 'Enter');
    await expectText(p, cell(0, 'pitch'), /440 Hz A4/);
  }],
  ['Z selects level, hold − ramps down', async (p) => {
    await keys(p, 'z');
    await p.keyboard.down('Minus');
    await p.waitForTimeout(1200);
    await p.keyboard.up('Minus');
    const t = (await p.locator(cell(0, 'level')).textContent()) ?? '';
    if (!(Number(t) < 0.5)) throw new Error(`level after ramp: ${t}`);
  }],
  ['on-screen volume buttons', async (p) => {
    await expectText(p, '[data-global="1"]', /^0\.50$/);
    await p.locator('.global').nth(1).locator('button').last().click();
    await expectText(p, '[data-global="1"]', /^0\.51$/);
  }],
  ['Q selects wave, ↑ steps through waveforms', async (p) => {
    await keys(p, 'q', 'ArrowUp', 'ArrowUp');
    await expectText(p, cell(0, 'wave'), /^saw$/);
    await expectSound(p);
  }],
  ['A/S/D: filter mode, cutoff, resonance', async (p) => {
    await keys(p, 'a', 'ArrowUp');
    await expectText(p, cell(0, 'filter'), /^highpass$/);
    await keys(p, 'ArrowDown', 's', 'Shift+ArrowDown');
    await expectText(p, cell(0, 'cutoff'), /Hz/);
    await keys(p, 'd', 'Enter', '0', '.', '8', 'Enter');
    await expectText(p, cell(0, 'resonance'), /^0\.80$/);
    await expectSound(p);
  }],
  ['T clock ratio, E quantize, X/C envelope, Space trigger', async (p) => {
    await keys(p, 't', 'ArrowUp', 'ArrowUp');
    await expectText(p, cell(0, 'ratio'), /^2$/);
    await keys(p, 'e', 'ArrowUp');
    await expectText(p, cell(0, 'quantize'), /^on$/);
    await keys(p, 'w', 'Enter', '4', '5', '0', 'Enter');
    await expectText(p, cell(0, 'pitch'), /450 Hz → A4/);
    await keys(p, 'c', 'Enter', '1', 'Enter');
    await expectText(p, cell(0, 'decay'), /1\.00 s/);
    await keys(p, 'Space');
    await expectSound(p);
  }],
  ['tempo shown and adjustable on screen', async (p) => {
    await expectText(p, '[data-global="0"]', /120\.0 BPM/);
    await p.locator('.global').first().locator('button').last().click();
    await expectText(p, '[data-global="0"]', /121\.0 BPM/);
  }],
  ['U cycles LFO 1 rate/shape; M cycles modulation slot fields', async (p) => {
    await keys(p, 'u');
    await expectText(p, '.status', /lfo 1 rate/);
    await keys(p, 'u', 'ArrowUp', 'ArrowUp', 'ArrowUp');
    await expectText(p, cell(0, 'lfo1Shape'), /^square$/);
    await keys(p, 'm', 'ArrowUp');
    await expectText(p, cell(0, 'm1Source'), /^lfo 1$/);
    await keys(p, 'm');
    await expectText(p, cell(0, 'm1Target'), /^pitch$/);
    await keys(p, 'm', 'Enter', '0', '.', '5', 'Enter');
    await expectText(p, cell(0, 'm1Depth'), /^0\.50$/);
    await keys(p, 'm');
    await expectText(p, '.status', /mod 2 src/);
    await expectSound(p);
  }],
  ['F/G/H filter envelope', async (p) => {
    await keys(p, 'f', 'Shift+ArrowUp');
    await expectText(p, cell(0, 'envAmount'), /\+1\.20 oct/);
    await keys(p, 'h', 'ArrowUp');
    await expectText(p, '.status', /f decay/);
  }],
  ['four channels; digits select, Shift+digit mutes', async (p) => {
    if ((await p.locator('th.ch').count()) !== 4) throw new Error('expected 4 channel columns');
    await keys(p, '3');
    await expectText(p, '.status', /^ch 3/);
    await keys(p, 'Shift+Digit2');
    await expectText(p, cell(1, 'mute'), /^on$/);
    await keys(p, 'Shift+Digit2');
    await expectText(p, cell(1, 'mute'), /^off$/);
  }],
  ['R sets a reset source, limited to existing channels', async (p) => {
    await keys(p, 'r', 'ArrowUp');
    await expectText(p, cell(2, 'reset'), /^ch 1$/);
    for (let i = 0; i < 6; i++) await keys(p, 'ArrowUp');
    await expectText(p, cell(2, 'reset'), /^ch 4$/);
    await expectSound(p);
  }],
  ['Y curve with preview; clock curve as a mod source', async (p) => {
    await keys(p, '1', 'y', 'ArrowUp', 'ArrowUp');
    await expectText(p, cell(0, 'curve'), /^triangle$/);
    if (!(await p.locator(`${cell(0, 'curve')} svg polyline`).count())) throw new Error('no curve preview');
    await keys(p, 'm', 'm', 'm', 'm', 'Enter', '6', 'Enter');
    await expectText(p, cell(0, 'm2Source'), /^clock curve$/);
  }],
  ['snapshots: . 1 stores, , 1 recalls', async (p) => {
    await keys(p, 'w', 'Enter', '3', '0', '0', 'Enter', 'Period', '1');
    await keys(p, 'Enter', '5', '0', '0', 'Enter');
    await expectText(p, cell(0, 'pitch'), /500 Hz/);
    await keys(p, 'Comma', '1');
    await expectText(p, cell(0, 'pitch'), /300 Hz/);
    if (!(await p.locator('[data-slot="0"].filled.active').count())) throw new Error('slot 1 not marked');
  }],
  ['presets: load factory, save user preset, reload', async (p) => {
    await p.selectOption('#preset', 'Minor machine');
    await expectText(p, cell(0, 'pitch'), /55\.0 Hz A1/);
    await expectText(p, cell(1, 'wave'), /^saw$/);
    p.once('dialog', (d) => void d.accept('smoke preset'));
    await keys(p, '2', 'w', 'Shift+ArrowUp');
    await expectText(p, cell(1, 'pitch'), /220 Hz → A3/);
    await p.getByText('save as…').click();
    await p.selectOption('#preset', 'Init');
    await expectText(p, cell(1, 'wave'), /^sine$/);
    await p.selectOption('#preset', 'smoke preset');
    await expectText(p, cell(1, 'wave'), /^saw$/);
    await expectText(p, cell(1, 'pitch'), /220 Hz → A3/);
    await expectSound(p);
  }],
];
