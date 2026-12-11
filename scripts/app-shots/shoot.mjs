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
} finally {
  await browser.close();
}
process.exit(failed ? 1 : 0);
