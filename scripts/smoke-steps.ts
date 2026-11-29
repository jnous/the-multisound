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

export const steps: [string, (p: Page) => Promise<void>][] = [
  ['audio starts', async (p) => {
    await p.click('#start');
    await expectText(p, '#status', /running/);
  }],
];
