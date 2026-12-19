// Runs INSIDE the app-shots container (scripts/app-shots/run.sh): shoots the live app served by `vite preview`.
// Usage: node shoot.mjs <out dir>; env PREVIEW_URL, PW_MODULE (path of playwright-core's index.mjs).
// Writes <out>/<name>.png and prints one line per page: `app-shots: <path> code=<HTTP code> screens=<[data-screen] values, comma>`.
// A shot with `same: <path>` must show the same set of [data-screen] as that path at the same width (shot earlier in
// SHOTS), else FAIL: /site was the landing and is gone from the app (T-025), so /site must open the app's entry, as / does.
// The node behind the app is not there (the preview forwards its calls to a closed port): the shot is the app as it opens.
import { pathToFileURL } from 'node:url';

const out = process.argv[2];
const base = process.env.PREVIEW_URL;
if (!out || !base || !process.env.PW_MODULE) { console.error('app-shots: FAIL usage: node shoot.mjs <out dir> (env PREVIEW_URL, PW_MODULE)'); process.exit(2); }
const { chromium } = await import(pathToFileURL(process.env.PW_MODULE).href);

const SHOTS = [
  { path: '/', w: 820, h: 1180, name: 'root-820' },
  { path: '/site', w: 820, h: 1180, name: 'site-820', same: '/' },
  { path: '/', w: 390, h: 844, name: 'root-390' },
];

let failed = 0;
const seen = new Map(); // `${path}@${w}` -> sorted, distinct [data-screen] values
const browser = await chromium.launch();
try {
  for (const s of SHOTS) {
    const ctx = await browser.newContext({ viewport: { width: s.w, height: s.h } });
    const page = await ctx.newPage();
    try {
      const res = await page.goto(base + s.path, { waitUntil: 'load', timeout: 30000 });
      const code = res ? res.status() : 0;
      // the shell paints after its scripts run; give it a screen to show, then a moment to settle
      await page.waitForSelector('[data-screen]', { timeout: 15000 }).catch(() => {});
      await page.waitForTimeout(1500);
      const screens = await page.$$eval('[data-screen]', (els) => els.map((e) => e.getAttribute('data-screen')));
      await page.screenshot({ path: `${out}/${s.name}.png` });
      console.log(`app-shots: ${s.path} (${s.w}x${s.h}) code=${code} screens=${[...new Set(screens)].join(',')}`);
      if (code !== 200 || screens.length === 0) { console.error(`app-shots: FAIL ${s.path} ${s.w}x${s.h}: code=${code}, screens=${screens.length}`); failed++; }
      const set = [...new Set(screens)].sort().join(',');
      seen.set(`${s.path}@${s.w}`, set);
      if (s.same) {
        const want = seen.get(`${s.same}@${s.w}`);
        if (want === undefined) { console.error(`app-shots: FAIL ${s.path} ${s.w}x${s.h}: no shot of ${s.same} at ${s.w} before it`); failed++; }
        else if (want !== set) { console.error(`app-shots: FAIL ${s.path} ${s.w}x${s.h}: screens=${set}, ${s.same} shows ${want}`); failed++; }
        else console.log(`app-shots: same ${s.path} = ${s.same} (${s.w}) screens=${set}`);
      }
    } catch (e) {
      console.error(`app-shots: FAIL ${s.path} ${s.w}x${s.h}: ${e.message}`);
      failed++;
    } finally {
      await ctx.close();
    }
  }
  // T-079: the splash's «share» answers the click. Chromium here has no share sheet, so the address goes to the clipboard
  // (permission granted) and the hint shows; the shot and the hint's text from the DOM go to the output.
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, permissions: ['clipboard-read', 'clipboard-write'] });
    const page = await ctx.newPage();
    try {
      await page.goto(base + '/', { waitUntil: 'load', timeout: 30000 });
      await page.waitForSelector('[data-testid="splash-share"]', { timeout: 15000 });
      await page.waitForTimeout(1500);
      const hasShare = await page.evaluate(() => typeof navigator.share === 'function');
      console.log(`app-shots: splash-share navigator.share=${hasShare ? 'present' : 'absent'}`);
      await page.click('[data-testid="splash-share"]');
      await page.waitForSelector('[data-testid="splash-share-said"]', { timeout: 5000 });
      const said = (await page.textContent('[data-testid="splash-share-said"]')) ?? '';
      const clip = await page.evaluate(() => navigator.clipboard.readText()).catch((e) => `read failed: ${e.message}`);
      await page.screenshot({ path: `${out}/splash-share-390.png` });
      console.log(`app-shots: splash-share hint=${JSON.stringify(said)} clipboard=${JSON.stringify(clip)}`);
      if (!said) { console.error('app-shots: FAIL splash-share: no hint after the click'); failed++; }
    } catch (e) {
      console.error(`app-shots: FAIL splash-share: ${e.message}`);
      failed++;
    } finally {
      await ctx.close();
    }
  }
} finally {
  await browser.close();
}
process.exit(failed ? 1 : 0);
