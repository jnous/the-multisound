/**
 * Browser smoke test: builds nothing, expects `vite preview` (or dev) at URL.
 * Opens the page in headless Chromium, runs the steps in scripts/smoke-steps.ts.
 *   npx tsx scripts/smoke.ts [url]
 */
import { chromium } from 'playwright';
import { steps } from './smoke-steps';

const url = process.argv[2] ?? 'http://localhost:4173/';
const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage();
const errors: string[] = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.goto(url);
let failed = false;
for (const [name, fn] of steps) {
  try {
    await fn(page);
    console.log(`ok   ${name}`);
  } catch (e) {
    failed = true;
    console.log(`FAIL ${name}: ${(e as Error).message}`);
  }
}
if (errors.length) { failed = true; console.log('page errors:\n  ' + errors.join('\n  ')); }
await page.screenshot({ path: 'out/smoke.png', fullPage: true });
await browser.close();
process.exit(failed ? 1 : 0);
