// Runs INSIDE the app-shots container (scripts/app-shots/run.sh): shoots the live app served by `vite preview`.
// Usage: node shoot.mjs <out dir>; env PREVIEW_URL, PW_MODULE (path of playwright-core's index.mjs).
// Writes <out>/<name>.png and prints one line per page: `app-shots: <path> code=<HTTP code> screens=<[data-screen] values, comma>`.
// A shot with `same: <path>` must show the same set of [data-screen] as that path at the same width (shot earlier in
// SHOTS), else FAIL: /site was the landing and is gone from the app (T-025), so /site must open the app's entry, as / does.
// The node behind the app is not there (the preview forwards its calls to a closed port): the shot is the app as it opens.
import { pathToFileURL } from 'node:url';
// The measure (T-082.2a/b) is ONE file, app/design-audit/measure.mjs, read from the :ro mount of app/ (tests.compose.yml).
import { measureScreen, writeReport, runFixtures, settleAnimations } from '/src/app/design-audit/measure.mjs';

const out = process.argv[2];
const base = process.env.PREVIEW_URL;
if (!out || !base || !process.env.PW_MODULE) { console.error('app-shots: FAIL usage: node shoot.mjs <out dir> (env PREVIEW_URL, PW_MODULE)'); process.exit(2); }
const { chromium } = await import(pathToFileURL(process.env.PW_MODULE).href);
// T-082.7.6: the theme must not depend on the time of day: every context has theme-when:sosed=day before the page loads
// (app/src/brands/sosed/theme.ts WHEN_KEY; default «sun» = day or night by the sun at the person's place).
{
  const realLaunch = chromium.launch.bind(chromium);
  chromium.launch = async (...a) => {
    const b = await realLaunch(...a);
    const realNew = b.newContext.bind(b);
    b.newContext = async (...c) => {
      const ctx = await realNew(...(process.env.WALK_LANG ? [{ ...c[0], locale: process.env.WALK_LANG }] : c));   // T-090.12: lang=de, look=night of run.sh
      await ctx.addInitScript((when) => { try { localStorage.setItem('theme-when:sosed', when); } catch {} }, process.env.WALK_LOOK === 'night' ? 'night' : 'day');
      return ctx;
    };
    return b;
  };
}

// APP_SHOTS_FIXTURES=1 (T-082.2b, `… --rm app-shots fixtures`): red and green of each measure rule on /src/app/design-audit/fixtures/*.html;
// prints `rule <name> bad=<n> good=<m>`; rc 1 when a rule has bad=0 or good>0.
if (process.env.APP_SHOTS_FIXTURES === '1') {
  const browser = await chromium.launch();
  let failed = 1;
  try { const page = await (await browser.newContext()).newPage(); failed = await runFixtures(page, '/src/app/design-audit/fixtures'); } finally { await browser.close(); }
  process.exit(failed ? 1 : 0);
}

// APP_SHOTS_VARIANTS=1 (T-082.4, `… --rm app-shots variants`): before/after of two variants of the audit's top-5. «After» is the same
// app with app/design-audit/variants/v<N>.css put in by page.addStyleTag on the same page (no change of app/src). Frames
// v<N>-before-<w>.png / v<N>-after-<w>.png; dom-v<N>-<w>.html is the screen's DOM for writing the CSS. v1: the language list of the
// splash at 390/1440; v4: the splash at 820/1920.
if (process.env.APP_SHOTS_VARIANTS === '1') {
  const { readFileSync, writeFileSync } = await import('node:fs');
  const VARIANTS = [
    { n: 1, sizes: [[390, 844], [1440, 900]], open: async (p) => { await p.click('[data-testid="lang-open"]'); await p.waitForSelector('[data-screen="splash"][data-state="lang"]', { timeout: 8000 }); } },
    { n: 4, sizes: [[820, 1180], [1920, 1080]], open: async (p) => { await p.waitForSelector('[data-screen="splash"]:not([data-state])', { timeout: 8000 }); } },
  ];
  let failed = 0;
  const browser = await chromium.launch();
  try {
    for (const v of VARIANTS) {
      const css = readFileSync(`/src/app/design-audit/variants/v${v.n}.css`, 'utf8');
      for (const [w, h] of v.sizes) {
        const ctx = await browser.newContext({ viewport: { width: w, height: h }, bypassCSP: true });
        const page = await ctx.newPage();
        try {
          await page.goto(base + '/', { waitUntil: 'load', timeout: 30000 });
          await page.waitForSelector('[data-screen]', { timeout: 15000 });
          await page.waitForTimeout(1500);
          await v.open(page);
          await page.waitForTimeout(1200);
          writeFileSync(`${out}/dom-v${v.n}-${w}.html`, await page.evaluate(() => document.querySelector('main[data-screen]').outerHTML.replace(/<svg[\s\S]*?<\/svg>/g, '<svg/>')));
          await page.screenshot({ path: `${out}/v${v.n}-before-${w}.png` });
          await page.addStyleTag({ content: css });
          await page.waitForTimeout(900);
          await page.screenshot({ path: `${out}/v${v.n}-after-${w}.png` });
          console.log(`app-shots: variant v${v.n} ${w}x${h} before+after`);
        } catch (e) { failed++; console.error(`app-shots: FAIL variant v${v.n} ${w}x${h}: ${e.message}`); }
        finally { await ctx.close(); }
      }
    }
  } finally { await browser.close(); }
  process.exit(failed ? 1 : 0);
}

