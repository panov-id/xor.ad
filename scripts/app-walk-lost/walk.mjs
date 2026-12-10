// Runs INSIDE the app-walk-lost container (scripts/app-walk-lost/run.sh): «Seen him?» (T-045) against a real node.
// Usage: node walk.mjs <out dir>; env PREVIEW_URL, PW_MODULE (path of playwright-core's index.mjs), WALK_BREAK (optional).
// Three browser contexts, three identities registered through the app's own screens:
//   owner     publishes a lost notice (/write/lost), later opens it from the feed and sees the dot of the neighbour's mark
//   neighbour opens the notice, «I saw him here», TAPS the map (a point, no words), sends
//   stranger  opens the same notice: sees that a mark exists, never a point
// Prints `walk-lost: <step> ok|FAIL <why>` per step; PNGs of the three screens go to <out>; rc 1 on any FAIL.
// WALK_BREAK=no-tap: the neighbour does not tap the map; WALK_BREAK=leak-point: the node's answer to the neighbour is given
// a point (page.route). Either way the walk must then FAIL (that is the check of the check).
import { pathToFileURL } from 'node:url';

const out = process.argv[2];
const base = process.env.PREVIEW_URL;
const BREAK = process.env.WALK_BREAK || '';
if (!out || !base || !process.env.PW_MODULE) { console.error('walk-lost: FAIL usage: node walk.mjs <out dir> (env PREVIEW_URL, PW_MODULE)'); process.exit(2); }
const { chromium } = await import(pathToFileURL(process.env.PW_MODULE).href);

const PIN = '483915';
const WHO = 'Grey cat Mitsos';
// the paper code is the crypto's first 16-byte random draw (app: registerFull of scripts/design/back-walk.mjs); each person has their own,
// or the three identities would share keys
const CODES = { owner: 'K7QM2XWDPE4R9FTE', neighbour: 'M3PQ8VXD2KT7R5ZB', stranger: 'W9HC4NJ6S1GE0A8Y' };
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const SHORT = 6000;   // an element that must be there already
const LONG = 20000;   // a screen that needs the node

let failed = 0;
let broken = null;    // the first FAIL: later steps that depend on it say so
const step = (name, ok, why = '') => {
  console.log(`walk-lost: ${name} ${ok ? 'ok' : 'FAIL'}${why ? ' ' + why : ''}`);
  if (!ok) { failed++; broken ??= name; }
  return ok;
};
// runs a step's body; an exception is the FAIL's reason
async function run(name, body, needs = null) {
  if (needs && broken) { step(name, false, `not run: ${broken} failed before`); return null; }
  try { const r = await body(); step(name, true, typeof r === 'string' ? r : ''); return r ?? true; }
  catch (e) { step(name, false, String(e.message ?? e).split('\n')[0].slice(0, 300)); return null; }
}

const browser = await chromium.launch();

async function person(who, address) {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'en-US',
    // every person from an address of their own (relay/node/src/lib/client_ip.ts), as web/e2e/fixtures/address.ts does
    extraHTTPHeaders: { 'x-origin-token': 'walk-lost-origin-token', 'x-client-ip': address },
  });
  await ctx.addInitScript(([code, alphabet]) => {
    try { localStorage.setItem('lang-asked', '1'); } catch {}
    // one chosen place for all three, so they are neighbours and no place step stands between the paper code and the feed
    try { localStorage.setItem('place.v1', JSON.stringify({ lat: 41.69, lon: 44.8, name: 'Sololaki' })); } catch {}
    const real = crypto.getRandomValues.bind(crypto); let used = false;
    crypto.getRandomValues = (a) => {
      if (!used && a instanceof Uint8Array && a.length === 16) { used = true; for (let i = 0; i < 16; i++) a[i] = alphabet.indexOf(code[i]); return a; }
      return real(a);
    };
  }, [CODES[who], ALPHABET]);
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log(`walk-lost: ${who} pageerror ${String(e).slice(0, 200)}`));
  // what the node answered to the notice's marks: the body as the browser read it
  const seenBodies = [];
  page.on('response', (r) => {
    const u = new URL(r.url());
    if (r.request().method() === 'GET' && /^\/feed\/[0-9a-fA-F-]{36}\/seen$/.test(u.pathname)) r.text().then((t) => seenBodies.push({ status: r.status(), text: t })).catch(() => {});
  });
  await page.goto(base + '/', { waitUntil: 'load' });
  return { ctx, page, seenBodies };
}

