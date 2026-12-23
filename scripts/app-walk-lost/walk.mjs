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
// The measure (T-082.2a/b) is ONE file, app/design-audit/measure.mjs, read from the :ro mount of app/ (tests.compose.yml).
import { measureScreen, writeReport, settleAnimations } from '/src/app/design-audit/measure.mjs';
// T-083.2: the crowd (people, phrases, likes, chats, tables with guests) put on the node before the first frame of `t082`
import { fillCrowd, likeCrowd, loadPlan, meet, seatedTables, speak, startTables, STICKER } from '/src/app/design-audit/fill.mjs';

const out = process.argv[2];
const base = process.env.PREVIEW_URL;
const BREAK = process.env.WALK_BREAK || '';
if (!out || !base || !process.env.PW_MODULE) { console.error('walk-lost: FAIL usage: node walk.mjs <out dir> (env PREVIEW_URL, PW_MODULE)'); process.exit(2); }
const { chromium } = await import(pathToFileURL(process.env.PW_MODULE).href);
// T-082.7.6: the theme must not depend on the time of day: every context has theme-when:sosed=day before the page loads
// (app/src/brands/sosed/theme.ts WHEN_KEY; default «sun» = day or night by the sun at the person's place).
{
  const realLaunch = chromium.launch.bind(chromium);
  chromium.launch = async (...a) => {
    const b = await realLaunch(...a);
    const realNew = b.newContext.bind(b);
    b.newContext = async (...c) => {
      const ctx = await realNew(...c);
      await ctx.addInitScript(() => { try { localStorage.setItem('theme-when:sosed', 'day'); } catch {} });
      return ctx;
    };
    return b;
  };
}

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
    ...(process.argv[3] === 'variants' ? { bypassCSP: true } : {}),   // variants: page.addStyleTag needs the CSP out of the way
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

