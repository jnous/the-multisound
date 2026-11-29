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
    await p.click('#start');
    await expectText(p, '#status', /running/);
  }],
  ['output is not silent', expectSound],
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
    const before = await p.locator('[data-global]').first().textContent();
    await p.locator('.global button').last().click();
    await expectText(p, '[data-global]', new RegExp(`^(?!${before}$)`));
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
];