// the screen asks for two of the four groups of the person's own paper code (data-pair)
async function register(page, code, { cards }) {
  await page.click('[data-testid="start"]', { timeout: LONG });
  await page.waitForSelector('[data-screen="register-1"]', { timeout: SHORT });
  await page.fill('[data-testid="name"]', 'Alex'); await page.fill('[data-testid="age"]', '32'); await page.check('[data-testid="consent"]');
  await page.click('[data-testid="next"]'); await page.waitForSelector('[data-screen="register-2"]', { timeout: SHORT });
  await page.fill('[data-testid="pin"]', PIN); await page.waitForSelector('[data-screen="register-2b"]', { timeout: SHORT });
  await page.fill('[data-testid="pin-again"]', PIN); await page.waitForSelector('[data-screen="register-3"]', { timeout: 90000 });
  await page.click('[data-testid="wrote"]'); await page.waitForSelector('[data-screen="register-3-check"]', { timeout: SHORT });
  const pair = (await page.locator('[data-testid="paper-groups"]').getAttribute('data-pair')).split(',').map(Number);
  const inputs = page.locator('[data-testid="paper-groups"] input');
  for (const [i, g] of pair.entries()) await inputs.nth(i).fill(code.slice((g - 1) * 4, g * 4));
  await page.click('[data-testid="confirm"]');
  // «how it works» and the place may come first; take whichever comes
  for (let t = Date.now(); Date.now() - t < LONG;) {
    const at = await page.waitForSelector('[data-screen="intro"], [data-screen="place"], [data-screen="feed"]', { timeout: LONG }).then((n) => n.getAttribute('data-screen')).catch(() => null);
    if (at === 'intro') await page.click('[data-testid="intro-close"], [data-screen="intro"] [data-testid="place-here"]', { timeout: 3000 }).catch(() => null);
    else if (at === 'place') await page.click('[data-testid="place-here"]', { timeout: 3000 }).catch(() => null);
    else break;
    await page.waitForTimeout(100);
  }
  await page.waitForSelector('[data-screen="feed"]', { timeout: LONG });
  if (cards) await page.waitForSelector('[data-testid="cards"] [data-testid="card"]', { timeout: LONG });
}

const go = (page, path) => page.evaluate((u) => { history.pushState({}, '', u); dispatchEvent(new PopStateEvent('popstate', { state: {} })); }, path);
const noticeCard = (page) => page.locator('[data-testid="card"]', { hasText: WHO }).first();
async function openNotice(page) {
  await go(page, '/feed');
  await page.waitForSelector('[data-screen="feed"]', { timeout: SHORT });
  await noticeCard(page).locator('[data-testid="card-open"]').click({ timeout: LONG });
  await page.waitForSelector('[data-screen="lost"] [data-testid="lost-text"]', { state: 'visible', timeout: SHORT });
}
// the notice lists exactly one mark (a node-side poll of a locator: see the note on waitForFunction below)
async function oneMark(page) {
  const marks = page.locator('[data-screen="lost"] [data-testid="lost-mark"]');
  let n = 0;
  for (const t = Date.now(); Date.now() - t < LONG;) { n = await marks.count(); if (n === 1) return; await page.waitForTimeout(150); }
  throw new Error(`the notice lists ${n} mark(s) after ${LONG} ms, want 1`);
}
// a screen is shot once it has stopped moving: no running animation and the screen fully opaque (T-065.2: the first
// stranger-lost.png was taken mid-transition, the notice half faded in)
// (no waitForFunction in this walk: the app's CSP has no 'unsafe-eval' and Playwright's polling of it was refused at random, 10.12)
async function settled(page) {
  let last = '';
  for (const t = Date.now(); Date.now() - t < LONG;) {
    const s = await page.evaluate(() => {
      let o = 1; for (let e = document.querySelector('[data-screen="lost"]'); e; e = e.parentElement) o *= Number(getComputedStyle(e).opacity);
      // an endless animation (a live pulse) never ends: only finite ones are waited for, the endless are named
      const run = document.getAnimations().filter((a) => a.playState === 'running');
      const endless = run.filter((a) => a.effect?.getTiming().iterations === Infinity);
      return { o, running: run.length - endless.length, endless: endless.map((a) => a.animationName || a.id || a.constructor.name).join(',') };
    });
    if (s.o > 0.99 && s.running === 0) { if (s.endless) console.log(`walk-lost: settled with endless animation(s): ${s.endless}`); return; }
    last = `opacity ${s.o.toFixed(2)}, ${s.running} animation(s) running`;
    await page.waitForTimeout(150);
  }
  throw new Error(`the screen did not settle in ${LONG} ms: ${last}`);
}
// the marks of the notice as the node answered the page's read (waited for: it is a request after the screen's mount)
async function marksRead(who, from) {
  for (let t = Date.now(); Date.now() - t < SHORT;) {
    if (who.seenBodies.length > from) { const b = who.seenBodies.at(-1); return { ...b, json: (() => { try { return JSON.parse(b.text); } catch { return null; } })() }; }
    await who.page.waitForTimeout(200);
  }
  throw new Error('the page did not read GET /feed/<id>/seen');
}