// T-082.7.6: the app locks after 5 minutes without input (depth/web-platform/idle.ts: a key, a pointer, a touch or a wheel anywhere in the
// document). The walk of 17 screens x 4 widths goes through the app by history.pushState and taps nothing, so it ran past 5 minutes and
// the next step stood on «Locked» (run 3: composer-filled, spot-new shows=locked). Every move of the walk is an input of the person:
// a key (Shift, no shortcut of the app reads it) starts the idle clock over. A page that is already locked is still met by go2 (PIN pad).
const go = (page, path) => page.evaluate((u) => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift' })); history.pushState({}, '', u); dispatchEvent(new PopStateEvent('popstate', { state: {} })); }, path);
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

// T-082.1 `t082` (run.sh passes it: `flow compose run -f tests.compose.yml --rm app-walk-lost t082`): not the lost walk but the
// walk of the screens that need a real node: one person registers to the end (steps 05, 05a, how it works, the place, the feed), then each
// screen of WANT is opened and shot at 390/820/1440/1920 as node-<id>-<w>.png. A screen that did not open is not shot: it is
// printed `walk-node: NOT-REACHED <id> path=<p> shows=<data-screen values>`. node-index.html is the fragment for index.html.
if (process.argv[3] === 't082') {
  const { writeFileSync } = await import('node:fs');
  const WIDTHS = [[390, 844], [820, 1180], [1440, 900], [1920, 1080]];
  const shot = [], missed = [], records = [];
  let plan = null;   // the crowd plan (T-083.2), read in the try below
  const ME = 'Alex';   // how the owner and the neighbour see each other (both registered as Alex, 32; the match chip shows the name only): the crowd have other names
  const rowOf = (p) => p.locator('[data-testid="chat"]', { hasText: ME }).first();
  const matchOf = (p) => p.locator('[data-testid="match"]', { hasText: ME }).locator('[data-testid="open-match"]').first();
  let neighbourMeetTalks = 0;   // meet() talks of the neighbour (n2): each one is a like by the neighbour of a crowd phrase (fill.mjs:175), so a card on /likes
  let filled = null;   // what fillCrowd returned (the crowd's open pages)
  // T-083.2c: the frames that show the crowd (feed, likes, talks, tables, one talk) are shot only when the data is there: no skeleton on the screen
  // and the same number of items at each of the four widths (a skeleton or a half-loaded list at 1440 was shot before). One line per width.
  const FILLED = { 'feed-cards': '[data-testid="card"]', 'likes-filled': '[data-testid="liked-card"]', 'inbox-chats': '[data-testid="chats"] [data-testid="chat"]',
    'tables-filled': '[data-testid="tables"] [data-testid="table-card"]', chat: '[data-testid="mine"], [data-testid="theirs"]' };
  // T-082.7.6: the expected number is what the walk itself put on the node, never the count of the first width (a list half loaded at 390 made it 1):
  //   chat           10: the lines of TALK below
  //   inbox-chats    set after `meet` (phase2): talks made by meet for the owner (fill.mjs meet() return, plan.meet.owner = 3) + the owner's own talk with the neighbour (1)
  //   tables-filled  set before the shot (phase2): tables made by fillCrowd (fill.mjs count.tables, plan.tables = 5) + the owner's «Evening chess» (1)
  //   likes-filled   set before the shot (phase2): the neighbour's like of PHRASE_A (likeIn, 1) + likeCrowd's return (fill.mjs likeCrowd, 3 asked)
  //   feed-cards     NOT derivable: the feed's size depends on what the node shows this viewer (moderation queue, age, place), so the number is the max of what stood
  //                  stable for STABLE_MS (a list only grows while it loads); a later width that differs from the first is a FAIL (see `seen`)
  const want = { chat: 10 };
  let ownerRows;   // T-082.7.6: rows the owner's talk list has right now: n1 after meet, n1+1 once the first TALK line made the talk with the neighbour (settleRows waits for it)
  const STABLE_MS = { 'feed-cards': 4000 };   // an underived count must hold this long; a derived one needs only DEFAULT_STABLE_MS
  const DEFAULT_STABLE_MS = 1200;
  const seen = {};   // id -> the count of the first width that stood; every other width must show the same
  const visibleCount = (page, sel) => page.$$eval(sel, (els) => els.filter((e) => e.checkVisibility()).length);
  const settleFilled = async (page, id, w) => {
    let n = -1, sk = 0, last = -2, ready = false, since = Date.now();
    for (const t = Date.now(); Date.now() - t < 40000;) {
      n = await visibleCount(page, FILLED[id]).catch(() => -1);
      sk = await visibleCount(page, '.k-ghost, [data-testid*="skeleton"], [class*="skeleton"]').catch(() => 0);
      // the open talk of the walk is the pane's talk only when it is opened: at a width with the pane the inbox shows the first talk, open ours
      if (id === 'chat' && n < want.chat) { await go(page, '/inbox').catch(() => null); await page.waitForTimeout(600); await rowOf(page).click({ timeout: 4000 }).catch(() => null); await page.waitForTimeout(1200); n = await visibleCount(page, FILLED[id]).catch(() => -1); }
      if (n !== last) { last = n; since = Date.now(); }   // the window of stability restarts when the count moves
      ready = sk === 0 && n > 0 && n >= (want[id] ?? 0) && Date.now() - since >= (STABLE_MS[id] ?? DEFAULT_STABLE_MS);
      if (ready) break;
      await page.waitForTimeout(600);
    }
    // the max of the stable counts (a list that only grows); a derived number is already in want and is not lowered
    if (ready) want[id] = Math.max(want[id] ?? 0, n);
    // every width shows the same number as the first one that stood, else the frame set is not one data set
    if (ready && seen[id] !== undefined && seen[id] !== n) {
      ready = false;
      console.log(`walk-node: dom ${id}@${w} FAIL count differs between widths: first width had ${seen[id]}, this one ${n}`);
    }
    if (ready && seen[id] === undefined) seen[id] = n;
    if (id === 'chat') await page.evaluate(() => { for (const l of document.querySelectorAll('[data-testid="lines"]')) l.scrollTop = l.scrollHeight; });   // the last lines in the frame
    // the entry animations are over (a talk's lines rise in one by one: a frame taken in the middle shows three of ten, faded)
    for (let k = 0, quiet = 0; k < 25 && quiet < 2; k++) {
      const running = await page.evaluate(() => document.getAnimations().filter((x) => x.playState === 'running' && x.effect?.getTiming().iterations !== Infinity).length).catch(() => 0);
      quiet = running === 0 ? quiet + 1 : 0;
      await page.waitForTimeout(400);
    }
    if (id === 'chat') await page.evaluate(() => { for (const l of document.querySelectorAll('[data-testid="lines"]')) l.scrollTop = l.scrollHeight; });
    await page.waitForTimeout(300);
    console.log(`walk-node: dom ${id}@${w}=${n}${ready ? '' : ` NOT-READY skeletons=${sk} want=${want[id] ?? '?'}`}`);
    // T-082.7.6: the clock text of the talk rows (it follows the node's own times, run to run; the row's stretched-w follows its width)
    const times = await page.$$eval('[data-testid="chat-time"]', (els) => els.map((e) => (e.innerText || '').trim())).catch(() => []);
    if (times.length) console.log(`walk-node: chat-time ${id}@${w} ${JSON.stringify(times)}`);
    if (!ready) {
      // a miss is a FAIL of the step (rc 1, listed in missed with id, width, what stood and what was awaited), never a quiet frame
      failed++;
      missed.push({ id, path: `@${w}`, shows: `FILLED count ${n} of ${want[id] ?? '?'} awaited, skeletons=${sk}, ${seen[id] !== undefined && seen[id] !== n ? 'first width had ' + seen[id] : '40 s passed'}` });
      console.log(`walk-node: FAIL ${id}@${w}: ${n} item(s) stand, ${want[id] ?? '?'} awaited, skeletons=${sk}`);
      console.log(`walk-node: dom ${id}@${w} items: ` + JSON.stringify(await page.$$eval(FILLED[id], (els) => els.map((e) => [e.getAttribute('data-testid'), e.checkVisibility(), (e.innerText || '').replace(/\s+/g, ' ').slice(0, 30)])).catch(() => null)));
    }
  };
  const domCount = async (page, id, sel) => console.log(`walk-node: dom ${id}=${await page.locator(sel).count()} (${sel})`);
  // T-082.1c: the full `measure:` line of every frame (57+ screens x 4) filled the output past the tool's 64 MB and cut the tar off;
  // the whole measure is in report-node.json, the log keeps the head of each line
  const log0 = console.log.bind(console);
  const logLines = [];   // the whole log goes to walk-log.txt in the tar too (the tool keeps only the ends of a long output)
  console.log = (...a) => { const t = typeof a[0] === 'string' ? a[0] : ''; if (!t.startsWith('measure:') && !t.startsWith('walk-node: cols')) logLines.push(a.join(' ')); log0(...(t.startsWith('measure:') ? [t.slice(0, 160)] : a)); };
  // T-082.7.6: the app locks after 5 idle minutes (depth/web-platform/idle.ts): a page that stood while another person was walked shows the PIN pad
  // in the frame. Before a wait for a screen and before every measure: a keydown (the activity the lock listens for) and, if locked already, the PIN.
  const awake = async (p) => {
    if (await p.locator('[data-screen="locked"]').count().catch(() => 0)) { await pinIn(p).catch(() => null); await p.waitForSelector('[data-screen="locked"]', { state: 'detached', timeout: 5000 }).catch(() => null); }
    await p.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift' }))).catch(() => null);
  };
  // T-082.7.6: a frame that is not itself a list screen but shows the owner's talk list (the side column at 1440/1920: composer-refused, lost-found,
  // lost-open-mine ...) is measured only with the full list: with 2 of 4 rows the group of equal rows is under STRETCH_MIN_SAME and a rule (stretched-w) is silent.
  // The expected number is ownerRows (n1 after `meet`, n1+1 after the first TALK line made the neighbour's talk). Only the owner's page (diagPages.A): the neighbour's inbox has
  // other rows. No screen of the walk ends or blocks the owner's talk (end/block only open a confirm, which is cancelled: chat-end-confirm, chat-block-confirm),
  // so no screen legitimately shows fewer rows after `want` is set. Zero visible rows = no list on this frame: nothing to wait for.
  const settleRows = async (page, id, w) => {
    const sel = FILLED['inbox-chats'], need = ownerRows;
    if (need === undefined || page !== diagPages.A) return;
    let n = await visibleCount(page, sel).catch(() => 0);
    if (n === 0) return;
    const t0 = Date.now();
    let last = -2, since = Date.now();
    for (; Date.now() - t0 < 40000; await page.waitForTimeout(600)) {
      n = await visibleCount(page, sel).catch(() => -1);
      if (n !== last) { last = n; since = Date.now(); }
      if (n >= need && Date.now() - since >= DEFAULT_STABLE_MS) return;
    }
    failed++;
    missed.push({ id, path: `@${w}`, shows: `talk list partial: ${n} of ${need} rows, waited ${Date.now() - t0} ms` });
    console.log(`walk-node: FAIL ${id}@${w}: talk list has ${n} visible row(s), ${need} awaited, waited ${Date.now() - t0} ms`);
  };
  // T-082.7.8: `… --rm app-walk-lost t082 feed,reg-place`: only these screens are measured and shot (the steps between them still run) and the
  // walk stops once each has its frames. A look at an edit, never the evidence of the whole walk: the last line says PARTIAL, not `screens=`.
  const ONLY = new Set((process.argv[4] ?? '').split(',').filter(Boolean));
  // T-082.7.10: a frame is named by a state, so before EVERY frame that state is VISIBLE at that width (`sel`); a resize can remount the
  // screen (the talk moves into the inbox's pane at 1440), so a lost state is opened again (`reopen`, no side effects); still not there = FAIL.
  // visible: has a box and is not at opacity 0 (a sheet at the first step of its entry animation is in the DOM and not in the picture).
  // A page hears of a new width only when a frame is drawn, and a sheet then comes in anew: `draw` draws one (the picture is dropped).
  const onScreen = (page, sel) => page.locator(`${sel} >> visible=true`).evaluateAll((els) => els.some((e) => e.checkVisibility({ opacityProperty: true }))).catch(() => false);
  const stands = async (page, sel, ms) => {
    for (const t = Date.now(); ; await page.waitForTimeout(150)) {
      if (await onScreen(page, sel)) return true;
      if (Date.now() - t >= ms) return false;
    }
  };
  const draw = (page) => page.screenshot().catch(() => null);
  // the sheets (.wpop, an entry animation) were left out of some pictures with the DOM saying they stood: the frame is taken with the sheet
  // set at the animation's last step and no animation, and it is a frame of the state only if it differs from the same page with the sheet hidden
  const picture = async (page) => {
    await page.evaluate(() => { for (const e of document.querySelectorAll('.wpop')) { e.style.animation = 'none'; e.style.transform = 'none'; e.style.opacity = '1'; } });
    const png = await page.screenshot();
    const sheets = await page.evaluate(() => { const l = [...document.querySelectorAll('.wpop')].filter((e) => e.checkVisibility()); for (const e of l) e.style.visibility = 'hidden'; return l.length; });
    if (!sheets) return png;
    const bare = await page.screenshot();
    await page.evaluate(() => { for (const e of document.querySelectorAll('.wpop')) e.style.visibility = ''; });
    return bare.equals(png) ? null : png;
  };
  const openAgain = async (page, id, w, sel, reopen) => {
    if (!reopen) return;
    console.log(`walk-node: reopen ${id}@${w}: ${sel} is not on screen`);
    await reopen().catch((e) => console.log(`walk-node: reopen ${id}@${w} failed: ${msg(e)}`));
    await page.waitForTimeout(900);
  };
  // `after` (T-082.7.12): a live press on the screen just shot; it runs before the partial walk's exit, and also when `id` is not named
  const all = async (page, id, path, sel, reopen, after) => {
    if (ONLY.size && !ONLY.has(id)) { if (after) await after(); return; }
    const files = [];
    for (const [w, h] of WIDTHS) {
      await awake(page);
      await page.setViewportSize({ width: w, height: h });
      await draw(page);
      await page.waitForTimeout(900);
      const settle = async () => { if (FILLED[id]) await settleFilled(page, id, w); else await settleRows(page, id, w); };
      await settle();
      // two looks: the state can also go while the frame is measured (a code that expires, a sheet that closes)
      for (let look = 0; ; look++) {
      let there = await stands(page, sel, 2000);
      if (!there && look < 2) {
        await openAgain(page, id, w, sel, reopen);
        there = await stands(page, sel, 12000);
        if (there) await settle();
      }
      if (!there || look >= 2) {
        const s = await shows(page).catch(() => '?');
        failed++;
        missed.push({ id, path: `@${w}`, shows: `${s} (wanted ${sel})` });
        console.log(`walk-node: FAIL ${id}@${w}: the state is not on screen, shows=${s} wanted=${sel}`);
        await page.screenshot({ path: `${out}/fail-${id}-${w}.png` }).catch(() => {});
        break;
      }
      // T-082.7.6: the pointer of the last click stays where it was; the element under it is :hover, and which one it is depends on the
      // step before (a button of «away» under the click that opened it). The pointer goes to the corner (the browser's own start) before every measure.
      await page.mouse.move(0, 0).catch(() => null);
      await page.waitForTimeout(150);
      const record = await measureScreen(page, id, w, h).catch((e) => { console.log(`walk-node: measure FAIL ${id} ${w}: ${e.message}`); return { id, w, h, violations: ['measure-failed'] }; });
      // T-082.7.1: the form column and the brand panel from the DOM (one frame from register-1 to the feed)
      console.log(`walk-node: cols ${id} ${w} ` + JSON.stringify(await page.evaluate(() => {
        const wd = (s) => { const e = document.querySelector(s); return e ? Math.round(e.getBoundingClientRect().width) : null; };
        const back = document.querySelector('[data-testid="register-back"]');
        return { form: wd('.nd-reg-split > .nd-form'), brand: wd('.nd-reg-split > .nd-splash'), backY: back ? Math.round(back.getBoundingClientRect().top + back.getBoundingClientRect().height / 2) : null,
          bg: getComputedStyle(document.querySelector('main.nd-screen')).backgroundImage.slice(0, 40) };
      }).catch(() => null)));
      await settleAnimations(page).catch((e) => { failed++; console.log(`walk-node: FAIL ${id} ${w}: ${e.message}`); });   // T-082.7.5
      await draw(page);
      await settleAnimations(page).catch(() => null);   // a failure to settle was already counted above
      if (!(await onScreen(page, sel))) continue;
      const png = await picture(page);
      if (!png) { console.log(`walk-node: not painted ${id}@${w}: the sheet is in the DOM and not in the picture`); continue; }
      records.push(record);
      writeFileSync(`${out}/node-${id}-${w}.png`, png);
      files.push(`node-${id}-${w}.png`);
      break;
      }
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForSelector('[data-testid="chat-pane"]', { state: 'detached', timeout: 5000 }).catch(() => null);   // the app is narrow again
    await page.waitForTimeout(400);
    shot.push({ id, path, files });
    console.log(`walk-node: shot ${id} x${files.length}`);
    if (after) await after();
    if (ONLY.size && [...ONLY].every((k) => shot.some((r) => r.id === k))) {
      writeReport(`${out}/report-node.json`, records);
      writeFileSync(`${out}/walk-log.txt`, logLines.join('\n') + '\n');
      console.log(`walk-node: PARTIAL ${[...ONLY].join(',')} png=${shot.reduce((n, r) => n + r.files.length, 0)} failed=${failed}`);
      process.exit(failed ? 1 : 0);
    }
  };
  // ---- T-082.1c: the screens that need people, a talk, a table, a spot, a notice (one real node, three registered people) ----
  const msg = (e) => String(e?.message ?? e).split('\n')[0].slice(0, 200);
  const shows = async (page) => [...new Set(await page.$$eval('[data-screen]', (els) => els.map((e) => e.getAttribute('data-screen'))))].join(',');
  // waits for `sel`, shoots the screen at the four widths as node-<id>-*.png; a miss is written to missed (rc 1 at the end)
  const see = async (page, id, path, sel, settle = 900, reopen, after) => {
    await awake(page);
    let ok = await stands(page, sel, 12000);
    if (!ok && reopen) { await openAgain(page, id, 'first', sel, reopen); ok = await stands(page, sel, 12000); }
    await page.waitForTimeout(settle);
    if (ok) { await all(page, id, path, sel, reopen, after); return true; }
    const s = await shows(page).catch(() => '?');
    missed.push({ id, path, shows: s + ' (wanted ' + sel + ')' }); failed++;
    await diag(id);
    console.log(`walk-node: NOT-REACHED ${id} path=${path} shows=${s} wanted=${sel}`);
    return false;
  };
  // what each person's page shows when a step failed: the screens, the testids, the first words, a frame
  const diagPages = {};
  const diag = async (id) => {
    for (const [who, p] of Object.entries(diagPages)) {
      try {
        const t = await p.evaluate(() => ({ url: location.pathname, screens: [...new Set([...document.querySelectorAll('[data-screen]')].map((e) => e.getAttribute('data-screen') + (e.getAttribute('data-state') ? ':' + e.getAttribute('data-state') : '')))].join(','),
          tids: [...new Set([...document.querySelectorAll('[data-testid]')].map((e) => e.getAttribute('data-testid')))].slice(0, 45).join(','), text: document.body.innerText.replace(/\s+/g, ' ').slice(0, 260) }));
        console.log(`walk-node: diag ${id} ${who} ${JSON.stringify(t)}`);
        await p.screenshot({ path: `${out}/fail-${id}-${who}.png` }).catch(() => {});
      } catch {}
    }
  };
  // a step that may throw: the reason goes to missed for each id it was to shoot
  const attempt = async (ids, body) => {
    try { await body(); } catch (e) {
      await diag([].concat(ids)[0] ?? 'step');
      for (const id of [].concat(ids)) if (!shot.some((r) => r.id === id) && !missed.some((m) => m.id === id)) { missed.push({ id, path: '', shows: 'ERROR ' + msg(e) }); failed++; }
      console.log(`walk-node: ERROR ${[].concat(ids).join(',')}: ${msg(e)}`);
    }
  };
  // a press that must change the screen: `body` presses and waits for the change; a throw is a FAIL of the walk (rc 1)
  const press = async (name, body) => {
    try { console.log(`walk-node: press ${name} ok ${await body()}`); }
    catch (e) { failed++; console.log(`walk-node: press ${name} FAIL ${msg(e)}`); }
  };
  // status: a number answers the node's GET with it, 'hang' never answers; `fn` is given `release`, which lets the node answer again
  const holdRoute = async (page, re, fn, status) => {
    const h = (r) => (r.request().method() === 'GET' && !(r.request().headers().accept ?? '').includes('text/html')) ? (status === 'hang' ? new Promise(() => {}) : r.fulfill({ status, contentType: 'application/json', body: '{}' })) : r.fallback();
    await page.route(re, h);
    try { await fn(() => page.unroute(re, h)); } finally { await page.unroute(re, h).catch(() => {}); }
  };
  const pinIn = async (p, pin = PIN) => { for (const d of pin) await p.click(`[data-testid="pad-${d}"]`); };
  // a new tab of the person's own browser: the kept identity asks the PIN (no 30 s grace in a new tab)
  const tab = async (who, url, { id, wrong } = {}) => {
    const p = await who.ctx.newPage();
    await p.goto(base + url, { waitUntil: 'load' });
    const asked = await p.waitForSelector('[data-screen="unlock"]', { timeout: 10000 }).then(() => true, () => false);
    if (asked) {
      if (id) await see(p, id, url, '[data-screen="unlock"]');
      if (wrong) { await pinIn(p, '111111'); await see(p, wrong, url, '[data-screen="unlock-error"]', 600); await p.waitForTimeout(1500); }
      await pinIn(p);
    }
    return p;
  };
  const PHRASE_A = 'Anyone for a walk by the river tonight?';
  const PHRASE_B = 'Looking for a chess partner near Sololaki';
  const write = async (p, text, id) => {
    await go2(p, '/write');
    await p.waitForSelector('[data-screen="composer"]', { timeout: SHORT });
    await p.fill('[data-testid="text"]', text);
    if (id) await see(p, id, '/write', '[data-testid="send"]:not([disabled])', 500, async () => { await go2(p, '/write'); await p.fill('[data-testid="text"]', text); });
    await p.click('[data-testid="send"]', { timeout: SHORT });
    await p.waitForSelector('[data-screen="feed"]', { timeout: LONG });
  };
  const cardOf = (p, text) => p.locator('[data-testid="card"]', { hasText: text }).first();
  // the like is on the card's own screen (the tile has none at the phone's width): open the card, press «I'm in»
  const likeIn = async (p, text, id) => {
    await go2(p, '/feed');
    await p.waitForSelector('[data-screen="feed"]', { timeout: SHORT });
    await p.getByText(text).first().click({ timeout: LONG });
    await p.waitForSelector('[data-screen="card"]', { timeout: SHORT });
    await p.click('[data-screen="card"] [data-testid="like"]', { timeout: SHORT });
    await p.waitForSelector('[data-testid="like-line"], [data-testid="matched"]', { timeout: LONG });
    if (id) await see(p, id, '/feed', '[data-screen="card"]');
    await p.click('[data-screen="card"] [data-testid="back"]', { timeout: 4000 }).catch(() => p.goBack().catch(() => null));
    await p.waitForTimeout(600);
  };
  // the app locks after 5 idle minutes (Locked: the PIN pad): a person waiting while another one is walked is asked again
  const go2 = async (p, path) => { if (await p.locator('[data-screen="locked"]').count()) { await pinIn(p); await p.waitForTimeout(1800); } await go(p, path); };
  const phase2 = async (A, page) => {
    const B = await person('neighbour', '203.0.113.22');
    await register(B.page, CODES.neighbour, { cards: false });
    step('register-neighbour', true);
    const C = await person('stranger', '203.0.113.23');   // no identity: the links open before any unlock
    diagPages.A = page; diagPages.B = B.page; diagPages.C = C.page;
    // the node's refusals (and every POST of spots and tables) in the log: the reason a step failed
    for (const [who, p] of Object.entries(diagPages)) p.on('response', async (r) => {
      const u = new URL(r.url());
      if (/\.(js|css|png|svg|woff2?|json|ico)$/.test(u.pathname) || (r.status() < 400 && !(r.request().method() === 'POST' && /^\/(spots|tables)/.test(u.pathname)))) return;
      console.log(`walk-node: http ${who} ${r.request().method()} ${u.pathname} ${r.status()} ${(await r.text().catch(() => '')).slice(0, 160)}`);
    });

    // ---- phrases, the feed with phrases, a card ----
    await attempt(['composer-filled', 'feed-sent'], async () => {
      await write(page, PHRASE_A, 'composer-filled');
      await see(page, 'feed-sent', '/feed', '[data-screen="feed"]');
    });
    await attempt('my-phrase', async () => {
      await go2(page, '/feed');
      await page.getByText(PHRASE_A).first().click({ timeout: SHORT });
      await see(page, 'my-phrase', '/feed', '[data-screen="my-phrase"]');
    });
    // «read first»: the node answers a phrase 202 {state: "checking"} when its queue reads it (depth/core/client.ts POST /feed); the walk gives that answer, once
    await attempt('my-phrase-checking', async () => {
      const h = (r) => r.request().method() === 'POST' ? r.fulfill({ status: 202, contentType: 'application/json', body: JSON.stringify({ id: '11111111-2222-4333-8444-555555555555', state: 'checking' }) }) : r.fallback();
      await page.route(/\/feed$/, h);
      try {
        await write(page, 'A phrase the queue reads first', null);
        await page.getByText('A phrase the queue reads first').first().click({ timeout: SHORT });
        await see(page, 'my-phrase-checking', '/feed', '[data-screen="my-phrase"][data-state="checking"]');
      } finally { await page.unroute(/\/feed$/, h).catch(() => {}); }
    });
    await attempt([], async () => write(B.page, PHRASE_B));
    // T-083.2b: talks for the two who shoot: people of the crowd like their phrase, they like back, both say «talk», lines both ways
    await attempt([], async () => {
      const n1 = await meet({ plan, ps: filled.ps, me: page, myText: PHRASE_A, meName: ME, crowd: plan.meet.owner });
      const n2 = await meet({ plan, ps: filled.ps, me: B.page, myText: PHRASE_B, meName: ME, crowd: plan.meet.neighbour });
      step('meet', n1 >= 3 && n2 >= 3, `owner talks=${n1} neighbour talks=${n2}`);
      neighbourMeetTalks = n2;
      want['inbox-chats'] = n1 + 1;   // the owner's inbox: the talks meet made + the talk with the neighbour that TALK starts (T-082.7.6)
      ownerRows = n1;   // the neighbour's talk does not exist yet: it starts with the first TALK line
    });
    await attempt(['feed-cards', 'feed-card'], async () => {
      await go2(B.page, '/feed');
      await cardOf(B.page, PHRASE_A).waitFor({ timeout: LONG });
      await see(B.page, 'feed-cards', '/feed', '[data-testid="card"]');
      await cardOf(B.page, PHRASE_A).locator('[data-testid="card-open"]').click({ timeout: SHORT });
      await see(B.page, 'feed-card', '/feed', '[data-screen="card"]');
      await B.page.click('[data-screen="card"] [data-testid="back"]', { timeout: 4000 }).catch(() => go2(B.page, '/feed'));
      if (await B.page.locator('[data-screen="card"]').count()) await B.page.goBack().catch(() => null);
      await B.page.waitForTimeout(500);
    });
    // errors of the node's lists, as the person sees them
    await attempt('feed-error', () => holdRoute(page, /\/feed(\?.*)?$/, async () => { await go2(page, '/inbox'); await go2(page, '/feed'); await see(page, 'feed-error', '/feed', '[data-testid="error"], [data-nd4-id="feed-error"]'); }, 500));
    await attempt('inbox-error', () => holdRoute(page, /\/inbox(\?.*)?$/, async () => { await go2(page, '/feed'); await go2(page, '/inbox'); await see(page, 'inbox-error', '/inbox', '[data-testid="error"]'); }, 500));
    await attempt('tables-error', () => holdRoute(page, /\/tables(\?.*)?$/, async () => { await go2(page, '/feed'); await go2(page, '/tables'); await see(page, 'tables-error', '/tables', '[data-testid="error"]'); }, 500));
    await go2(page, '/feed');

    // ---- likes, the match, the talk ----
    await attempt(['feed-liked', 'likes-filled'], async () => {
      await likeIn(B.page, PHRASE_A, 'feed-liked');
      const nCrowdLiked = await likeCrowd(B.page, plan, 3);   // T-083.2: the neighbour's «likes» list is not one card: three phrases of the crowd more
      // /likes = every phrase the neighbour said «I'm in» to (screens/talks/Likes.tsx:1): PHRASE_A (likeIn) + likeCrowd's + one per meet talk of the neighbour
      // (fill.mjs:175, plan.meet.neighbour = 3): 1+3+3 = 7, as in runs E and F (T-082.7.6)
      want['likes-filled'] = 1 + nCrowdLiked + neighbourMeetTalks;
      await go2(B.page, '/likes');
      await B.page.locator('[data-testid="liked-card"]').first().waitFor({ timeout: LONG }).catch(() => null);
      await see(B.page, 'likes-filled', '/likes', '[data-screen="likes"]');
    });
    await attempt(['feed-card-matched', 'inbox-match', 'match', 'match-waiting'], async () => {
      await likeIn(page, PHRASE_B, 'feed-card-matched');
      await go2(page, '/inbox');
      await matchOf(page).waitFor({ timeout: LONG });
      await see(page, 'inbox-match', '/inbox', '[data-testid="matches"] [data-testid="match"]');
      await matchOf(page).click({ timeout: SHORT });
      await see(page, 'match', '/match', '[data-screen="match"][data-view]');
      await page.click('[data-testid="talk"]', { timeout: SHORT });
      await see(page, 'match-waiting', '/match', '[data-testid="waiting"]');
    });
    await attempt(['match-they-agreed'], async () => {
      await go2(B.page, '/inbox');
      await matchOf(B.page).waitFor({ timeout: LONG });
      await matchOf(B.page).click({ timeout: SHORT });
      await see(B.page, 'match-they-agreed', '/match', '[data-screen="match"][data-view]');
      await B.page.click('[data-testid="talk"]', { timeout: SHORT });
      await rowOf(B.page).waitFor({ timeout: LONG });
    });
    let chatOk = false;
    await attempt(['inbox-chats', 'chat'], async () => {
      await go2(B.page, '/inbox');
      // T-083.2b: a talk of ten lines both ways (short and long, emoji, a sticker), the talk picked by the person's words, not first
      const TALK = [[B.page, 'Hi! The river sounds good. 🌊'], [page, 'Great, at nine by the bridge?'], [B.page, 'Perfect 👍'],
        [page, 'I will bring tea in a thermos and, if the weather holds, a blanket to sit on the steps by the water. Do you like ginger?'],
        [B.page, 'Ginger yes! And a book, I may read you a paragraph 📖'], [page, STICKER], [B.page, 'Ha!'],
        [page, 'See you there, I will be the one in the yellow scarf 🧣'], [B.page, 'Text me if the bridge is crowded'], [page, 'Will do ✌️']];
      for (const [k, [who, text]] of TALK.entries()) {
        await speak(who, text, ME);
        if (k === 0) { ownerRows = want['inbox-chats']; await go2(page, '/inbox'); await see(page, 'inbox-chats', '/inbox', '[data-testid="chats"] [data-testid="chat"]'); await domCount(page, 'inbox-chats', '[data-testid="chats"] [data-testid="chat"]'); }
      }
      // the last line of the owner is kept by the page only once the other side has read it (acked): B opens the talk and reads it, else the pane at 1440/1920 lacks it
      await go2(B.page, '/inbox'); await rowOf(B.page).click({ timeout: LONG }); await B.page.waitForSelector('[data-testid="text"]', { timeout: LONG }); await B.page.waitForTimeout(3000);
      // the app keeps what a talk read in a map written when its screen closes (App.tsx heldLines); a talk opened at 1440 (the pane) is built from that map
      // while the screen's own talk is still open, so a line sent after the last close is missing there: leave the talk and open it again, the map has all ten
      await go2(page, '/inbox'); await rowOf(page).click({ timeout: LONG }); await page.waitForSelector('[data-testid="text"]', { timeout: LONG }); await page.waitForTimeout(1500);
      await page.waitForSelector('[data-testid="theirs"]', { timeout: LONG });
      chatOk = true;
      await see(page, 'chat', '/chat', '[data-testid="lines"] [data-testid="mine"]', 900, async () => { await go2(page, '/inbox'); await rowOf(page).click({ timeout: SHORT }); });
    });
    if (chatOk) {
      // a resize to 1920 and back turns the open chat into the inbox with the pane (the chat is the pane at that width): open it again before each step
      // T-083.2b: the inbox now has four talks that re-draw as lines arrive: open the talk again (up to three times) until it stands, then let it settle
      // T-082.7.6: opens the talk and returns only with it open (chat-more visible on a data-screen=chat); else throws with what the page shows.
      // The row is <li data-testid="chat"> (app/src/screens/talks/Inbox.tsx:99), its onOpen is on the TalkRow inside (:100-102); the list is read again
      // when rows arrive (useInbox, Inbox.tsx:30-50), so the locator is taken fresh each try and the click is retried on the new row, not waited blindly.
      // T-082.7.10: the talk is a screen on the phone and the tablet, a pane of the inbox at 1440/1920; it is this talk by its data-id
      const talkId = await page.locator('[data-screen="chat"]').first().getAttribute('data-id', { timeout: SHORT }).catch(() => null);
      // the frame of the talk is the one of the width: a page that is not in front keeps the wide pane for a while after it is narrowed (the app
      // hears of the width at the next drawing, a click draws), and a pane taken for the talk at 390 is gone under the next click
      const talk = (p) => `${p.viewportSize().width >= 1440 ? '[data-testid="chat-pane"]' : '[data-screen="chat"]'}${talkId ? `[data-id="${talkId}"]` : ''} [data-testid="chat-more"]`;
      const chatInOf = async (p) => {
        const opened = () => onScreen(p, talk(p));
        for (let k = 0; k < 3 && !(await opened()); k++) {
          await go2(p, '/inbox');
          await awake(p);
          const row = rowOf(p);
          if (await row.waitFor({ state: 'visible', timeout: LONG }).then(() => true, () => false)) await row.click({ timeout: SHORT }).catch(() => null);
          await stands(p, talk(p), 8000);
        }
        if (!(await opened())) {
          const d = await p.evaluate(() => ({ url: location.pathname, screens: [...new Set([...document.querySelectorAll('[data-screen]')].map((e) => e.getAttribute('data-screen')))].join(','), rows: document.querySelectorAll('[data-testid="chat"]').length })).catch(() => ({}));
          throw new Error(`chat not opened: url=${d.url} screens=${d.screens} rows=${d.rows}`);
        }
      };
      const chatIn = () => chatInOf(page);
      // T-083.5: a sheet left on another step (chat-span) covers chat-more. A shot screen closes it by the resize; with `t082 <ids>` the
      // chat is not shot, so it is closed here.
      const menu = async () => { await chatIn(); if (!(await page.locator('[data-testid="chat-actions"][data-step="menu"]').count())) { if (await page.locator('[data-testid="chat-actions"]').count()) await page.click('[data-testid="menu-close"]', { timeout: SHORT }); await page.click('[data-testid="chat-more"]', { timeout: SHORT }); } };
      // T-082.7.10: the ways back to a state at another width. None of them changes the talk: no span picked, no confirm pressed, no game
      // offered or answered (a sheet is opened and shut; the game's panel only reads the game there is).
      const seenOne = (p, t) => p.locator(`[data-testid="${t}"] >> visible=true`).first();
      const tap = (p, t) => seenOne(p, t).click({ timeout: SHORT });
      const talkAgain = async (p) => {
        await chatInOf(p);
        for (const t of ['menu-cancel', 'menu-close', 'stickers-veil', 'safety-back']) {
          if (await seenOne(p, t).count()) { await seenOne(p, t).click({ timeout: 3000, position: { x: 4, y: 4 } }).catch(() => null); await p.waitForTimeout(400); }
        }
      };
      const inMenu = (...then) => async () => { await talkAgain(page); for (const t of ['chat-more', ...then]) await tap(page, t); };
      const inGame = (p) => async () => { await talkAgain(p); if (!(await seenOne(p, 'chat-game').count())) await tap(p, 'quick-game'); };
      await attempt('chat-stickers', async () => { await chatIn(); await page.click('[data-testid="quick-stickers"]', { timeout: SHORT }); await see(page, 'chat-stickers', '/chat', '[data-testid="chat-stickers"]', 900, async () => { await talkAgain(page); await tap(page, 'quick-stickers'); }); await page.click('[data-testid="stickers-veil"]', { timeout: 3000 }).catch(() => null); });
      await attempt('chat-more', async () => { await menu(); await see(page, 'chat-more', '/chat', '[data-testid="chat-actions"][data-step="menu"] [data-testid="chat-menu"]', 900, inMenu()); });
      await attempt('chat-span', async () => { await menu(); await page.click('[data-testid="span"]', { timeout: SHORT }); await see(page, 'chat-span', '/chat', '[data-testid="chat-actions"][data-step="span"] [data-testid="chat-menu"]', 900, inMenu('span')); await page.click('[data-testid="span-1h"], [data-testid^="span-"]', { timeout: 3000 }).catch(() => null); });
      await attempt('chat-safety', async () => { await menu(); await page.click('[data-testid="show-safety"]', { timeout: SHORT }); await see(page, 'chat-safety', '/chat', '[data-screen="chat-safety"]', 900, inMenu('show-safety')); await page.click('[data-testid="safety-back"]', { timeout: 3000 }).catch(() => null); });
      await attempt('chat-keys', async () => { await menu(); await page.click('[data-testid="rekey-ask"]', { timeout: SHORT }); await see(page, 'chat-keys', '/chat', '[data-testid="rekey-waiting"]', 900, () => talkAgain(page)); });
      await attempt('chat-game', async () => { await chatIn(); await page.click('[data-testid="quick-game"]', { timeout: SHORT }).catch(() => page.click('[data-testid="game-toggle"]', { timeout: 3000 })); await see(page, 'chat-game', '/chat', '[data-testid="chat-game"]', 900, inGame(page)); await page.click('[data-testid="game-hide"]', { timeout: 3000 }).catch(() => null); });
      await attempt('chat-end-confirm', async () => { await menu(); await page.click('[data-testid="end"]', { timeout: SHORT }); await see(page, 'chat-end-confirm', '/chat', '[data-screen="chat-end-confirm"]', 900, inMenu('end')); await page.click('[data-testid="menu-cancel"]', { timeout: 3000 }).catch(() => null); });
      // a game from the talk: A offers, B sees the offer and accepts, the board is on both screens, A gives up (the finished game)
      await attempt(['chat-game-waiting', 'chat-game-offer', 'chat-game-board', 'chat-game-board-b', 'chat-game-over'], async () => {
        await chatInOf(page);
        // T-083.5: «cancel» of chat-end-confirm leaves the menu open over quick-game (a shot screen closes it by the resize, `t082 <ids>` does not)
        if (await page.locator('[data-testid="chat-actions"]').count()) await page.click('[data-testid="menu-close"]', { timeout: SHORT });
        await page.click('[data-testid="quick-game"]', { timeout: SHORT });
        await page.click('[data-testid="game-propose"]', { timeout: SHORT });
        await see(page, 'chat-game-waiting', '/chat', '[data-testid="game-waiting"]', 900, inGame(page));
        await chatInOf(B.page);
        // the offer opens B's game panel by itself only as a live event while B's chat is open (crowd.mjs:776-777 says so); B was opened
        // here AFTER A's offer (run 2: B in /chat, panel closed, no game-accept for 20 s). So wait for the card by its state: open the
        // panel by the dice chip when it is shut (the panel reads GET /chats/<id>/game on mount), and when the panel is open without
        // the card for 5 s, shut it and open it again (a new read). The whole wait is still LONG.
        {
          const card = B.page.locator('[data-testid="game-accept"]:visible');
          const panel = B.page.locator('[data-testid="chat-game"]');
          for (let t = Date.now(), since = Date.now(); !(await card.count()); await B.page.waitForTimeout(400)) {
            if (Date.now() - t > LONG) throw new Error(`B did not get the game card in ${LONG} ms (panel: ${await panel.count() ? 'open' : 'shut'})`);
            if (!(await panel.count())) { await B.page.click('[data-testid="quick-game"]', { timeout: 3000 }).catch(() => null); since = Date.now(); }
            else if (Date.now() - since > 5000) { await B.page.click('[data-testid="game-hide"]', { timeout: 3000 }).catch(() => null); await B.page.waitForTimeout(300); since = Date.now(); }
          }
        }
        await see(B.page, 'chat-game-offer', '/chat', '[data-testid="game-accept"]', 900, inGame(B.page));
        await chatInOf(B.page);
        if (!(await B.page.locator('[data-testid="game-accept"]').count())) await B.page.click('[data-testid="quick-game"]', { timeout: SHORT }).catch(() => null);
        await B.page.click('[data-testid="game-accept"]', { timeout: SHORT });
        await B.page.waitForSelector('[data-testid="chat-game"][data-stage="playing"]', { timeout: LONG });
        await chatInOf(page);
        if (!(await page.locator('[data-testid="chat-game"][data-stage="playing"]').count())) await page.click('[data-testid="quick-game"]', { timeout: SHORT }).catch(() => null);
        await page.waitForSelector('[data-testid="chat-game"][data-stage="playing"]', { timeout: LONG });
        await see(page, 'chat-game-board', '/chat', '[data-testid="game-board"]', 900, inGame(page));
        // T-082.7.12: «roll» pressed live, by whoever's move it is. After both boards are shot (the dice change them), before the game ends
        const roll = () => press('chat-game-roll', async () => {
          for (const [who, p] of [['owner', page], ['neighbour', B.page]]) {
            await inGame(p)();
            await p.waitForSelector('[data-testid="game-board"]', { timeout: LONG });
            const key = p.locator('[data-testid="roll"] >> visible=true');
            if (!(await key.count())) continue;
            const before = await p.locator('[data-testid="die"]').count();
            await key.click({ timeout: SHORT });
            await p.waitForSelector('[data-testid="die"]', { state: 'attached', timeout: LONG });
            return `by ${who}: dice on the board ${before} -> ${await p.locator('[data-testid="die"]').count()}`;
          }
          throw new Error('neither side has the roll key');
        });
        await see(B.page, 'chat-game-board-b', '/chat', '[data-testid="game-board"]', 900, inGame(B.page), roll);
        await chatInOf(page);
        if (!(await page.locator('[data-testid="game-more"]').count())) await page.click('[data-testid="quick-game"]', { timeout: SHORT }).catch(() => null);
        await page.click('[data-testid="game-more"]', { timeout: SHORT });
        await page.click('[data-testid="game-resign"]', { timeout: SHORT });
        await see(page, 'chat-game-over', '/chat', '[data-testid="chat-game"][data-stage="over"]', 900, inGame(page));
        await chatInOf(page);
        await page.click('[data-testid="game-hide"]', { timeout: 3000 }).catch(() => null);
      });
      await attempt('chat-block-confirm', async () => { await menu(); await page.click('[data-testid="block"]', { timeout: SHORT }); await see(page, 'chat-block-confirm', '/chat', '[data-screen="chat-block-confirm"]', 900, inMenu('block')); await page.click('[data-testid="menu-cancel"]', { timeout: 3000 }).catch(() => null); });
    }

    await attempt('composer-refused', async () => {
      await go2(page, '/write'); await page.waitForSelector('[data-screen="composer"]', { timeout: SHORT });
      await page.fill('[data-testid="text"]', 'Write me on https://spam.example or call +995 555 12 34 56');
      await page.click('[data-testid="send"]', { timeout: SHORT });
      await see(page, 'composer-refused', '/write', '[data-screen="composer"][data-state="refused"]');
      await go2(page, '/feed');
    });

    // ---- tables: the creator's view and a guest's ----
    let tableId = null;
    await attempt(['new-table-2', 'new-table-3', 'tables-mine', 'table-creator'], async () => {
      await go2(page, '/tables/new'); await page.waitForSelector('[data-screen="new-table"]', { timeout: SHORT });
      await page.click('[data-testid="new-table-game-chess"]', { timeout: SHORT });
      await page.click('[data-testid="new-table-next"]', { timeout: SHORT });
      await page.waitForSelector('[data-screen="new-table"][data-step="2"]', { timeout: SHORT });
      await page.locator('[id^="new-table-set-"]').first().click({ timeout: 3000 }).catch(() => null);
      await page.fill('[data-testid="new-table-name"]', 'Evening chess');
      await see(page, 'new-table-2', '/tables/new', '[data-screen="new-table"][data-step="2"]');
      await page.click('[data-testid="new-table-next"]', { timeout: SHORT });
      await see(page, 'new-table-3', '/tables/new', '[data-screen="new-table"][data-step="3"]');
      await page.click('[data-testid="new-table-go"]', { timeout: SHORT });
      await page.waitForSelector('[data-screen="tables"], [data-testid="tables-mine"]', { timeout: LONG });
      await go2(page, '/tables/mine');
      const mine = page.locator('[data-testid="table-mine"]').first();
      await mine.waitFor({ timeout: LONG });
      tableId = await mine.getAttribute('data-id');
      await see(page, 'tables-mine', '/tables/mine', '[data-testid="tables-mine"] [data-testid="table-mine"]');
      await go2(page, '/table/' + tableId);
      await see(page, 'table-creator', '/table/' + tableId, '[data-screen^="table"]');
    });
    await attempt(['tables-filled', 'table-guest'], async () => {
      want['tables-filled'] = filled.tables + (tableId ? 1 : 0);   // the tables fillCrowd made (plan.tables) + the owner's «Evening chess» (T-082.7.6)
      await startTables(filled);   // T-083.5: the crowd's rounds, just before the frame (the guests become players)
      await go2(B.page, '/tables');
      await B.page.locator('[data-testid="table-card"]').first().waitFor({ timeout: LONG });
      const seated = await seatedTables(B.page, filled);
      step('seated', seated >= 4, `${seated} table(s) of the list show two or more seated, want 4 or more`);
      await see(B.page, 'tables-filled', '/tables', '[data-testid="tables"] [data-testid="table-card"]');
      await go2(B.page, '/table/' + tableId);
      await see(B.page, 'table-guest', '/table/' + tableId, '[data-screen^="table"]');
    });

    // ---- spots: the poster, the organiser's pages, a member's feed ----
    let spotId = null, spotCode = null;
    await attempt(['spot-poster', 'spot-new-filled'], async () => {
      await go2(page, '/spots/new'); await page.waitForSelector('[data-screen="spot-new"]', { timeout: SHORT });
      await page.fill('[data-testid="spot-name"]', 'Riverside bench');
      await see(page, 'spot-new-filled', '/spots/new', '[data-screen="spot-new"]');
      await page.click('[data-testid="spot-make"]', { timeout: SHORT });
      await see(page, 'spot-poster', '/spots/poster', '[data-screen="spot-poster"]');
      spotCode = await page.evaluate(() => history.state?.code ?? null);
      if (!spotCode) throw new Error('no paper code in the poster entry');
    });
    await attempt(['spot-owner', 'spot-mine', 'spot-live', 'spot-live-paused', 'spot-pin'], async () => {
      const p = await tab(A, '/join#c=' + encodeURIComponent(spotCode));
      await p.waitForSelector('[data-screen="spot-feed"]', { timeout: LONG });
      spotId = decodeURIComponent(new URL(p.url()).pathname.split('/').pop());
      await see(p, 'spot-owner', '/spot/' + spotId, '[data-screen="spot-feed"][data-state="ready"]');
      await go2(p, '/spots/mine/' + spotId);
      await see(p, 'spot-mine', '/spots/mine/' + spotId, '[data-screen="spot-mine"][data-state="ready"]');
      await go2(p, '/spots/live/' + spotId);
      await see(p, 'spot-live', '/spots/live/' + spotId, '[data-screen="spot-live"][data-state="ready"]');
      await p.click('[data-testid="spot-live-pause"]', { timeout: 3000 }).catch(() => null);
      await see(p, 'spot-live-paused', '/spots/live/' + spotId, '[data-screen="spot-live"][data-state="paused"]');
      await go2(p, '/spots/pin/' + spotId);
      await see(p, 'spot-pin', '/spots/pin/' + spotId, '[data-screen="spot-pin"]');
      const reMine = new RegExp('/spots/' + spotId + '$'), reLive = new RegExp('/spots/' + spotId + '/live$');
      for (const [kind, status] of [['failed', 500], ['loading', 'hang']]) {
        await holdRoute(p, reMine, async (release) => {
          await go2(p, '/feed'); await go2(p, '/spots/mine/' + spotId);
          await attempt('spot-mine-' + kind, () => see(p, 'spot-mine-' + kind, '/spots/mine/' + spotId, `[data-screen="spot-mine"][data-state="${kind}"]`, 400));
          await go2(p, '/feed'); await go2(p, '/spot/' + spotId);
          // T-082.7.12: «Try again» of the failed feed, pressed live once the node answers again
          const again = kind !== 'failed' ? undefined : () => press('spot-feed-retry', async () => {
            await release();
            await p.click('[data-testid="retry"]', { timeout: SHORT });
            await p.waitForSelector('[data-screen="spot-feed"][data-state="ready"]', { timeout: LONG });
            return 'data-state=ready';
          });
          await attempt('spot-feed-' + kind, () => see(p, 'spot-feed-' + kind, '/spot/' + spotId, `[data-screen="spot-feed"][data-state="${kind}"]`, 400, undefined, again));
        }, status);
        await holdRoute(p, reLive, async () => {
          await go2(p, '/feed'); await go2(p, '/spots/live/' + spotId);
          await attempt('spot-live-' + kind, () => see(p, 'spot-live-' + kind, '/spots/live/' + spotId, `[data-screen="spot-live"][data-state="${kind}"]`, 400));
        }, status);
      }
      await p.close();
    });
    await attempt('spot', async () => {
      const p = await tab(B, '/join#c=' + encodeURIComponent(spotCode));
      await see(p, 'spot', '/spot/' + spotId, '[data-screen="spot-feed"][data-state="ready"]');
      await p.close();
    });

    // ---- the notice and the links that open before any unlock (a person with no seat) ----
    const cp = C.page;
    await attempt(['flyer', 'lost-open', 'lost-seen'], async () => {
      await go2(page, '/write/lost'); await page.waitForSelector('[data-screen="composer"][data-state="lost"]', { timeout: SHORT });
      await page.fill('[data-testid="lost-who"]', WHO); await page.fill('[data-testid="lost-signs"]', 'Shy, white paw'); await page.fill('[data-testid="lost-seen"]', 'Molos, near the kiosk');
      await page.click('[data-testid="send"]', { timeout: SHORT });
      await see(page, 'flyer', '/flyer', '[data-screen="lost-print"]');
      await go2(B.page, '/feed'); await openNotice(B.page);
      await see(B.page, 'lost-open', '/feed', '[data-screen="lost"][data-state="open"]');
      await B.page.click('[data-testid="lost-seen-here"]', { timeout: SHORT });
      await see(B.page, 'lost-seen', '/feed', '[data-screen="lost-seen"]');
      await go2(B.page, '/feed');
    });
    let lostId = null;
    await attempt('lost-page', async () => {
      await go2(B.page, '/feed');
      await B.page.waitForSelector('[data-screen="feed"]', { timeout: SHORT });
      lostId = await noticeCard(B.page).getAttribute('data-id', { timeout: LONG });
      await cp.goto(base + '/l/' + lostId, { waitUntil: 'load' });
      await see(cp, 'lost-page', '/l/' + lostId, '[data-screen="lost-scan"][data-state="live"]');
    });
    await attempt('lost-page-gone', async () => { await cp.goto(base + '/l/00000000-0000-4000-8000-000000000000', { waitUntil: 'load' }); await see(cp, 'lost-page-gone', '/l/<unknown>', '[data-screen="link-gone"][data-state="gone"]'); });
    await attempt(['lost-open-mine', 'lost-found'], async () => {
      await go2(page, '/feed'); await openNotice(page);
      await see(page, 'lost-open-mine', '/feed', '[data-screen="lost"][data-state="mine"]');
      await page.click('[data-testid="lost-menu"]', { timeout: SHORT }); await page.waitForTimeout(300); await page.click('[data-testid="lost-menu"]', { timeout: SHORT });
      await see(page, 'lost-found', '/feed', '[data-screen="lost-found"]');
    });
    await attempt('lost-page-found', async () => { await cp.goto(base + '/l/' + lostId, { waitUntil: 'load' }); await see(cp, 'lost-page-found', '/l/' + lostId, '[data-screen="lost-scan"][data-state="found"]'); });
    await attempt('lost-page-loading', () => holdRoute(cp, new RegExp('/l/' + lostId), async () => { await cp.goto(base + '/l/' + lostId, { waitUntil: 'load' }); await see(cp, 'lost-page-loading', '/l/' + lostId, '[data-screen="lost-scan"][data-state="loading"]', 300); }, 'hang'));
    await attempt('spot-link-loading', () => holdRoute(cp, new RegExp('/s/' + spotCode), async () => { await cp.goto(base + '/s/' + spotCode, { waitUntil: 'load' }); await see(cp, 'spot-link-loading', '/s/' + spotCode, '[data-screen="spot-link"][data-state="loading"]', 300); }, 'hang'));
    await attempt('spot-link', async () => { await cp.goto(base + '/s/' + encodeURIComponent(spotCode), { waitUntil: 'load' }); await see(cp, 'spot-link', '/s/' + spotCode, '[data-screen="spot-scan"]'); });
    await attempt('spot-gone', async () => { await cp.goto(base + '/s/zzzzzzzzzz', { waitUntil: 'load' }); await see(cp, 'spot-gone', '/s/<unknown>', '[data-screen="spot-gone"]'); });
    await attempt('offer', async () => { await cp.goto(base + '/o/walkoffer-live-01', { waitUntil: 'load' }); await see(cp, 'offer', '/o/<code>', '[data-screen="offer"]'); });
    await attempt('offer-disabled', async () => { await cp.goto(base + '/o/walkoffer-off-001', { waitUntil: 'load' }); await see(cp, 'offer-disabled', '/o/<code>', '[data-screen="offer"]'); });
    await attempt('offer-missing', async () => { await cp.goto(base + '/o/walkoffer-none-01', { waitUntil: 'load' }); await see(cp, 'offer-missing', '/o/<code>', '[data-testid="missing"]'); });

    // ---- the cabinet of a venue: a session row of node.sh (the letter's link is mail), its cookie carried by the route (the cookie is __Host-, https only) ----
    await attempt(['cabinet-venues', 'cabinet-offers', 'cabinet-new-offer', 'cabinet-new-offer-past', 'cabinet-new-offer-far'], async () => {
      const cctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'en-US',
        extraHTTPHeaders: { 'x-origin-token': 'walk-lost-origin-token', 'x-client-ip': '203.0.113.25' } });
      await cctx.addInitScript(() => { try { localStorage.setItem('lang-asked', '1'); } catch {} });
      // T-082.7.6: the cabinet's offer form puts «today + 7 days» in its date pill ("28 Dec" in run 2, another day in run 1) and the form's
      // «past» and «far» states are counted from today. The page's clock is moved to a fixed day (it keeps running): the same text and states
      // on any day the walk runs. Only the cabinet's context: the identities' pages (keys, grace, TTLs) keep the real clock.
      const DAY0 = Date.UTC(2026, 11, 1, 9, 0, 0);
      await cctx.addInitScript((day0) => {
        const RD = Date, off = day0 - RD.now();
        class FD extends RD { constructor(...a) { if (a.length) super(...a); else super(RD.now() + off); } static now() { return RD.now() + off; } }
        globalThis.Date = FD;
      }, DAY0);
      await cctx.route(/\/adv(\/|$)/, (r) => r.continue({ headers: { ...r.request().headers(), cookie: '__Host-adv=0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef' } }));
      const cp2 = await cctx.newPage();
      diagPages.Cab = cp2;
      await cp2.goto(base + '/adv', { waitUntil: 'load' });
      await see(cp2, 'cabinet-venues', '/adv', '[data-screen="cabinet-venues"]');
      await cp2.click('[data-testid="cab-tab-offers"], [data-testid="cab-rail-offers"]', { timeout: SHORT });
      await see(cp2, 'cabinet-offers', '/adv/offers', '[data-screen="cabinet-offers"]');
      await cp2.click('[data-testid="offer-new"]', { timeout: SHORT });
      await see(cp2, 'cabinet-new-offer', '/adv/new-offer', '[data-screen="cabinet-new-offer"]');
      const until = cp2.locator('[data-testid="offer-until"] input, input[data-testid="offer-until"]').first();
      const dayIn = (n) => new Date(DAY0 + n * 86400000).toISOString().slice(0, 10);
      await until.fill(dayIn(-3));
      await see(cp2, 'cabinet-new-offer-past', '/adv/new-offer', '[data-testid="offer-lives"][data-state="past"]', 300);
      await until.fill(dayIn(150));
      await see(cp2, 'cabinet-new-offer-far', '/adv/new-offer', '[data-testid="offer-lives"][data-state="far"]', 300);
      await cctx.close();
    });

    // ---- the gate of a person who keeps an identity: the PIN, a wrong PIN ----
    await attempt(['unlock', 'unlock-error'], async () => { const p = await tab(B, '/feed', { id: 'unlock', wrong: 'unlock-error' }); await p.close(); });

    // ---- Me's other pages, then the away screen last (it hides the person) ----
    const SUBS = [['me-age', 'age'], ['me-filter', 'filter'], ['me-pin', 'pin'], ['me-reissue', 'reissue'], ['me-place-qr', 'place-qr'], ['me-statements', 'statements'], ['me-support', 'support'], ['me-hidden', 'hidden'],
      ['me-blocked', 'blocked'], ['me-reset', 'reset'], ['me-hub-visibility', 'hub-visibility'], ['me-hub-security', 'hub-security'], ['me-move', 'move']];
    for (const [id, sub] of SUBS) await attempt(id, async () => { await go2(page, '/me/' + sub); await see(page, id, '/me/' + sub, '[data-screen]:not([data-screen="me"]):not([data-screen="feed"])', 900, () => go2(page, '/me/' + sub)); await go2(page, '/feed'); });
    await attempt(['me-away', 'away'], async () => {
      await go2(page, '/me/away'); await page.waitForSelector('[data-testid="away-go"]', { timeout: SHORT });
      await see(page, 'me-away', '/me/away', '[data-testid="away-go"]');
      // the 5-minute lock can fall in the pause (the frames of 13 pages without a tap): a second look, the PIN pad is entered by go2
      await go2(page, '/me/away'); await page.waitForTimeout(800); await go2(page, '/me/away'); await page.waitForTimeout(500);
      await page.click('[data-testid="away-hour"]', { timeout: SHORT }); await page.click('[data-testid="away-go"]', { timeout: SHORT });
      await see(page, 'away', '/away', '[data-screen="away"]');
    });

    // ---- the move, last (it ends the person's seat): B asks for a code on the old device, a second browser arrives with it, B says yes (scripts/flow/crowd.mjs moveDevice) ----
    await attempt(['departure-code', 'arrival-check', 'departure-check', 'departure-done', 'arrival-approved'], async () => {
      const bp = B.page;
      const dctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'en-US',
        extraHTTPHeaders: { 'x-origin-token': 'walk-lost-origin-token', 'x-client-ip': '203.0.113.24' } });
      await dctx.addInitScript(() => { try { localStorage.setItem('lang-asked', '1'); } catch {} });
      const d = await dctx.newPage();
      diagPages.D = d;
      const field = d.locator('[data-testid="arrive-code"]');
      // D: from the start to the code field (Arrival.tsx: arrive-code)
      const dToField = async () => {
        await d.goto(base + '/', { waitUntil: 'load' });
        await d.click('[data-testid="start"]', { timeout: LONG });
        await d.click('[data-testid="arrive"]', { timeout: SHORT });
        await field.waitFor({ timeout: SHORT });
      };
      // B: the PIN, then the code of the move (Departure.tsx: move-pin pad, move-go, move-code); returns the nine signs
      const bAsk = async () => {
        await go2(bp, '/me');   // T-082.7.10: the screen is left first: /me/move over itself kept the expired ending and had no PIN pad
        await go2(bp, '/me/move');
        for (const dg of PIN) await bp.click('[data-testid="pad-' + dg + '"]', { timeout: SHORT });
        const goBtn = bp.locator('[data-testid="move-go"]:visible');
        if (await goBtn.count()) await goBtn.first().click({ timeout: 4000 }).catch(() => null);
        const shown = bp.locator('[data-testid="move-code"]:visible').first();
        await shown.waitFor({ timeout: 60000 });
        const code = (await shown.innerText()).replace(/[^0-9A-Z]/gi, '').toUpperCase();
        if (code.length !== 9) throw new Error(`move code is «${code}», not nine signs`);
        return code;
      };
      // the code to D, then D shows arrive-check and B shows move-check (both by selector)
      const typeAndMeet = async (code) => {
        await field.pressSequentially(code);
        await d.locator('[data-testid="arrive-check"]:visible').first().waitFor({ timeout: 30000 });
        await bp.locator('[data-testid="move-check"]:visible').first().waitFor({ timeout: 30000 });
      };
      await dToField();
      let code = await bAsk();
      const meetAgain = async () => { await dToField(); await typeAndMeet(await bAsk()); };
      await see(bp, 'departure-code', '/me/move', '[data-testid="move-code"]:visible', 300, async () => { code = await bAsk(); });
      await field.pressSequentially(code);
      await d.locator('[data-testid="arrive-check"]:visible').first().waitFor({ timeout: 30000 });
      await see(d, 'arrival-check', '/arrival', '[data-testid="arrive-check"]', 300, meetAgain);
      await see(bp, 'departure-check', '/me/move', '[data-testid="move-check"]:visible', 300, meetAgain);
      // The node's code lives 120 s (relay/node/src/routes/transfer.ts:46 INVITE_TTL_SECONDS); the four-width measures of the three frames can eat it.
      // Then B shows the ending (Departure.tsx:129-130 move-ending, data-state="expired" at :220) with no move-yes: a short second round, no frames, no measures.
      const yes = bp.locator('[data-testid="move-yes"]:visible');
      if (!(await yes.count()) || await bp.locator('[data-screen="departure"][data-state="expired"]').count()) {
        console.log('walk-node: the move code expired during the frames, a second round without frames');
        await dToField();   // D came back to the code field: a fresh load of / -> start -> arrive
        const again = await bAsk();   // B: /me/move reloads the screen with no code (move-pin again), a new move-code
        await typeAndMeet(again);
      }
      await yes.first().click({ timeout: SHORT });
      await see(bp, 'departure-done', '/me/move', '[data-screen="departure"][data-state="approved"]');
      await see(d, 'arrival-approved', '/arrival', '[data-screen="arrival"][data-state="approved"]');
      const pinRow = d.locator('[data-testid="arrive-pin"]');
      await pinRow.pressSequentially('271828');
      await pinRow.click(); await pinRow.press('End');
      await pinRow.pressSequentially('271828');
      await dctx.close();
    });
  };
  try {
    // T-083.2: the crowd first (the order of scripts/flow/crowd.mjs: register, place, phrases, likes, chats, tables with guests)
    plan = loadPlan();
    filled = await fillCrowd({ browser, base, plan });
    step('fill', filled.people >= 10 && filled.phrases >= 20 && filled.tables >= 4 && filled.likes >= 3,
      `people=${filled.people} phrases=${filled.phrases} tables=${filled.tables} likes=${filled.likes} chats=${filled.chats}`);
    const A = await person('owner', '203.0.113.21');
    const page = A.page;
    await page.click('[data-testid="start"]', { timeout: LONG });
    await page.waitForSelector('[data-screen="register-1"]', { timeout: SHORT });
    await page.fill('[data-testid="name"]', 'Alex'); await page.fill('[data-testid="age"]', '32'); await page.check('[data-testid="consent"]');
    await page.click('[data-testid="next"]'); await page.waitForSelector('[data-screen="register-2"]', { timeout: SHORT });
    await page.fill('[data-testid="pin"]', PIN); await page.waitForSelector('[data-screen="register-2b"]', { timeout: SHORT });
    await page.fill('[data-testid="pin-again"]', PIN); await page.waitForSelector('[data-screen="register-3"]', { timeout: 90000 });
    step('register-to-05', true);
    await page.waitForTimeout(800);
    await all(page, 'register-3', '/register', '[data-screen="register-3"]');
    await page.click('[data-testid="wrote"]'); await page.waitForSelector('[data-screen="register-3-check"]', { timeout: SHORT });
    await page.waitForTimeout(800);
    await all(page, 'register-3-check', '/register', '[data-screen="register-3-check"]');
    const pair = (await page.locator('[data-testid="paper-groups"]').getAttribute('data-pair')).split(',').map(Number);
    const inputs = page.locator('[data-testid="paper-groups"] input');
    for (const [i, g] of pair.entries()) await inputs.nth(i).fill(CODES.owner.slice((g - 1) * 4, g * 4));
    await page.click('[data-testid="confirm"]');
    const shotIn = new Set();
    for (let t = Date.now(); Date.now() - t < LONG;) {
      const at = await page.waitForSelector('[data-screen="intro"], [data-screen="place"], [data-screen="feed"]', { timeout: LONG }).then((n) => n.getAttribute('data-screen')).catch(() => null);
      if ((at === 'intro' || at === 'place') && !shotIn.has(at)) { shotIn.add(at); await page.waitForTimeout(800); await all(page, 'reg-' + at, '(after registration)', `[data-screen="${at}"]`); }
      if (at === 'intro') await page.click('[data-testid="intro-close"], [data-screen="intro"] [data-testid="place-here"]', { timeout: 3000 }).catch(() => null);
      else if (at === 'place') await page.click('[data-testid="place-here"]', { timeout: 3000 }).catch(() => null);
      else break;
      await page.waitForTimeout(100);
    }
    await page.waitForSelector('[data-screen="feed"]', { timeout: LONG });
    step('register-to-feed', true);
    const WANT = [
      ['feed', '/feed'], ['me', '/me'], ['me-lang', '/me/lang', 'lang'], ['me-theme', '/me/theme', 'theme'], ['me-name', '/me/name', 'edit-name'],
      ['me-place', '/me/place', 'place'], ['me-notifications', '/me/notifications', 'notifications'], ['me-legal', '/me/legal', 'legal'],
      ['inbox', '/inbox'], ['likes', '/likes'], ['tables', '/tables'], ['new-table', '/tables/new'], ['composer', '/write'], ['composer-lost', '/write/lost', 'composer'],
      ['departure', '/move', 'departure'], ['place', '/place'], ['spot-new', '/spots/new'],
    ];
    for (const [id, path, scr] of WANT) {
      await go2(page, path);
      const want = scr ?? id;
      const sel = `[data-screen="${want}"], [data-screen^="${want}-"]`;
      const ok = await stands(page, sel, 9000);
      await page.waitForTimeout(1200);
      const shows = [...new Set(await page.$$eval('[data-screen]', (els) => els.map((e) => e.getAttribute('data-screen'))))].join(',');
      if (ok) await all(page, id, path, sel, async () => { await go2(page, '/feed'); await go2(page, path); });
      else { failed++; missed.push({ id, path, shows }); console.log(`walk-node: NOT-REACHED ${id} path=${path} shows=${shows}`); }
      await go2(page, '/feed'); await page.waitForTimeout(300);
    }
    await phase2(A, page);
  } catch (e) { step('walk-node', false, String(e.message ?? e).split('\n')[0].slice(0, 300)); }
  finally { await browser.close(); }
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  writeReport(`${out}/report-node.json`, records);
  writeFileSync(`${out}/walk-log.txt`, logLines.join('\n') + '\n');
  writeFileSync(`${out}/node-index.html`, `<h1>с узлом: ${shot.length} экранов × ${WIDTHS.length} ширины (настоящий узел, одна зарегистрированная личность)</h1>
${shot.map((r) => `<h2 id="${esc(r.id)}">${esc(r.id)} <small>${esc(r.path)}</small></h2><div class="row">${r.files.map((f) => `<figure><img src="${esc(f)}" loading="lazy"><figcaption>${esc(r.id)} × ${esc(f.replace(/^.*-(\d+)\.png$/, '$1'))}</figcaption></figure>`).join('')}</div>`).join('\n')}
<h2>С узлом не открылись (кадров нет)</h2><ul>${missed.map((m) => `<li><b>${esc(m.id)}</b> ${esc(m.path)}: открыто [data-screen]=${esc(m.shows)}</li>`).join('')}</ul>`);
  if (ONLY.size) {   // the walk came to its end and a named screen has no frames: a wrong id or a screen not reached
    console.log(`walk-node: PARTIAL FAIL never shot: ${[...ONLY].filter((k) => !shot.some((r) => r.id === k)).join(',')}`);
    process.exit(1);
  }
  console.log(`walk-node: screens=${shot.length} png=${shot.reduce((n, r) => n + r.files.length, 0)} missed=${missed.length} failed=${failed}`);
  process.exit(failed ? 1 : 0);
}