// APP_SHOTS_WALK=1 (T-082.1): the walk of every screen the stand can open without a node, each at 390/820/1440/1920, plus
// index.html (the contact sheet). The list WALK is the one place of the screens; NEED lists the screens that want an identity
// and a node (no frames, written to the index and to the output as NEED-DATA).
if (process.env.APP_SHOTS_WALK === '1') {
  const { writeFileSync } = await import('node:fs');
  const stand = process.env.STAND_URL;
  const WIDTHS = [[390, 844], [820, 1180], [1440, 900], [1920, 1080]];
  const pin6 = async (page) => { for (let i = 0; i < 6; i++) await page.click('[data-testid="pad-1"]'); };
  const step1 = async (page) => {
    await page.fill('[data-testid="name"]', 'Nino');
    await page.fill('[data-testid="age"]', '28');
    await page.check('[data-testid="consent"]', { force: true });
    await page.click('[data-testid="next"]');
  };
  // id, base ('stand' = the VITE_STAND=1 build, else the build), path, act (the state), want (selector that must show)
  const WALK = [
    { id: 'splash', path: '/', want: '[data-screen="splash"]:not([data-state])' },
    { id: 'splash-lang', path: '/', act: (p) => p.click('[data-testid="lang-open"]'), want: '[data-screen="splash"][data-state="lang"]' },
    { id: 'register-1', path: '/register', want: '[data-screen="register-1"]' },
    { id: 'register-1-young', path: '/register', act: async (p) => { await p.fill('[data-testid="name"]', 'Nino'); await p.fill('[data-testid="age"]', '12'); }, want: '[data-state="young"]' },
    { id: 'register-2', path: '/register', act: step1, want: '[data-screen="register-2"]' },
    { id: 'register-2b', path: '/register', act: async (p) => { await step1(p); await p.waitForSelector('[data-screen="register-2"]'); await pin6(p); }, want: '[data-screen="register-2b"]' },
    { id: 'restore', path: '/restore', want: '[data-screen^="restore"]' },
    { id: 'arrival', path: '/arrival', want: '[data-screen^="arrival"]' },
    { id: 'cabinet', path: '/adv', want: '[data-screen^="cabinet"], [data-screen^="adv"]' },
    { id: 'stand-chat', base: 'stand', path: '/stand/chat', want: '[data-screen="chat"]' },
    { id: 'stand-chat-over', base: 'stand', path: '/stand/chat-over', want: '[data-screen]' },
    { id: 'stand-chat-more', base: 'stand', path: '/stand/chat-more', want: '[data-testid="span"]' },
    { id: 'stand-chat-game', base: 'stand', path: '/stand/chat-game', want: '[data-testid="chat-game"]' },
    // T-082.7.12: the picker and a position of each of the twelve (app/src/screens/chat-stand-games.ts, by set)
    { id: 'stand-chat-game-pick', base: 'stand', path: '/stand/chat-game-pick', want: '[data-testid="chat-game"][data-stage="none"]' },
    ...['backgammon', '36', 'chess', 'checkers', '3x3', 'double-six', 'reversi', 'four', 'battleship', 'poker', 'ru', 'chapayev'].map((set) => (
      { id: `stand-chat-game-${set}`, base: 'stand', path: `/stand/chat-game-${set}`, want: `[data-testid="game-board"][data-set="${set}"]` })),
    { id: 'stand-chat-game-offer',base: 'stand', path: '/stand/chat-game-offer', want: '[data-testid="chat-game"][data-stage="offered"]' },
    { id: 'stand-chat-keys', base: 'stand', path: '/stand/chat-keys', want: '[data-testid="rekey-asked"]' },
    { id: 'stand-chat-safety', base: 'stand', path: '/stand/chat-safety', want: '[data-screen="chat-safety"]' },
    { id: 'stand-composer', base: 'stand', path: '/stand/composer', want: '[data-screen]' },
    { id: 'stand-departure-done', base: 'stand', path: '/stand/departure-done', want: '[data-screen="departure"][data-state="approved"]' },
    // T-082.1c: screens that need no data, only a state of the page. loading: the vault's open is held 120 s, past the measure and the frame
    // (T-082.7.10; the shell shows the screen after 300 ms; the context is closed after the frame)
    { id: 'loading', path: '/', noWait: true, init: (ctx) => ctx.addInitScript(() => {
      const real = IDBFactory.prototype.open;
      IDBFactory.prototype.open = function (...a) {
        const req = real.apply(this, a); let h = null;
        Object.defineProperty(req, 'onsuccess', { configurable: true, get: () => h, set: (f) => { h = f; } });
        req.addEventListener('success', (e) => { setTimeout(() => { if (h) h.call(req, e); }, 120000); });
        return req;
      };
    }), want: '[data-screen="loading"]' },
    // the node is a closed port in this walk: the links that ask it show their failed state
    { id: 'lost-page-failed', path: '/l/00000000-0000-4000-8000-000000000001', want: '[data-screen="lost-scan"][data-state="failed"]' },
    { id: 'offer-failed', path: '/o/walkfail-offer-01', want: '[data-screen="offer"] [data-testid="failed"], [data-testid="failed"]' },
    { id: 'spot-link-failed', path: '/s/zzzzzzzzzz', want: '[data-screen="spot-gone"]' },
  ];
  const NEED = [];   // T-082.1c: every screen that wants a node is walked by scripts/app-walk-lost/walk.mjs t082
  // T-090.1: the pages of the common parts of the redesign (app/src/rw/stand.tsx). They are no screens of the app (not in app-screen-map.csv):
  // the whole walk leaves them out, they are shot when they are named
  const NAMED = ['kit', 'feed', 'states', 'loading', 'pin', 'hello', 'sheet'].map((n) => (
    { id: `stand-rw-${n}`, base: 'stand', path: `/stand/rw-${n}`, want: `[data-screen="rw-${n}"]` })).concat(
    // T-090.11.1: poker, the panel of a raise
    { id: 'stand-chat-game-raise', base: 'stand', path: '/stand/chat-game-poker', act: async (p) => { await p.click('[data-testid="raise-open"]'); }, want: '[data-testid="raise-panel"]' });
  // T-090.1: the second argument, ids by comma: only these screens; a name that is in neither list is a FAIL. The last line then says PARTIAL
  const ONLY = (process.argv[3] ?? '').split(',').filter(Boolean);
  const unknown = ONLY.filter((id) => ![...WALK, ...NAMED].some((s) => s.id === id));
  for (const id of unknown) console.error(`app-walk: FAIL ${id}: no such screen in WALK and NAMED of shoot.mjs`);
  let failed = unknown.length;
  const rows = [];
  const records = [];
  const browser = await chromium.launch();
  try {
    for (const s of ONLY.length ? [...WALK, ...NAMED].filter((x) => ONLY.includes(x.id)) : WALK) {
      const at = s.base === 'stand' ? stand : base;
      const files = [];
      let note = '';
      for (const [w, h] of WIDTHS) for (let look = 0; look < 2; look++) {
        // T-082.7.10: the state the frame is named by is visible right before the frame, else the page is opened again, else FAIL
        const ctx = await browser.newContext({ viewport: { width: w, height: h } });
        if (s.init) await s.init(ctx);
        const page = await ctx.newPage();
        try {
          await page.goto(at + s.path, { waitUntil: 'load', timeout: 30000 });
          if (s.noWait) await page.waitForTimeout(900);
          else { await page.waitForSelector('[data-screen]', { timeout: 15000 }).catch(() => {}); await page.waitForTimeout(1200); }
          if (s.act) await s.act(page);
          let ok = await page.waitForSelector(s.want, { timeout: 8000 }).then(() => true, () => false);
          await page.waitForTimeout(800);
          ok ||= (await page.locator(`${s.want} >> visible=true`).count()) > 0;   // T-082.5c: a late screen is measured too
          await settleAnimations(page);   // T-082.7.5: finite animations end before the measure and the frame (a timeout is a step error: the catch below counts it)
          const screens = [...new Set(await page.$$eval('[data-screen]', (els) => els.map((e) => e.getAttribute('data-screen'))))].join(',');
          const record = ok ? await measureScreen(page, s.id, w, h).catch((e) => { console.error(`app-walk: measure FAIL ${s.id} ${w}: ${e.message}`); return { id: s.id, w, h, violations: ['measure-failed'] }; }) : null;
          const there = (await page.locator(`${s.want} >> visible=true`).count()) > 0;
          if (!there && look === 0) { console.log(`app-walk: reopen ${s.id} ${w}x${h}: ${s.want} is not on screen`); continue; }
          if (record && there) records.push(record);
          else if (there) throw new Error('the screen came too late to be measured');   // a frame without a record reads as GONE in the baseline check
          const name = there ? `${s.id}-${w}.png` : `fail-${s.id}-${w}.png`;
          await page.screenshot({ path: `${out}/${name}` });
          files.push(name);
          console.log(`app-walk: ${s.id} ${w}x${h} screens=${screens} want=${there ? 'yes' : 'NO'}`);
          if (!there) { failed++; note = `ожидаемого экрана (${s.want}) нет, на кадре: ${screens || 'ничего'}`; console.error(`app-walk: FAIL ${s.id} ${w}x${h}: ${note}`); }
        } catch (e) { failed++; note = e.message; console.error(`app-walk: FAIL ${s.id} ${w}x${h}: ${e.message}`); }
        finally { await ctx.close(); }
        break;
      }
      rows.push({ id: s.id, path: s.path, files, note });
    }
  } finally { await browser.close(); }
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const html = `<!doctype html><meta charset="utf-8"><title>app-shots walk</title>
<style>body{font:14px sans-serif;margin:16px;background:#eee}h2{margin:24px 0 4px}.row{display:flex;gap:8px;align-items:flex-start}figure{margin:0}figure img{display:block;border:1px solid #999;max-height:420px;max-width:100%}figcaption{font-size:12px}.bad{color:#b00}</style>
<h1>app-shots walk: ${rows.length} экранов × ${WIDTHS.length} ширины</h1>
${rows.map((r) => `<h2 id="${esc(r.id)}">${esc(r.id)} <small>${esc(r.path)}</small></h2>${r.note ? `<p class="bad">${esc(r.note)}</p>` : ''}<div class="row">${r.files.map((f) => `<figure><img src="${esc(f)}" loading="lazy"><figcaption>${esc(r.id)} × ${esc(f.replace(/^.*-(\d+)\.png$/, '$1'))}</figcaption></figure>`).join('')}</div>`).join('\n')}
<h1>Нужны данные (личность на устройстве и узел): кадров нет</h1>
<ul>${NEED.map(([id, why]) => `<li><b>${esc(id)}</b>: ${esc(why)}</li>`).join('')}</ul>`;
  writeFileSync(`${out}/index.html`, html);
  writeReport(`${out}/report-app.json`, records);
  for (const [id, why] of NEED) console.log(`app-walk: NEED-DATA ${id}: ${why}`);
  console.log(`app-walk: ${ONLY.length ? 'PARTIAL ' : ''}screens=${rows.length} png=${rows.reduce((n, r) => n + r.files.length, 0)} failed=${failed}`);
  await browser.close().catch(() => {});
  process.exit(failed ? 1 : 0);
}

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