try {
  const P = {};
  // identities are made one by one: the owner's notice has to be in the feed before the others register (their feed has a card to wait for)
  P.owner = await person('owner', '203.0.113.11');
  await run('owner-register', () => register(P.owner.page, CODES.owner, { cards: false }));

  await run('owner-publish', async () => {
    await go(P.owner.page, '/write/lost');
    await P.owner.page.waitForSelector('[data-screen="composer"][data-state="lost"]', { timeout: SHORT });
    await P.owner.page.fill('[data-testid="lost-who"]', WHO);
    await P.owner.page.fill('[data-testid="lost-signs"]', 'Shy, white paw');
    await P.owner.page.fill('[data-testid="lost-seen"]', 'Molos, near the kiosk');
    await P.owner.page.click('[data-testid="send"]', { timeout: SHORT });
    await P.owner.page.waitForSelector('[data-screen="lost-print"]', { timeout: LONG });
  }, 'needs');

  P.neighbour = await person('neighbour', '203.0.113.12');
  await run('neighbour-register', () => register(P.neighbour.page, CODES.neighbour, { cards: true }), 'needs');

  const n = P.neighbour.page;
  await run('neighbour-open-notice', () => openNotice(n), 'needs');
  await run('neighbour-seen-screen', async () => {
    await n.click('[data-screen="lost"] [data-testid="lost-seen-here"]', { timeout: SHORT });
    await n.waitForSelector('[data-screen="lost-seen"] [data-testid="seen-map"]', { state: 'visible', timeout: SHORT });
  }, 'needs');
  await run('neighbour-tap-map', async () => {
    if (BREAK === 'no-tap') { await n.screenshot({ path: `${out}/neighbour-seen-map.png` }); throw new Error('WALK_BREAK=no-tap: the map was not touched'); }
    // a tap on the middle of the map: a point by hand, never the device's location
    await n.locator('[data-testid="seen-map"]').click({ timeout: SHORT });
    await n.waitForSelector('[data-testid="seen-map"] [data-testid="seen-pin"]', { timeout: SHORT });
    await n.screenshot({ path: `${out}/neighbour-seen-map.png` });
  }, 'needs');
  // the node's answers to the neighbour counted from before the send: only a read made after the mark is the evidence (T-065.1)
  let nBefore = 0;
  await run('neighbour-send-mark', async () => {
    if (BREAK === 'leak-point') {
      // the check of the check: the neighbour's marks come back WITH a point, as a node that leaked it would answer
      await n.route(/\/feed\/[0-9a-fA-F-]{36}\/seen$/, async (r) => {
        const real = await r.fetch(); const j = await real.json();
        j.items = (j.items ?? []).map((i) => ({ ...i, point: { lat: 41.69, lon: 44.8 } }));
        await r.fulfill({ response: real, json: j });
      });
    }
    nBefore = P.neighbour.seenBodies.length;
    await n.click('[data-screen="lost-seen"] [data-testid="send"]', { timeout: SHORT });   // disabled without a point: the click waits, then fails
    await n.waitForSelector('[data-screen="lost"]', { timeout: LONG });
    // the notice read its marks again: one mark now
    await oneMark(n);
  }, 'needs');
  await run('neighbour-sees-no-dot', async () => {
    // the node's answer to the neighbour who made the mark, not only the page: one mark, no point, not theirs
    const read = await marksRead(P.neighbour, nBefore);
    const items = read.json?.items ?? [];
    if (read.status !== 200 || items.length !== 1) throw new Error(`GET /feed/<id>/seen for the neighbour: status ${read.status}, ${items.length} item(s), want 200 and 1`);
    if (read.json?.mine === true) throw new Error('the node told the neighbour the notice is theirs (mine=true)');
    if (/"point"|"lat"|"lon"/.test(read.text)) throw new Error(`the node's answer to the neighbour who made the mark carries a point: ${read.text.slice(0, 200)}`);
    const dots = await n.locator('[data-testid="seen-dot"]').count();
    if (dots !== 0) throw new Error(`the neighbour who made the mark sees ${dots} dot(s)`);
    return 'one mark in the node\'s answer, no point in it, no dot on the page';
  }, 'needs');

  P.stranger = await person('stranger', '203.0.113.13');
  await run('stranger-register', () => register(P.stranger.page, CODES.stranger, { cards: true }), 'needs');
  await run('stranger-sees-mark-not-point', async () => {
    const s = P.stranger, before = s.seenBodies.length;
    await openNotice(s.page);
    const read = await marksRead(s, before);
    await oneMark(s.page);
    await settled(s.page);
    await s.page.screenshot({ path: `${out}/stranger-lost.png` });
    const state = await s.page.getAttribute('[data-screen="lost"]', 'data-state');
    const dots = await s.page.locator('[data-testid="seen-dot"]').count();
    const items = read.json?.items ?? [];
    const leaked = /"point"|"lat"|"lon"/.test(read.text);
    if (read.status !== 200 || items.length !== 1) throw new Error(`GET /feed/<id>/seen: status ${read.status}, ${items.length} item(s), want 200 and 1`);
    if (state !== 'open' || read.json?.mine === true) throw new Error(`the stranger is told this is their notice (data-state=${state}, mine=${read.json?.mine})`);
    if (dots !== 0) throw new Error(`the stranger sees ${dots} dot(s) on the map`);
    if (leaked) throw new Error(`the node's answer to the stranger carries a point: ${read.text.slice(0, 200)}`);
    return 'one mark listed; the node sent no point, the page drew no dot';
  }, 'needs');

  await run('owner-sees-dot', async () => {
    const o = P.owner, before = o.seenBodies.length;
    await openNotice(o.page);
    const read = await marksRead(o, before);
    const item = read.json?.items?.[0];
    if (read.json?.mine !== true || !item) throw new Error(`GET /feed/<id>/seen for the owner: status ${read.status}, mine=${read.json?.mine}, ${read.json?.items?.length ?? 0} item(s)`);
    if (typeof item.point?.lat !== 'number' || typeof item.point?.lon !== 'number') throw new Error(`the owner's mark has no point: ${read.text.slice(0, 200)}`);
    await o.page.waitForSelector('[data-screen="lost"][data-state="mine"] [data-testid="seen-dots-map"] [data-testid="seen-dot"]', { timeout: LONG });
    const dots = await o.page.locator('[data-testid="seen-dot"]').count();
    // the dot stands inside the map's box, not only in the DOM
    const inside = await o.page.evaluate(() => {
      const m = document.querySelector('[data-testid="seen-dots-map"]').getBoundingClientRect(), d = document.querySelector('[data-testid="seen-dot"]').getBoundingClientRect();
      return d.width > 0 && d.left >= m.left && d.right <= m.right && d.top >= m.top && d.bottom <= m.bottom;
    });
    await settled(o.page);
    await o.page.screenshot({ path: `${out}/owner-lost-dot.png` });
    if (dots !== 1) throw new Error(`${dots} dot(s) on the owner's map, want 1`);
    if (!inside) throw new Error('the dot is outside the map box');
    return `one dot at ${item.point.lat},${item.point.lon} (rounded by the node to 100 m)`;
  }, 'needs');

  // a screen of each person is kept even when a step failed before it (the evidence of where the walk stopped)
  for (const [who, P1] of Object.entries(P)) await P1.page.screenshot({ path: `${out}/${who}-last.png` }).catch(() => {});
  for (const P1 of Object.values(P)) await P1.ctx.close().catch(() => {});
} catch (e) {
  step('walk', false, String(e.message ?? e).split('\n')[0].slice(0, 300));
} finally {
  await browser.close();
}
console.log(`walk-lost: ${failed ? `${failed} step(s) FAIL, the first is ${broken}` : 'all steps ok'}${BREAK ? ` (WALK_BREAK=${BREAK})` : ''}`);
process.exit(failed ? 1 : 0);