// T-082.4 `variants` (`flow compose run -f tests.compose.yml --rm app-walk-lost variants`): before/after of variants 2, 3, 5 on the real node:
// one person registers; on register-3-check (v2), the place step (v5) and the feed (v3) the frame is shot as it is (v<N>-before-<w>.png),
// app/design-audit/variants/v<N>.css is put in by page.addStyleTag, the frame is shot again (v<N>-after-<w>.png), the style is taken out.
// dom-v<N>-<w>.html is the screen's DOM, written for the CSS.
if (process.argv[3] === 'variants') {
  const { readFileSync, writeFileSync } = await import('node:fs');
  const SIZES = [[390, 844], [1440, 900]];
  const ba = async (page, n) => {
    const css = readFileSync(`/src/app/design-audit/variants/v${n}.css`, 'utf8');
    for (const phase of ['before', 'after']) {
      const tag = phase === 'after' ? await page.addStyleTag({ content: css }) : null;
      for (const [w, h] of SIZES) {
        await page.setViewportSize({ width: w, height: h });
        await page.waitForTimeout(1000);
        if (phase === 'before') writeFileSync(`${out}/dom-v${n}-${w}.html`, await page.evaluate(() => document.querySelector('main[data-screen]').outerHTML.replace(/<svg[\s\S]*?<\/svg>/g, '<svg/>')));
        await page.screenshot({ path: `${out}/v${n}-${phase}-${w}.png` });
      }
      if (tag) await tag.evaluate((e) => e.remove());
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForTimeout(400);
    console.log(`walk-variants: v${n} shot before+after at ${SIZES.map((s) => s[0]).join('/')}`);
  };
  try {
    const A = await person('owner', '203.0.113.21');
    const page = A.page;
    await page.click('[data-testid="start"]', { timeout: LONG });
    await page.waitForSelector('[data-screen="register-1"]', { timeout: SHORT });
    await page.fill('[data-testid="name"]', 'Alex'); await page.fill('[data-testid="age"]', '32'); await page.check('[data-testid="consent"]');
    await page.click('[data-testid="next"]'); await page.waitForSelector('[data-screen="register-2"]', { timeout: SHORT });
    await page.fill('[data-testid="pin"]', PIN); await page.waitForSelector('[data-screen="register-2b"]', { timeout: SHORT });
    await page.fill('[data-testid="pin-again"]', PIN); await page.waitForSelector('[data-screen="register-3"]', { timeout: 90000 });
    await page.click('[data-testid="wrote"]'); await page.waitForSelector('[data-screen="register-3-check"]', { timeout: SHORT });
    await page.waitForTimeout(800);
    await ba(page, 2);
    const pair = (await page.locator('[data-testid="paper-groups"]').getAttribute('data-pair')).split(',').map(Number);
    const inputs = page.locator('[data-testid="paper-groups"] input');
    for (const [i, g] of pair.entries()) await inputs.nth(i).fill(CODES.owner.slice((g - 1) * 4, g * 4));
    await page.click('[data-testid="confirm"]');
    let placed = false;
    for (let t = Date.now(); Date.now() - t < LONG;) {
      const at = await page.waitForSelector('[data-screen="intro"], [data-screen="place"], [data-screen="feed"]', { timeout: LONG }).then((n) => n.getAttribute('data-screen')).catch(() => null);
      if (at === 'place' && !placed) { placed = true; await page.waitForTimeout(1000); await ba(page, 5); }
      if (at === 'intro') await page.click('[data-testid="intro-close"], [data-screen="intro"] [data-testid="place-here"]', { timeout: 3000 }).catch(() => null);
      else if (at === 'place') await page.click('[data-testid="place-here"]', { timeout: 3000 }).catch(() => null);
      else break;
      await page.waitForTimeout(100);
    }
    step('place-step-reached', placed, placed ? '' : 'the place step never showed: v5 has no frames');
    await page.waitForSelector('[data-screen="feed"]', { timeout: LONG });
    await page.waitForTimeout(1500);
    await ba(page, 3);
  } catch (e) { step('walk-variants', false, String(e.message ?? e).split('\n')[0].slice(0, 300)); }
  finally { await browser.close(); }
  process.exit(failed ? 1 : 0);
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
