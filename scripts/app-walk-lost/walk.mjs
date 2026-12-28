// Runs INSIDE the app-walk-lost container (scripts/app-walk-lost/run.sh): «Seen him?» (T-045) against a real node.
// Usage: node walk.mjs <out dir>; env PREVIEW_URL, PW_MODULE (path of playwright-core's index.mjs), WALK_BREAK (optional).
// Three browser contexts, three identities registered through the app's own screens:
//   owner     publishes a lost notice (/write/lost), later opens it from the feed and sees the dot of the neighbour's mark
//   neighbour opens the notice, «I saw him here», TAPS the map (a point, no words), sends
//   stranger  opens the same notice: sees that a mark exists, never a point
// Prints `walk-lost: <step> ok|FAIL <why>` per step; PNGs of the three screens go to <out>; rc 1 on any FAIL.
// WALK_BREAK=no-tap: the neighbour does not tap the map; WALK_BREAK=leak-point: the node's answer to the neighbour is given
// a point (page.route). Either way the walk must then FAIL (that is the check of the check).
import { createRequire } from 'node:module';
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
// T-090.1: the requests of each page that are not answered yet (page -> request -> when it was sent): `quiet` waits for them
const inFlight = new WeakMap();
function watchRequests(page) {
  const open = new Map();
  inFlight.set(page, open);
  page.on('request', (r) => { if (!['eventsource', 'websocket', 'media'].includes(r.resourceType())) open.set(r, Date.now()); });
  for (const end of ['requestfinished', 'requestfailed']) page.on(end, (r) => open.delete(r));
}
// T-090.1: an animation with no end (the drift of the ground, 60 s there and back; a shimmer) redraws its page for as long as it is open, in software,
// and a walk has twenty pages open: they took the processor from the pages that were being shot. Each such animation is held 0.45 s after its start,
// where the frame finds it at the same step in every run; what has an end is not touched. Only in the parts of `t082`.
const stopEndless = () => document.addEventListener('animationstart', (e) => setTimeout(() => {
  for (const a of e.target.getAnimations({ subtree: true })) if (a.effect?.getTiming().iterations === Infinity && a.playState === 'running') a.pause();
}, 450), true);
// T-082.7.6: the theme must not depend on the time of day: every context has theme-when:sosed=day before the page loads
// (app/src/brands/sosed/theme.ts WHEN_KEY; default «sun» = day or night by the sun at the person's place).
{
  const realLaunch = chromium.launch.bind(chromium);
  chromium.launch = async (...a) => {
    const b = await realLaunch(...a);
    const realNew = b.newContext.bind(b);
    b.newContext = async (...c) => {
      // T-090.12: `lang=de` of run.sh: every page in that language (app/src/i18n.ts takes it from the browser)
      const ctx = await realNew(...(process.env.WALK_LANG ? [{ ...c[0], locale: process.env.WALK_LANG }] : c));
      await ctx.addInitScript((when) => { try { localStorage.setItem('theme-when:sosed', when); } catch {} }, process.env.WALK_LOOK === 'night' ? 'night' : 'day');   // look=night, T-090.12
      ctx.on('page', watchRequests);
      if (process.env.WALK_PART) await ctx.addInitScript(stopEndless);
      return ctx;
    };
    return b;
  };
}

const PIN = '483915';
const WHO = 'Grey cat Mitsos';
// the paper code is the crypto's first 16-byte random draw (app: registerFull of scripts/design/back-walk.mjs); each person has their own,
// or the three identities would share keys
const CODES = { owner: 'K7QM2XWDPE4R9FTE', neighbour: 'M3PQ8VXD2KT7R5ZB', stranger: 'W9HC4NJ6S1GE0A8Y', guest: 'T5XN8BGY0FV1ZR6K' };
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

// ---- T-090.1: `t082` in parts, side by side ----
// This process, with the argument t082 and no WALK_PART, is the parent: it starts one child (this same file) per part, each with a node, a
// database and a preview of its own (node.sh, run.sh: PREVIEW_URLS), prefixes their lines with the number of the part and joins what they
// shot into one report-node.json, walk-log.txt and node-index.html, as the walk in one piece left them.
//   rest   the screens whose data one person makes alone, or a person with no seat sees. Its people do not meet, so they are walked at the
//          same time in one browser (the lanes A, B, G, C, Cab below), most of them while the crowd is still being filled
//   talks  the screens that need likes, matches and a talk: one chain of the owner and the neighbour. With parts=3 it is cut in two at
//          TALKS_CUT; the second half makes the same people, phrases and talks again and shoots none of it
// A part that shoots nothing named by `t082 <ids>` is not started.
const REST = ['register-3', 'register-3-check', 'reg-intro', 'reg-place',
  'feed', 'me', 'me-lang', 'me-theme', 'me-name', 'me-place', 'me-notifications', 'me-legal', 'inbox', 'likes', 'tables', 'new-table', 'composer', 'composer-lost', 'departure', 'place', 'spot-new',
  'new-table-2', 'new-table-3', 'tables-mine', 'table-creator', 'tables-filled', 'table-guest',
  'spot-new-filled', 'spot-poster', 'spot-owner', 'spot-mine', 'spot-live', 'spot-live-paused', 'spot-pin', 'spot-mine-failed', 'spot-feed-failed', 'spot-live-failed', 'spot-mine-loading', 'spot-feed-loading', 'spot-live-loading', 'spot', 'spot-write', 'spot-write-refused', 'spot-unsent', 'spot-unsent-away',
  'flyer', 'lost-page', 'lost-page-gone', 'lost-page-found', 'lost-page-loading', 'spot-link-loading', 'spot-link', 'spot-gone', 'offer', 'offer-disabled', 'offer-missing',
  'cabinet-venues', 'cabinet-offers', 'cabinet-new-offer', 'cabinet-new-offer-past', 'cabinet-new-offer-far', 'unlock', 'unlock-error',
  'me-age', 'me-filter', 'me-pin', 'me-reissue', 'me-place-qr', 'me-statements', 'me-support', 'me-hidden', 'me-blocked', 'me-reset', 'me-hub-visibility', 'me-hub-security', 'me-move', 'radius', 'appeal', 'update', 'locked', 'telegram-young',
  'departure-code', 'arrival-check', 'departure-check', 'departure-done', 'arrival-approved'];
const CHATS = ['chat-stickers', 'chat-more', 'chat-span', 'chat-safety', 'chat-keys', 'chat-game', 'chat-end-confirm',
  'chat-game-waiting', 'chat-game-offer', 'chat-game-board', 'chat-game-board-b', 'chat-game-over', 'chat-block-confirm'];
const TALKS = ['composer-filled', 'feed-sent', 'my-phrase', 'my-phrase-checking', 'feed-cards', 'feed-card', 'feed-error', 'inbox-error', 'tables-error',
  'feed-liked', 'likes-filled', 'feed-card-matched', 'inbox-match', 'match', 'match-waiting', 'match-they-agreed', 'notif-ask', 'inbox-chats', 'chat', ...CHATS,
  'composer-refused', 'lost-open', 'lost-seen', 'lost-open-mine', 'lost-found', 'me-away', 'away'];
const TALKS_CUT = 'chat-stickers';   // the first screen of the second half
const ORDER = [...REST, ...TALKS];   // the order of the joined report; a screen that is not here is not shot and fails the walk (`all`)
function partsOf(n, ids) {
  const cut = TALKS.indexOf(TALKS_CUT);
  const parts = n >= 3 ? [['rest', REST], ['talks', TALKS.slice(0, cut)], ['talks', TALKS.slice(cut)]] : [['rest', REST], ['talks', TALKS]];
  return parts.map(([chain, own]) => ({ chain, ids: ids.length ? own.filter((id) => ids.includes(id)) : own })).filter((p) => p.ids.length).map((p, i) => ({ n: i + 1, ...p }));
}
const PART = process.env.WALK_PART ? JSON.parse(process.env.WALK_PART) : null;
if (process.argv[3] === 't082' && !PART) {
  const { writeFileSync, readFileSync } = await import('node:fs');
  const { spawn } = await import('node:child_process');
  const { createInterface } = await import('node:readline');
  const ids = (process.argv[4] ?? '').split(',').filter(Boolean);
  const urls = (process.env.PREVIEW_URLS || base).split(',');
  const side = Math.min(Number(process.env.WALK_PARTS || 2), urls.length);
  const parts = partsOf(side, ids);
  const unknown = ids.filter((id) => !ORDER.includes(id));
  const t0 = Date.now();
  // the memory of the run: /proc/meminfo inside the container is the machine's own
  const cpu = () => { try { return Number(/usage_usec (\d+)/.exec(readFileSync('/sys/fs/cgroup/cpu.stat', 'utf8'))[1]) / 1e6; } catch { return 0; } };
  const cpu0 = cpu();
  const mem = { free0: 0, free: Infinity, swap0: 0, swap: 0, load: 0 };
  const look = () => {
    try {
      const kb = (k) => Number(new RegExp(`^${k}:\\s+(\\d+)`, 'm').exec(readFileSync('/proc/meminfo', 'utf8'))[1]) / 1024;
      const free = kb('MemAvailable'), swap = kb('SwapTotal') - kb('SwapFree');
      if (!mem.free0) { mem.free0 = free; mem.swap0 = swap; }
      mem.free = Math.min(mem.free, free); mem.swap = Math.max(mem.swap, swap);
      mem.load = Math.max(mem.load, Number(readFileSync('/proc/loadavg', 'utf8').split(' ')[0]));
    } catch { /* no /proc: the line below says 0 */ }
  };
  look();
  const watch = setInterval(look, 3000);
  const runPart = (p) => new Promise((done) => {
    console.log(`walk-node: part ${p.n} (${p.chain}) ${p.ids.length} screen(s)`);
    const file = `/tmp/walk-part-${p.n}.json`;
    const child = spawn(process.execPath, [process.argv[1], out, 't082'], { stdio: ['ignore', 'pipe', 'inherit'],
      env: { ...process.env, PREVIEW_URL: urls[p.n - 1], WALK_PART: JSON.stringify({ ...p, file, last: p.n === parts.length }) } });
    createInterface({ input: child.stdout }).on('line', (l) => console.log(`[${p.n}] ${l}`));
    child.on('close', (rc, signal) => {
      let left = null;
      try { left = JSON.parse(readFileSync(file, 'utf8')); } catch { /* said below */ }
      const s = Math.round((Date.now() - t0) / 1000);
      console.log(`walk-node: part ${p.n} (${p.chain}) ${rc === 0 && left ? 'ok' : `FAIL rc=${rc ?? signal}${left ? '' : ', it left no report'}`} at ${s} s`);
      done({ ...p, bad: rc !== 0 || !left, shot: [], missed: [], records: [], log: [], failed: 0, ...left });
    });
  });
  const did = [];
  let at = 0;
  await Promise.all(Array.from({ length: Math.min(side, parts.length) }, async () => { while (at < parts.length) did.push(await runPart(parts[at++])); }));
  clearInterval(watch); look();
  did.sort((a, b) => a.n - b.n);
  const place = (id) => ORDER.indexOf(id);
  const shot = did.flatMap((p) => p.shot).sort((a, b) => place(a.id) - place(b.id));
  const records = did.flatMap((p) => p.records).sort((a, b) => place(a.id) - place(b.id) || a.w - b.w);
  const missed = did.flatMap((p) => p.missed);
  let bad = did.reduce((n, p) => n + p.failed, 0);
  // what was to be shot and has no frames: a miss of its own, or the part died or its chain broke before the screen
  const never = [...did.flatMap((p) => p.ids.filter((id) => !shot.some((r) => r.id === id)).map((id) => [id, `part ${p.n} (${p.chain})`])), ...unknown.map((id) => [id, 'no such screen in ORDER of walk.mjs'])];
  for (const [id, why] of never) {
    if (missed.some((m) => m.id === id)) continue;
    missed.push({ id, path: '', shows: `never shot: ${why}` }); bad++;
    console.log(`walk-node: FAIL ${id}: never shot, ${why}`);
  }
  bad = Math.max(bad, did.filter((p) => p.bad).length);
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  writeReport(`${out}/report-node.json`, records);
  writeFileSync(`${out}/walk-log.txt`, did.map((p) => [`---- part ${p.n} (${p.chain})`, ...p.log].join('\n')).join('\n') + '\n');
  writeFileSync(`${out}/node-index.html`, `<h1>с узлом: ${shot.length} экранов × 4 ширины (настоящий узел, одна зарегистрированная личность)</h1>
${shot.map((r) => `<h2 id="${esc(r.id)}">${esc(r.id)} <small>${esc(r.path)}</small></h2><div class="row">${r.files.map((f) => `<figure><img src="${esc(f)}" loading="lazy"><figcaption>${esc(r.id)} × ${esc(f.replace(/^.*-(\d+)\.png$/, '$1'))}</figcaption></figure>`).join('')}</div>`).join('\n')}
<h2>С узлом не открылись (кадров нет)</h2><ul>${missed.map((m) => `<li><b>${esc(m.id)}</b> ${esc(m.path)}: открыто [data-screen]=${esc(m.shows)}</li>`).join('')}</ul>`);
  const mb = (n) => Math.round(n);
  console.log(`walk-node: ${parts.length} part(s), ${Math.min(side, parts.length)} side by side, ${Math.round((Date.now() - t0) / 1000)} s; memory of the machine, MB: free ${mb(mem.free0)} -> least ${mb(mem.free)}, swap used ${mb(mem.swap0)} -> most ${mb(mem.swap)}; most load ${mem.load}; this container took ${((cpu() - cpu0) / ((Date.now() - t0) / 1000)).toFixed(1)} cores`);
  const png = shot.reduce((n, r) => n + r.files.length, 0);
  // T-082.7.8: a walk of named screens is a look at an edit, never the evidence of the whole walk: the last line says PARTIAL, not `screens=`
  if (ids.length && never.length) console.log(`walk-node: PARTIAL FAIL never shot: ${never.map(([id]) => id).join(',')}`);
  console.log(ids.length ? `walk-node: PARTIAL ${ids.join(',')} png=${png} failed=${bad}` : `walk-node: screens=${shot.length} png=${png} missed=${missed.length} failed=${bad}`);
  process.exit(bad ? 1 : 0);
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
async function register(page, code, { cards, name = 'Alex' }) {
  await page.click('[data-testid="start"]', { timeout: LONG });
  await page.waitForSelector('[data-screen="register-1"]', { timeout: SHORT });
  await page.fill('[data-testid="name"]', name); await page.fill('[data-testid="age"]', '32'); await page.check('[data-testid="consent"]');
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
// T-090.1: from here on it is ONE part (PART.ids) of that walk, a child of the parent above.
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
  //   inbox-chats    set after `meet` (phase2): talks made by meet for the owner (fill.mjs meet() return, plan.meet.owner = 5) + the owner's own talk with the neighbour (1)
  //   tables-filled  set before the shot (phase2): tables made by fillCrowd (fill.mjs count.tables, plan.tables = 7) + the owner's «Evening chess» (1)
  //   likes-filled   set before the shot (phase2): the neighbour's like of PHRASE_A (likeIn, 1) + likeCrowd's return (fill.mjs likeCrowd, 8 asked)
  //   feed-cards     NOT derivable: the feed's size depends on what the node shows this viewer (moderation queue, age, place), so the number is the max of what stood
  //                  stable for STABLE_MS (a list only grows while it loads); a later width that differs from the first is a FAIL (see `seen`)
  const want = { chat: 10 };
  let ownerRows;   // T-082.7.6: rows the owner's talk list has right now: n1 after meet, n1+1 once the first TALK line made the talk with the neighbour (settleRows waits for it)
  const STABLE_MS = { 'feed-cards': 4000 };   // an underived count must hold this long; a derived one needs only DEFAULT_STABLE_MS
  const DEFAULT_STABLE_MS = 400;   // the count awaited is known, so standing at it is enough (T-090.1: was 1200)
  const seen = {};   // id -> the count of the first width that stood; every other width must show the same
  const visibleCount = (page, sel) => page.$$eval(sel, (els) => els.filter((e) => e.checkVisibility()).length);
  const settleFilled = async (page, id, w) => {
    let n = -1, sk = 0, last = -2, ready = false, since = Date.now();
    for (const t = Date.now(); Date.now() - t < 40000;) {
      n = await visibleCount(page, FILLED[id]).catch(() => -1);
      sk = await visibleCount(page, '.k-ghost, [data-testid*="skeleton"], [class*="skeleton"]').catch(() => 0);
      // the open talk of the walk is the pane's talk only when it is opened: at a width with the pane the inbox shows the first talk, open ours
      if (id === 'chat' && n < want.chat && Date.now() - t > 900) { await go(page, '/inbox').catch(() => null); await page.waitForTimeout(600); await rowOf(page).click({ timeout: 4000 }).catch(() => null); await page.waitForTimeout(1200); n = await visibleCount(page, FILLED[id]).catch(() => -1); }
      if (n !== last) { last = n; since = Date.now(); }   // the window of stability restarts when the count moves
      ready = sk === 0 && n > 0 && n >= (want[id] ?? 0) && Date.now() - since >= (STABLE_MS[id] ?? DEFAULT_STABLE_MS);
      if (ready) break;
      await page.waitForTimeout(150);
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
      await page.waitForTimeout(100);
    }
    if (id === 'chat') await page.evaluate(() => { for (const l of document.querySelectorAll('[data-testid="lines"]')) l.scrollTop = l.scrollHeight; });
    await page.waitForTimeout(100);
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
  const asleep = new Set();   // T-090.11.1: a page whose lock is the frame itself is not woken
  const awake = async (p) => {
    if (asleep.has(p)) return;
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
    for (; Date.now() - t0 < 40000; await page.waitForTimeout(150)) {
      n = await visibleCount(page, sel).catch(() => -1);
      if (n !== last) { last = n; since = Date.now(); }
      if (n >= need && Date.now() - since >= DEFAULT_STABLE_MS) return;
    }
    failed++;
    missed.push({ id, path: `@${w}`, shows: `talk list partial: ${n} of ${need} rows, waited ${Date.now() - t0} ms` });
    console.log(`walk-node: FAIL ${id}@${w}: talk list has ${n} visible row(s), ${need} awaited, waited ${Date.now() - t0} ms`);
  };
  // the screens this part measures and shoots; the steps they stand on run without frames, and the part stops once each has its frames
  const ONLY = new Set(PART.ids);
  const mine = (...ids) => ids.flat(9).some((id) => ONLY.has(id));
  const born = Date.now();
  const spent = {};   // where the time goes, by the kind of the work, in ms
  const loud = {};    // how many times `quiet` waited to its end, by the last thing that was not quiet
  const timed = async (name, p) => { const at0 = Date.now(); try { return await p; } finally { spent[name] = (spent[name] ?? 0) + Date.now() - at0; } };
  // T-090.1: instead of a fixed pause: the page has nothing left to do. No request younger than 1.5 s is unanswered (an older one is a stream or a held
  // answer), no finite animation runs, and three looks in a row, 100 ms apart, find every box at its place. `ms` is the longest wait: a page with
  // an endless movement of its boxes is taken then, as the fixed pause took it.
  const quiet = (page, ms) => timed('quiet', (async () => {
    let prev = '', same = 0, why = '';
    for (const at0 = Date.now(); Date.now() - at0 < ms; await page.waitForTimeout(100)) {
      const now = await page.evaluate(() => {
        if (document.fonts.status !== 'loaded') return '!fonts';
        if ([...document.images].some((i) => !i.complete && i.loading !== 'lazy')) return '!images';
        if (document.getAnimations().some((a) => a.playState === 'running' && a.effect?.getTiming().iterations !== Infinity)) return '!animation';
        let n = 0, h = 0;
        for (const e of document.body.querySelectorAll('*')) {
          if (e.ownerSVGElement) continue;
          const r = e.getBoundingClientRect();
          n++; h = (h * 31 + Math.round(r.x) * 7 + Math.round(r.y) * 5 + Math.round(r.width) * 3 + Math.round(r.height)) | 0;
        }
        return `${innerWidth} ${n} ${h}`;
      }).catch(() => '');
      const busy = [...(inFlight.get(page)?.values() ?? [])].some((s) => Date.now() - s < 1500);
      same = now && now[0] !== '!' && !busy && now === prev ? same + 1 : 0;
      why = !now ? 'evaluate' : now[0] === '!' ? now.slice(1) : busy ? 'request' : now === prev ? 'late' : 'moving';
      prev = now;
      if (same >= 2) return;
    }
    loud[why] = (loud[why] ?? 0) + 1;
  })());
  // the end of the part: what it shot goes to the parent; a part that ends without this file is a FAIL there
  const finish = () => {
    const s = Object.entries(spent).map(([k, v]) => `${k}=${Math.round(v / 1000)}s`).join(' ');
    console.log(`walk-node: part done, ${shot.length} screen(s) in ${Math.round((Date.now() - born) / 1000)} s; spent, the lanes added up: ${s}; not quiet in time: ${JSON.stringify(loud)}`);
    writeFileSync(PART.file, JSON.stringify({ shot, missed, records, log: logLines, failed }));
    process.exit(failed ? 1 : 0);
  };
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
  // T-090.1: one pixel of it, in jpeg: the frame is drawn all the same, the picture nobody looks at is not coded
  const draw = (page) => page.screenshot({ type: 'jpeg', quality: 1, clip: { x: 0, y: 0, width: 1, height: 1 } }).catch(() => null);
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
    await quiet(page, 1500);
  };
  // `after` (T-082.7.12): a live press on the screen just shot; it runs before the partial walk's exit, and also when `id` is not named
  // T-090.9: the QR code of a frame is read back from its picture and must carry the link it is drawn for; WALK_BREAK=no-qr covers a third of it, the walk must then FAIL
  const QR_OF = { 'spot-poster': ['poster-qr', '/s/'], 'spot-live': ['spot-live-qr', '/s/'], flyer: ['flyer-qr', '/l/'] };
  const readQr = async (page, png, id, w) => {
    const [testid, leads] = QR_OF[id];
    let got = null;
    try {
      const need = createRequire(process.env.PW_MODULE), { PNG } = need('pngjs'), jsqr = need('jsqr');
      const box = await page.locator(`[data-testid="${testid}"]`).first().boundingBox({ timeout: SHORT }), src = PNG.sync.read(png);
      const pad = 8, by = Math.max(1, Math.ceil(600 / box.width)), x0 = Math.round(box.x) - pad, y0 = Math.round(box.y) - pad, side = Math.round(box.width) + 2 * pad, n = side * by;
      const px = new Uint8ClampedArray(n * n * 4).fill(255);
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
        const sx = x0 + Math.floor(x / by), sy = y0 + Math.floor(y / by);
        if (sx < 0 || sy < 0 || sx >= src.width || sy >= src.height || (BREAK === 'no-qr' && y < n / 3)) continue;
        for (let c = 0; c < 3; c++) px[(y * n + x) * 4 + c] = src.data[(sy * src.width + sx) * 4 + c];
      }
      got = (jsqr.default ?? jsqr)(px, n, n)?.data ?? null;
    } catch (e) { got = 'ERROR ' + msg(e); }
    const fine = got !== null && /^https?:/.test(got) && new URL(got).pathname.startsWith(leads);
    if (!fine) failed++;
    console.log(`walk-node: qr ${id}@${w} ${fine ? 'ok ' + new URL(got).origin + leads + '…' : 'FAIL not read from the frame as a link to ' + leads + ': ' + String(got).slice(0, 80)}`);
  };
  const all = async (page, id, path, sel, reopen, after) => {
    if (!ORDER.includes(id)) { failed++; console.log(`walk-node: FAIL ${id}: it is not in ORDER of walk.mjs, no part shoots it`); }
    if (!ONLY.has(id)) { if (after) await after(); return; }
    const files = [];
    for (const [w, h] of WIDTHS) {
      await awake(page);
      await page.setViewportSize({ width: w, height: h });
      await timed('draw', draw(page));
      await quiet(page, 1500);
      const settle = async () => { if (FILLED[id]) await settleFilled(page, id, w); else await settleRows(page, id, w); };
      await timed('lists', settle());
      // two looks: the state can also go while the frame is measured (a code that expires, a sheet that closes)
      for (let look = 0; ; look++) {
      let there = await timed('stands', stands(page, sel, 2000));
      if (!there && look < 2) {
        await timed('reopen', openAgain(page, id, w, sel, reopen));
        there = await timed('stands', stands(page, sel, 12000));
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
      await page.waitForTimeout(50);   // a transition out of :hover has begun; measureScreen waits for its end
      const record = await timed('measure', measureScreen(page, id, w, h)).catch((e) => { console.log(`walk-node: measure FAIL ${id} ${w}: ${e.message}`); return { id, w, h, violations: ['measure-failed'] }; });
      // T-082.7.1: the form column and the brand panel from the DOM (one frame from register-1 to the feed)
      console.log(`walk-node: cols ${id} ${w} ` + JSON.stringify(await page.evaluate(() => {
        const wd = (s) => { const e = document.querySelector(s); return e ? Math.round(e.getBoundingClientRect().width) : null; };
        const back = document.querySelector('[data-testid="register-back"]');
        return { form: wd('.nd-reg-split > .nd-form'), brand: wd('.nd-reg-split > .nd-splash'), backY: back ? Math.round(back.getBoundingClientRect().top + back.getBoundingClientRect().height / 2) : null,
          bg: getComputedStyle(document.querySelector('main.nd-screen')).backgroundImage.slice(0, 40) };
      }).catch(() => null)));
      await settleAnimations(page).catch((e) => { failed++; console.log(`walk-node: FAIL ${id} ${w}: ${e.message}`); });   // T-082.7.5
      await timed('draw', draw(page));
      await settleAnimations(page).catch(() => null);   // a failure to settle was already counted above
      if (!(await onScreen(page, sel))) continue;
      const png = await timed('picture', picture(page));
      if (!png) { console.log(`walk-node: not painted ${id}@${w}: the sheet is in the DOM and not in the picture`); continue; }
      records.push(record);
      writeFileSync(`${out}/node-${id}-${w}.png`, png);
      files.push(`node-${id}-${w}.png`);
      if (QR_OF[id]) await readQr(page, png, id, w);
      if (process.env.WALK_LOOK === 'all' && w === 390) await looks(page, id, w, h);
      break;
      }
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForSelector('[data-testid="chat-pane"]', { state: 'detached', timeout: 5000 }).catch(() => null);   // the app is narrow again
    await quiet(page, 600);
    if (after) await after();   // before the screen counts as shot: the last frame of another lane ends the part
    shot.push({ id, path, files });
    console.log(`walk-node: shot ${id} x${files.length}`);
    if ([...ONLY].every((k) => shot.some((r) => r.id === k))) finish();
  };
  // ---- T-082.1c: the screens that need people, a talk, a table, a spot, a notice (one real node, three registered people) ----
  const msg = (e) => String(e?.message ?? e).split('\n')[0].slice(0, 200);
  const shows = async (page) => [...new Set(await page.$$eval('[data-screen]', (els) => els.map((e) => e.getAttribute('data-screen'))))].join(',');
  // waits for `sel`, shoots the screen at the four widths as node-<id>-*.png; a miss is written to missed (rc 1 at the end)
  // T-090.12, `look=all`: the screen that stands in every stone, day and night, with every accent (app/src/brands/sosed/theme.ts): the contrast
  // of each of the 64, a frame of each stone and of each accent by day. The look is three attributes of <html>, so nothing is loaded again.
  const looks = async (page, id, w, h) => {
    const put = (l) => page.evaluate((v) => Object.assign(document.documentElement.dataset, v), l);
    const bad = [];
    let seen = 0;
    for (const time of ['day', 'night']) for (const theme of ['limestone', 'amber', 'marble', 'chalk']) for (const accent of ['carnelian', 'coral', 'citrine', 'peridot', 'turquoise', 'lapis', 'amethyst', 'tourmaline']) {
      await put({ theme, time, accent });
      let r = await measureScreen(page, id, w, h);
      if (await page.evaluate((v) => Object.keys(v).some((k) => document.documentElement.dataset[k] !== v[k]), { theme, time, accent })) { await put({ theme, time, accent }); r = await measureScreen(page, id, w, h); }   // the app looks at the sun once a minute
      seen++;
      bad.push(...r.violations.filter((v) => v.startsWith('contrast')).map((v) => `${theme} ${time} ${accent}: ${v}`));
      if (accent === 'carnelian' || (theme === 'limestone' && time === 'day')) writeFileSync(`${out}/look-${id}-${time}-${theme}-${accent}.png`, await page.screenshot());
    }
    await put({ theme: 'limestone', time: 'day', accent: 'carnelian' });
    for (const b of bad) console.log(`walk-node: look ${id} ${b.slice(0, 300)}`);
    console.log(`walk-node: looks ${id} ${seen} of 64, contrast under the rule: ${bad.length}`);
  };
  const see = async (page, id, path, sel, settle = 900, reopen, after) => {
    await awake(page);
    let ok = await stands(page, sel, 12000);
    if (!ok && reopen) { await openAgain(page, id, 'first', sel, reopen); ok = await stands(page, sel, 12000); }
    if (ok && !ONLY.has(id)) { if (after) await after(); return true; }   // a step to a screen of this part, not a frame
    await quiet(page, settle + 600);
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
  // a step that may throw: the reason goes to missed for each id it was to shoot. T-090.1: it runs when a screen of `ids` or of `need` (the screens
  // that stand on it) is one of this part; need = true: always, something later is always one of this part
  const attempt = async (ids, body, need = []) => {
    if (need !== true && !mine(ids, need)) return;
    try { await body(); } catch (e) {
      await diag([].concat(ids)[0] ?? 'step');
      for (const id of [].concat(ids)) if (ONLY.has(id) && !shot.some((r) => r.id === id) && !missed.some((m) => m.id === id)) { missed.push({ id, path: '', shows: 'ERROR ' + msg(e) }); failed++; }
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
  // For the look of a full spot GET /spots/<id>/messages is answered with these SAMPLES; the rest of the spot (name, pinned message, numbers)
  // is the node's, and so is the answer to a phrase written there. That a phrase reaches another person is `actions`, act-spot-say.
  const SPOT_SAID = ['Who plays white? The board is up ♟', 'I brought too much cake, help 🍰', 'ვინ მოიტანა ჩაი? მადლობა!', '¿Alguien toca la guitarra? 🎸', 'A spare blanket by the second bench',
    'Looking for a weaker rival: I play fair but lose more often than I would like', 'Qui a une lampe ?', 'The kettle boils in five minutes ☕', 'Παίζει κανείς τάβλι μετά;', 'First time here, where do I sit?',
    'Come sit with us, by the lantern', 'Une revanche demain ?', 'Whose ginger dog is it? He ate a rook 🐕', 'Me quedo hasta las once 🌙', 'Mate in three, want to bet?', 'A grey scarf hangs on the backrest', 'One more game before the rain?', 'Thank you for the evening'];
  const spotSaid = async (p, id, own) => {
    // `*`: whatever spot the page opens (its id is not known before it is made)
    const here = (u, tail) => id === "*" ? new RegExp(`/spots/[0-9a-f-]{36}${tail}$`).test(u.pathname) : u.pathname.endsWith(`/spots/${encodeURIComponent(id)}${tail}`);
    // the count of the spot comes with its phrases: the node holds none of them
    await p.route((u) => here(u, ""), async (r) => { if (r.request().method() !== 'GET') return r.fallback(); const a = await r.fetch(); if (a.status() !== 200) return r.fulfill({ response: a }); return r.fulfill({ response: a, json: { ...await a.json(), phrases: SPOT_SAID.length } }); });
    await p.route((u) => here(u, "/messages"), (r) => r.request().method() !== 'GET' ? r.fallback()
    : r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ id, pinned: null, items: SPOT_SAID.map((text, i) => ({ id: `said-${i}`, text, created_at: Math.floor(Date.now() / 1000) - 60 * i, mine: i === own })) }) }));
  };
  const pinIn = async (p, pin = PIN) => { for (const d of pin) await p.click(`[data-testid="pad-${d}"]`); };
  // a new tab of the person's own browser: the kept identity asks the PIN (no 30 s grace in a new tab)
  const tab = async (who, url, { id, wrong } = {}) => {
    const p = diagPages.tab = await who.ctx.newPage();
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
  // the node's refusals (and every POST of spots and tables) in the log: the reason a step failed
  const seat = (who, p) => {
    diagPages[who] = p;
    p.on('response', async (r) => {
      const u = new URL(r.url());
      if (/\.(js|css|png|svg|woff2?|json|ico)$/.test(u.pathname) || (r.status() < 400 && !(r.request().method() === 'POST' && /^\/(spots|tables)/.test(u.pathname)))) return;
      console.log(`walk-node: http ${who} ${r.request().method()} ${u.pathname} ${r.status()} ${(await r.text().catch(() => '')).slice(0, 160)}`);
    });
  };
  // T-083.2: the crowd first (the order of scripts/flow/crowd.mjs: register, place, phrases, likes, chats, tables with guests)
  const crowd = async (p) => {
    const f = await fillCrowd({ browser, base, plan: p });
    step('fill', f.people >= 10 && f.phrases >= 20 && f.tables >= 4 && f.likes >= 3,
      `people=${f.people} phrases=${f.phrases} tables=${f.tables} likes=${f.likes} chats=${f.chats}`);
    return f;
  };
  // the browsers of the crowd nobody of this part meets any more are closed: a page open for nothing holds the memory of a renderer
  const leave = async (stay = []) => { for (const [i, x] of filled.ps.entries()) if (x && !stay.includes(i)) await x.ctx.close().catch(() => {}); };
  const talks = async () => {
    // the crowd's own chats are seen by none of the frames (the whole crowd stands in the part `rest`); its tables stand in the feed, and the feed
    // stands beside the composer from 1440 on
    const fill = crowd({ ...plan, chats: [] });
    const A = await person('owner', '203.0.113.21'), B = await person('neighbour', '203.0.113.22');
    const page = A.page;
    seat('A', page); seat('B', B.page);
    await Promise.all([register(page, CODES.owner, { cards: false }), register(B.page, CODES.neighbour, { cards: false })]);
    step('register-owner-neighbour', true);
    filled = await fill;
    const meeting = [...plan.meet.owner, ...plan.meet.neighbour];

    // ---- phrases, the feed with phrases, a card ----
    await attempt([], async () => write(B.page, PHRASE_B), true);   // before the owner's: one's own phrase is the newest, the first tile of feed-sent
    await attempt([], async () => write(page, PHRASE_A), true);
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
    }, true);
    // T-083.2b: talks for the two who shoot: people of the crowd like their phrase, they like back, both say «talk», lines both ways
    await attempt([], async () => {
      // side by side: the two meet different people of the crowd
      const [n1, n2] = await Promise.all([meet({ plan, ps: filled.ps, me: page, myText: PHRASE_A, meName: ME, crowd: plan.meet.owner }),
        meet({ plan, ps: filled.ps, me: B.page, myText: PHRASE_B, meName: ME, crowd: plan.meet.neighbour })]);
      step('meet', n1 >= 3 && n2 >= 3, `owner talks=${n1} neighbour talks=${n2}`);
      neighbourMeetTalks = n2;
      want['inbox-chats'] = n1 + 1;   // the owner's inbox: the talks meet made + the talk with the neighbour that TALK starts (T-082.7.6)
      ownerRows = n1;   // the neighbour's talk does not exist yet: it starts with the first TALK line
    }, true);
    // after the talks: at 1440 the list of them stands beside both. The words of the composer are not sent again, the phrase is out already
    await attempt(['composer-filled', 'feed-sent'], async () => {
      const typed = async () => { await go2(page, '/write'); await page.waitForSelector('[data-screen="composer"]', { timeout: SHORT }); await page.fill('[data-testid="text"]', PHRASE_A); };
      if (mine('composer-filled')) { await typed(); await see(page, 'composer-filled', '/write', '[data-testid="send"]:not([disabled])', 500, typed); }
      await go2(page, '/feed');
      await see(page, 'feed-sent', '/feed', '[data-screen="feed"]');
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
    await leave(meeting);
    // errors of the node's lists, as the person sees them
    await attempt('feed-error', () => holdRoute(page, /\/feed(\?.*)?$/, async () => { await go2(page, '/inbox'); await go2(page, '/feed'); await see(page, 'feed-error', '/feed', '[data-testid="error"], [data-nd4-id="feed-error"]'); }, 500));
    await attempt('inbox-error', () => holdRoute(page, /\/inbox(\?.*)?$/, async () => { await go2(page, '/feed'); await go2(page, '/inbox'); await see(page, 'inbox-error', '/inbox', '[data-testid="error"]'); }, 500));
    await attempt('tables-error', () => holdRoute(page, /\/tables(\?.*)?$/, async () => { await go2(page, '/feed'); await go2(page, '/tables'); await see(page, 'tables-error', '/tables', '[data-testid="error"]'); }, 500));
    await go2(page, '/feed');

    // ---- likes, the match, the talk ----
    await attempt(['feed-liked', 'likes-filled'], async () => {
      await likeIn(B.page, PHRASE_A, 'feed-liked');
      if (!mine('likes-filled')) return;
      const nCrowdLiked = await likeCrowd(B.page, plan, 8);   // T-083.2: the neighbour's «likes» list is not one card: phrases of the crowd more (eight fill the tablet, T-090.16)
      // /likes = every phrase the neighbour said «I'm in» to (screens/talks/Likes.tsx:1): PHRASE_A (likeIn) + likeCrowd's + one per meet talk of the neighbour
      // (fill.mjs meet, plan.meet.neighbour = 3)
      want['likes-filled'] = 1 + nCrowdLiked + neighbourMeetTalks;
      await go2(B.page, '/likes');
      await B.page.locator('[data-testid="liked-card"]').first().waitFor({ timeout: LONG }).catch(() => null);
      await see(B.page, 'likes-filled', '/likes', '[data-screen="likes"]');
    }, true);
    await attempt(['feed-card-matched', 'inbox-match', 'match', 'match-waiting'], async () => {
      await likeIn(page, PHRASE_B, 'feed-card-matched');
      await go2(page, '/inbox');
      await matchOf(page).waitFor({ timeout: LONG });
      await see(page, 'inbox-match', '/inbox', '[data-testid="matches"] [data-testid="match"]');
      await matchOf(page).click({ timeout: SHORT });
      await see(page, 'match', '/match', ':is([data-screen="match"], [data-pane="match"])[data-view]');
      await page.click('[data-testid="talk"]', { timeout: SHORT });
      await page.waitForSelector('[data-testid="waiting"]', { timeout: LONG });
      if (mine('match-waiting')) {
        await page.fill('[data-testid="queued-line"]', 'Hi! I am right by the river 🌊');
        await page.click('[data-testid="enqueue"]', { timeout: SHORT });
      }
      await see(page, 'match-waiting', '/match', '[data-testid="waiting"]');
      // the line is for the frame alone: left in the queue (it lives in the memory of the page) it would go out into the talk whose lines the chat frames count
      if (mine('match-waiting')) {
        const dropped = await page.evaluate(() => {
          const el = document.querySelector('[data-testid="waiting"]'), k = el && Object.keys(el).find((x) => x.startsWith('__reactFiber$'));
          for (let f = k && el[k]; f; f = f.return) { const q = f.memoizedProps; if (q?.keys?.dropQueued && q.row) { q.keys.dropQueued(q.row.id); return q.keys.queued(q.row.id).length === 0; } }
          return false;
        });
        if (!dropped) throw new Error('the queued line of match-waiting is still in the queue');
      }
    }, true);
    await attempt(['match-they-agreed'], async () => {
      await go2(B.page, '/inbox');
      await matchOf(B.page).waitFor({ timeout: LONG });
      await matchOf(B.page).click({ timeout: SHORT });
      await see(B.page, 'match-they-agreed', '/match', ':is([data-screen="match"], [data-pane="match"])[data-view]');
      // T-090.11.1: the first agreed talk asks about reminders where the browser has not been asked yet (a headless one says «denied»)
      const ask = mine('notif-ask');
      if (ask) await B.page.evaluate(() => { Object.defineProperty(Notification, 'permission', { get: () => 'default', configurable: true }); localStorage.removeItem('sosed.notif.asked'); });
      await B.page.click('[data-testid="talk"]', { timeout: SHORT });
      if (ask) {
        await see(B.page, 'notif-ask', '/match', '[data-screen="notif-ask"]');
        await B.page.click('[data-testid="notif-not-now"]', { timeout: SHORT });
        step('notif-not-now', await B.page.waitForSelector('[data-screen="notif-ask"]', { state: 'detached', timeout: 5000 }).then(() => true, () => false), '«Not now» closes the sheet');
      }
      await rowOf(B.page).waitFor({ timeout: LONG });
    }, true);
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
    }, true);
    if (chatOk && mine(CHATS)) {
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
      await attempt('chat-span', async () => { await menu(); await page.click('[data-testid="span"]', { timeout: SHORT }); await see(page, 'chat-span', '/chat', '[data-testid="chat-actions"][data-step="span"] [data-testid="chat-menu"]', 900, inMenu('span')); await page.click('[data-testid="span-1h"], [data-testid^="span-"]', { timeout: 3000 }).catch(() => null); }, CHATS.slice(CHATS.indexOf('chat-span')));   // the frames after it show the talk as it leaves it
      await attempt('chat-safety', async () => { await menu(); await page.click('[data-testid="show-safety"]', { timeout: SHORT }); await see(page, 'chat-safety', '/chat', '[data-screen="chat-safety"]', 900, inMenu('show-safety')); await page.click('[data-testid="safety-back"]', { timeout: 3000 }).catch(() => null); });
      await attempt('chat-keys', async () => { await menu(); await page.click('[data-testid="rekey-ask"]', { timeout: SHORT }); await see(page, 'chat-keys', '/chat', '[data-testid="rekey-waiting"]', 900, () => talkAgain(page)); }, CHATS.slice(CHATS.indexOf('chat-keys')));   // the frames after it show the talk as it leaves it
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

    // ---- the notice, as the neighbour and its owner see it (the flyer and the pages behind its code are shot by the part `rest`) ----
    await attempt(['lost-open', 'lost-seen'], async () => {
      await go2(page, '/write/lost'); await page.waitForSelector('[data-screen="composer"][data-state="lost"]', { timeout: SHORT });
      await page.fill('[data-testid="lost-who"]', WHO); await page.fill('[data-testid="lost-signs"]', 'Shy, white paw'); await page.fill('[data-testid="lost-seen"]', 'Molos, near the kiosk');
      await page.click('[data-testid="send"]', { timeout: SHORT });
      await see(page, 'flyer', '/flyer', '[data-screen="lost-print"]');
      await go2(B.page, '/feed'); await openNotice(B.page);
      // T-090.8: real marks first (a tap on the map, words, a time), so 66, 67 and the author's map are shot with what they are for
      const n = B.page, MARKS = [[0.42, 0.4, 'by the fountain', 'when-1h'], [0.6, 0.62, 'the yard behind the pharmacy', 'when-earlier'], [0.5, 0.5, 'under the blue car', 'when-15m']];
      for (const [i, [x, y, where, when]] of MARKS.entries()) {
        await n.click('[data-testid="lost-seen-here"]', { timeout: SHORT });
        const map = n.locator('[data-screen="lost-seen"] [data-testid="seen-map"]'); await map.waitFor({ timeout: SHORT });
        const box = await map.boundingBox();
        await map.click({ position: { x: box.width * x, y: box.height * y }, timeout: SHORT });
        await n.locator('[data-testid="seen-pin"]').waitFor({ state: 'attached', timeout: SHORT });
        await n.click(`[data-testid="${when}"]`, { timeout: SHORT });
        if (i === MARKS.length - 1) await see(n, 'lost-seen', '/feed', '[data-screen="lost-seen"]');
        await n.fill('[data-testid="seen-where"]', where);
        await n.click('[data-screen="lost-seen"] [data-testid="send"]', { timeout: SHORT });
        await n.locator('[data-screen="lost"] [data-testid="lost-mark"]').nth(i).waitFor({ timeout: LONG });
      }
      await see(n, 'lost-open', '/feed', '[data-screen="lost"][data-state="open"]');
      await go2(n, '/feed');
    }, ['lost-open-mine', 'lost-found', 'me-away', 'away']);
    await attempt(['lost-open-mine', 'lost-found'], async () => {
      await go2(page, '/feed'); await openNotice(page);
      await page.locator('[data-testid="seen-dots-map"] [data-testid="seen-dot"]').nth(2).waitFor({ state: 'attached', timeout: LONG });
      await see(page, 'lost-open-mine', '/feed', '[data-screen="lost"][data-state="mine"]');
      await page.click('[data-testid="lost-menu"]', { timeout: SHORT }); await page.waitForTimeout(300); await page.click('[data-testid="lost-menu"]', { timeout: SHORT });
      await see(page, 'lost-found', '/feed', '[data-screen="lost-found"]');
    });
    await attempt(['me-away', 'away'], async () => {
      await go2(page, '/me/away'); await page.waitForSelector('[data-testid="away-go"]', { timeout: SHORT });
      await see(page, 'me-away', '/me/away', '[data-testid="away-go"]');
      // the 5-minute lock can fall in the pause (the frames of 13 pages without a tap): a second look, the PIN pad is entered by go2
      await go2(page, '/me/away'); await page.waitForTimeout(800); await go2(page, '/me/away'); await page.waitForTimeout(500);
      await page.click('[data-testid="away-hour"]', { timeout: SHORT }); await page.click('[data-testid="away-go"]', { timeout: SHORT });
      await see(page, 'away', '/away', '[data-screen="away"]');
    });
  };
  // ---- the part `rest` ----
  // a thing one lane makes and another waits for; it opens with null when the lane that makes it is over without it
  const gate = () => { let open; const come = new Promise((r) => { open = r; }); return { come, open: (v = null) => open(v) }; };
  const got = async (g, what) => { const v = await g.come; if (v === null) throw new Error(`${what} did not come to be`); return v; };
  const lane = async (name, ids, gates, body) => {
    try { if (mine(ids)) await body(); }
    catch (e) { await diag(name); step(`walk-node lane ${name}`, false, msg(e)); }
    finally { for (const g of gates) g.open(); }
  };
  const person1 = async (who, address, name) => { const p = await person(who, address); seat(name, p.page); return p; };
  const enter = async (who, address, name) => { const p = await person1(who, address, name); await register(p.page, CODES[who], { cards: false }); step(`register-${who}`, true); return p; };
  // each screen by its path: [id, path, data-screen when it is not the id]
  const byPath = async (page, list) => {
    for (const [id, path, scr, press] of list) {   // `press`: a testid pressed on the screen before the frame
      if (!mine(id)) continue;
      const come = async () => { await go2(page, path); if (press) await page.locator(`[data-testid="${press}"]`).first().click({ timeout: SHORT }); };
      await come();
      const want = scr ?? id;
      const sel = `[data-screen="${want}"], [data-screen^="${want}-"]`;
      const ok = await stands(page, sel, 9000);
      await quiet(page, 1500);
      const shows = [...new Set(await page.$$eval('[data-screen]', (els) => els.map((e) => e.getAttribute('data-screen'))))].join(',');
      if (ok) await all(page, id, path, sel, async () => { await go2(page, '/feed'); await come(); });
      else { failed++; missed.push({ id, path, shows }); console.log(`walk-node: NOT-REACHED ${id} path=${path} shows=${shows}`); }
      await go2(page, '/feed');
    }
  };
  const rest = async () => {
    const TABLES = ['new-table-2', 'new-table-3', 'tables-mine', 'table-creator'], GUEST = ['tables-filled', 'table-guest'];
    const SPOT_IN = ['spot', 'spot-write', 'spot-write-refused', 'spot-unsent', 'spot-unsent-away'];   // the spot of B as its guest sees it
    const SPOTS = ['spot-new-filled', 'spot-poster', 'spot-owner', 'spot-mine', 'spot-live', 'spot-live-paused', 'spot-pin',
      'spot-mine-failed', 'spot-feed-failed', 'spot-live-failed', 'spot-mine-loading', 'spot-feed-loading', 'spot-live-loading'];
    const NOTICE = ['lost-page', 'lost-page-found', 'lost-page-loading'], SPOT_LINKS = ['spot-link-loading', 'spot-link'];
    const tableUp = gate(), spotUp = gate(), noticeUp = gate(), noticeShot = gate(), noticeFound = gate();
    // the screens that show people, phrases or tables of the crowd (the composer has the feed beside it from 1440 on); the others are shot while it is
    // being filled. A new screen that shows them goes after `await full` and into this list, else its frame has as much of the crowd as came by then
    const full = mine('feed', 'tables', 'new-table', 'composer', 'composer-lost', TABLES, GUEST) ? crowd(plan) : null;
    full?.then((f) => { filled = f; }, () => {});   // a failure is thrown to the lanes that wait for it
    let watching = 2;   // the lanes that look at the crowd's tables: after the last one its browsers are closed
    const seenAll = async () => { if (--watching === 0 && filled) await leave(); };
    await Promise.all([
      // A, the owner: the registration, the first look at the pages, a table, a notice
      lane('A', ['register-3', 'register-3-check', 'reg-intro', 'reg-place', 'me', 'inbox', 'likes', 'new-table', 'composer', 'composer-lost', 'departure', 'place', 'spot-new', 'feed', 'tables', TABLES, GUEST, 'flyer', NOTICE],
        [tableUp, noticeUp, noticeFound], async () => {
        const A = await person1('owner', '203.0.113.21', 'A');
        const page = A.page;
        await page.click('[data-testid="start"]', { timeout: LONG });
        await page.waitForSelector('[data-screen="register-1"]', { timeout: SHORT });
        await page.fill('[data-testid="name"]', 'Alex'); await page.fill('[data-testid="age"]', '32'); await page.check('[data-testid="consent"]');
        await page.click('[data-testid="next"]'); await page.waitForSelector('[data-screen="register-2"]', { timeout: SHORT });
        await page.fill('[data-testid="pin"]', PIN); await page.waitForSelector('[data-screen="register-2b"]', { timeout: SHORT });
        await page.fill('[data-testid="pin-again"]', PIN); await page.waitForSelector('[data-screen="register-3"]', { timeout: 90000 });
        step('register-to-05', true);
        await quiet(page, 1500);
        await all(page, 'register-3', '/register', '[data-screen="register-3"]');
        await page.click('[data-testid="wrote"]'); await page.waitForSelector('[data-screen="register-3-check"]', { timeout: SHORT });
        await quiet(page, 1500);
        await all(page, 'register-3-check', '/register', '[data-screen="register-3-check"]');
        const pair = (await page.locator('[data-testid="paper-groups"]').getAttribute('data-pair')).split(',').map(Number);
        const inputs = page.locator('[data-testid="paper-groups"] input');
        for (const [i, g] of pair.entries()) await inputs.nth(i).fill(CODES.owner.slice((g - 1) * 4, g * 4));
        await page.click('[data-testid="confirm"]');
        const shotIn = new Set();
        for (let t = Date.now(); Date.now() - t < LONG;) {
          const at = await page.waitForSelector('[data-screen="intro"], [data-screen="place"], [data-screen="feed"]', { timeout: LONG }).then((n) => n.getAttribute('data-screen')).catch(() => null);
          // the place is the fifth step of the intro, where «Skip» leads too
          const step = at === 'intro' && await page.locator('[data-testid="intro-place"]').count() ? 'place' : at;
          if ((step === 'intro' || step === 'place') && !shotIn.has(step)) { shotIn.add(step); await quiet(page, 1500); await all(page, 'reg-' + step, '(after registration)', step === 'place' ? '[data-testid="intro-place"], [data-screen="place"]' : '[data-testid="intro-step"]'); t = Date.now(); }
          if (at === 'intro') await page.click('[data-testid="intro-close"], [data-screen="intro"] [data-testid="place-here"]', { timeout: 3000 }).catch(() => null);
          else if (at === 'place') await page.click('[data-testid="place-here"]', { timeout: 3000 }).catch(() => null);
          else break;
          await page.waitForTimeout(100);
        }
        await page.waitForSelector('[data-screen="feed"]', { timeout: LONG });
        step('register-to-feed', true);
        await byPath(page, [['me', '/me'], ['inbox', '/inbox'], ['likes', '/likes'],
          ['departure', '/move', 'departure'], ['place', '/place', 'place', 'place-recent'], ['spot-new', '/spots/new']]);
        await full;
        await go2(page, '/inbox');   // the feed is read when its screen comes in: the one that stands is of a half-filled node
        // «Show more» stands when the node has a second page (relay/node/src/routes/feed.ts PAGE_SIZE); the crowd fills less than one, so the walk says there is one
        const paged = async (r) => { if (r.request().method() !== 'GET' || (r.request().headers().accept ?? '').includes('text/html')) return r.fallback(); const a = await r.fetch(); return a.status() === 200 ? r.fulfill({ response: a, json: { ...await a.json(), next: 'more' } }) : r.fulfill({ response: a }); };
        await page.route(/\/feed(\?.*)?$/, paged);
        try { await byPath(page, [['feed', '/feed']]); } finally { await page.unroute(/\/feed(\?.*)?$/, paged).catch(() => {}); }
        await byPath(page, [['tables', '/tables'], ['new-table', '/tables/new'], ['composer', '/write'], ['composer-lost', '/write/lost', 'composer']]);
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
        }, GUEST);
        tableUp.open(tableId);
        await seenAll();
        await attempt('flyer', async () => {
          await go2(page, '/write/lost'); await page.waitForSelector('[data-screen="composer"][data-state="lost"]', { timeout: SHORT });
          await page.fill('[data-testid="lost-who"]', WHO); await page.fill('[data-testid="lost-signs"]', 'Shy, white paw'); await page.fill('[data-testid="lost-seen"]', 'Molos, near the kiosk');
          await page.click('[data-testid="send"]', { timeout: SHORT });
          await see(page, 'flyer', '/flyer', '[data-screen="lost-print"]');
          await go2(page, '/feed');
          await page.waitForSelector('[data-screen="feed"]', { timeout: SHORT });
          noticeUp.open(await noticeCard(page).getAttribute('data-id', { timeout: LONG }));
        }, NOTICE);
        noticeUp.open();
        await noticeShot.come;
        await attempt([], async () => {
          await go2(page, '/feed'); await openNotice(page);
          await page.click('[data-testid="lost-menu"]', { timeout: SHORT }); await page.waitForTimeout(300); await page.click('[data-testid="lost-menu"]', { timeout: SHORT });
          if (!(await stands(page, '[data-screen="lost-found"]', 12000))) throw new Error('the notice was not closed as found');
          noticeFound.open(true);
        }, ['lost-page-found', 'lost-page-loading']);
      }),
      // B: the pages of «me» that are one list or form each, and the spot of the organiser
      lane('B', ['me-lang', 'me-theme', 'me-name', 'me-place', 'me-notifications', 'me-legal', SPOTS, SPOT_LINKS, SPOT_IN], [spotUp], async () => {
        const A = await enter('neighbour', '203.0.113.22', 'B'), page = A.page;
        // T-090.10: what the section got anew is pressed, not only shot: a language found by its name, and the way from the place to a new spot; before the frames, the part stops after them
        await attempt(['me-lang', 'me-place'], async () => {
          const rows = page.locator('[data-testid="lang-list"] [data-testid^="lang-"]');
          await go2(page, '/me/lang'); await page.click('[data-testid="lang-find"]', { timeout: SHORT });
          const every = await rows.count();
          await page.fill('[data-testid="lang-search"]', { en: 'greek', de: 'griech', ka: 'ბერძნ' }[process.env.WALK_LANG || 'en'] ?? 'ελλην'); await page.waitForTimeout(300);
          const greek = await rows.evaluateAll((l) => l.map((e) => e.dataset.testid).join());
          await page.fill('[data-testid="lang-search"]', 'zzz');
          const none = await stands(page, '[data-testid="lang-none"]', 3000);
          await page.click('[data-testid="lang-find"]'); await page.waitForTimeout(300);
          step('lang-search', every === 17 && greek === 'lang-el' && none && await rows.count() === 17, `all=${every} greek=${greek} none=${none}`);
          await go2(page, '/me/place'); await page.click('[data-testid="place-spot-new"]', { timeout: SHORT });
          step('place-to-spot', await stands(page, '[data-screen="spot-new"]', 8000));
          await go2(page, '/feed');
        });
        await byPath(page, [['me-lang', '/me/lang', 'lang'], ['me-theme', '/me/theme', 'theme'], ['me-name', '/me/name', 'edit-name'],
          ['me-place', '/me/place', 'place'], ['me-notifications', '/me/notifications', 'notifications'], ['me-legal', '/me/legal', 'legal']]);
        let spotId = null, spotCode = null;
        await attempt(['spot-poster', 'spot-new-filled'], async () => {
          await go2(page, '/spots/new'); await page.waitForSelector('[data-screen="spot-new"]', { timeout: SHORT });
          await page.fill('[data-testid="spot-name"]', 'Riverside bench');
          // the choice of the sheet for the frame; the spot itself is made with a live code, the door's screens need it
          await page.click('[data-testid="spot-kind-paper"]', { timeout: SHORT }); await page.click('[data-testid="spot-hours-h6"]', { timeout: SHORT });
          await see(page, 'spot-new-filled', '/spots/new', '[data-screen="spot-new"]');
          await page.click('[data-testid="spot-kind-live"]', { timeout: SHORT });
          await spotSaid(page, '*', 0);
          await page.click('[data-testid="spot-make"]', { timeout: SHORT });
          await see(page, 'spot-poster', '/spots/poster', '[data-screen="spot-poster"]');
          spotCode = await page.evaluate(() => history.state?.code ?? null);
          if (!spotCode) throw new Error('no paper code in the poster entry');
        }, [SPOTS, SPOT_LINKS, SPOT_IN]);
        await attempt(['spot-owner', 'spot-mine', 'spot-live', 'spot-live-paused', 'spot-pin'], async () => {
          const p = await tab(A, '/join#c=' + encodeURIComponent(spotCode));
          await p.waitForSelector('[data-screen="spot-feed"]', { timeout: LONG });
          spotId = decodeURIComponent(new URL(p.url()).pathname.split('/').pop());
          await spotSaid(p, spotId, 0);
          // the organiser pins the message on their own screen, the node keeps it: the frames below show it
          await go2(p, '/spots/pin/' + spotId); await p.waitForSelector('[data-screen="spot-pin"]', { timeout: LONG });
          await p.fill('[data-testid="spot-pin-head"]', 'Chess and tea till dark. Bring a blanket');
          for (const [i, [chip, words]] of [[0, 'games at 7 and 9 pm'], [2, 'after ten we speak softly'], [3, 'the steps by the Dry Bridge']].entries()) {
            await p.locator('[data-testid="spot-pin-chip"]').nth(chip).click({ timeout: SHORT });
            const row = p.locator('[data-testid="spot-pin-row"]').nth(i); await row.fill((await row.inputValue()) + words);
          }
          const kept = p.waitForResponse((r) => r.request().method() === 'PATCH' && new URL(r.url()).pathname.endsWith('/pinned'), { timeout: LONG });
          kept.catch(() => {});
          await p.click('[data-testid="spot-pin-save"]', { timeout: SHORT });
          if ((await kept).status() !== 200) throw new Error(`the pinned message was refused: ${(await kept).status()}`);
          await go2(p, '/feed'); await go2(p, '/spot/' + spotId);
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
            if (!mine('spot-mine-' + kind, 'spot-feed-' + kind, 'spot-live-' + kind)) continue;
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
        }, [SPOTS, SPOT_IN]);
        spotUp.open(spotCode ? { id: spotId, code: spotCode } : null);
      }),
      // G, a guest: the rest of «me», the spot of B, the lock, the table of the owner, and the move last (it ends the person's seat)
      lane('G', ['unlock', 'unlock-error', GUEST, SPOT_IN, 'me-age', 'me-filter', 'me-pin', 'me-reissue', 'me-place-qr', 'me-statements', 'me-support', 'me-hidden', 'me-blocked', 'me-reset', 'me-hub-visibility', 'me-hub-security', 'me-move', 'radius', 'appeal', 'update', 'locked', 'telegram-young',
        'departure-code', 'arrival-check', 'departure-check', 'departure-done', 'arrival-approved'], [], async () => {
        const B = await enter('guest', '203.0.113.26', 'G'), page = B.page;
        // ---- Me's other pages, then the away screen last (it hides the person) ----
        const SUBS = [['me-age', 'age'], ['me-filter', 'filter'], ['me-pin', 'pin'], ['me-reissue', 'reissue'], ['me-place-qr', 'place-qr'], ['me-statements', 'statements'], ['me-support', 'support'], ['me-hidden', 'hidden'],
          ['me-blocked', 'blocked'], ['me-reset', 'reset'], ['me-hub-visibility', 'hub-visibility'], ['me-hub-security', 'hub-security'], ['me-move', 'move']];
        // T-090.10: a guest an hour old has hidden nobody and has no letters, so these lists are shot with SAMPLES in the node's own shapes
        // (depth/core/client.ts hidden, blocks, statements; support.ts SupportRequest), as the spot's phrases above; the empty ones are in t090/me/1
        const day = (n) => Math.floor(Date.now() / 1000) - 86400 * n;
        const SAMPLES = {
          '/hidden': ['Selling three chairs, pick up 🪑', '¿Quién se apunta a correr a las seis de la mañana?', 'Drums, yard, midnight 🥁', 'ვინმეს უნდა კარტის თამაში?', 'Anyone up for a very long walk?', 'Ищу компанию на рыбалку, выезд в четыре 🎣',
            'On parle politique au café ?', 'Кто снова поёт под окном?', 'Ποιος έχει τρυπάνι; 🔧', 'Trading jam for silence', 'Karaoke tonight, no talent needed 🎤', 'Who lost an umbrella by the metro?'].map((text, i) => ({ id: `h${i}`, kind: 'phrase', text })),
          '/blocks': [6, 14, 23, 39, 78].map((n, i) => ({ id: `b${i}`, since: day(n) })),
          '/statements': { items: [{ id: '00000000-0000-4000-8000-00000000000a', restriction: 'hidden', facts: 'A phrase was hidden from the feed after complaints', ground_kind: 'contractual', ground_text: 'Community guidelines: an advert instead of a phrase', automated_used: false, created_at: day(5) }] },
          '/support': [{ public_no: 'S-2', created_at: day(5), body: 'It was no advert: I asked the neighbours to a free chess evening in the yard.', answer: null, answered_at: null, answer_seen: false, statement: '00000000-0000-4000-8000-00000000000a' },
            { public_no: 'S-1', created_at: day(12), body: 'After the move to a new phone I do not see the old messages. Will they come back?', answer: 'No: the history of messages does not move. The talks and the safety codes came along with you.', answered_at: day(11), answer_seen: false, statement: null }],
        };
        const sampled = (u) => Object.keys(SAMPLES).find((k) => u.pathname.endsWith(k) && !u.pathname.startsWith('/me/'));
        await page.route((u) => !!sampled(u), (r) => r.request().method() !== 'GET' ? r.fallback() : r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(SAMPLES[sampled(new URL(r.request().url()))]) }));
        for (const [id, sub] of SUBS) await attempt(id, async () => { await go2(page, '/me/' + sub); const fill = async () => { if (sub === 'reissue') await page.fill('[data-testid="reissue-current"]', 'K7RM4HXDP92TWB6E'); }; await fill();
          await see(page, id, '/me/' + sub, '[data-screen]:not([data-screen="me"]):not([data-screen="feed"])', 900, async () => { await go2(page, '/me/' + sub); await fill(); }); await go2(page, '/feed'); });
        await attempt(SPOT_IN, async () => {
          const { id: spotId, code: spotCode } = await got(spotUp, 'the spot');
          const p = await tab(B, '/join#c=' + encodeURIComponent(spotCode));
          await p.waitForSelector('[data-screen="spot-feed"]', { timeout: LONG });
          await spotSaid(p, spotId, 1);
          await go2(p, '/feed'); await go2(p, '/spot/' + spotId);
          await see(p, 'spot', '/spot/' + spotId, '[data-screen="spot-feed"][data-state="ready"]');
          // T-094: the sheet of a phrase into the spot, then the node's own refusal of a link and a phone; the frames of a reload open it anew
          if (mine('spot-write', 'spot-write-refused', 'spot-unsent', 'spot-unsent-away')) {
            const typed = async (text) => { await go2(p, '/feed'); await go2(p, '/spot/' + spotId); await p.click('[data-testid="spot-write"]', { timeout: LONG }); await p.fill('[data-testid="spot-text"]', text); };
            const said = () => typed('Is there a free place by the lantern?');
            await said();
            await see(p, 'spot-write', '/spot/' + spotId, '[data-testid="spot-write-sheet"]', 900, said);
            const refused = async () => { await typed('Write me on https://spam.example or call +995 555 12 34 56'); await p.click('[data-testid="spot-send"]', { timeout: SHORT }); await p.waitForSelector('[data-testid="spot-refused"]', { timeout: LONG }); };
            await refused();
            await see(p, 'spot-write-refused', '/spot/' + spotId, '[data-testid="spot-write-sheet"] [data-testid="spot-refused"]', 900, refused);
            // T-095: the same refusal with the sheet closed: the reason stands over «write»
            const shut = async () => { await refused(); await p.click('[data-testid="sheet-close"]', { timeout: SHORT }); await p.waitForSelector('[data-testid="spot-unsent"]', { timeout: SHORT }); };
            await p.click('[data-testid="sheet-close"]', { timeout: SHORT });
            await see(p, 'spot-unsent', '/spot/' + spotId, '[data-screen="spot-feed"] [data-testid="spot-unsent"]', 900, shut);
            // T-095.4: refused with the person already in the feed (node.sh: the moderator is slow, then down)
            const away = async () => { await typed('Anyone here? judge-slow judge-down'); await p.click('[data-testid="spot-send"]', { timeout: SHORT }); await p.click('[data-testid="sheet-close"]', { timeout: SHORT });
              await p.click('[data-testid="spot-feed-back"]', { timeout: SHORT }); await p.waitForSelector('[data-testid="spot-unsent-away"]', { timeout: LONG }); };
            await away();
            await see(p, 'spot-unsent-away', '/feed', '[data-testid="spot-unsent-away"]', 900, away);
          }
          await p.close();
        });
        // ---- the gate of a person who keeps an identity: the PIN, a wrong PIN ----
        await attempt(['unlock', 'unlock-error'], async () => { const p = await tab(B, '/feed', { id: 'unlock', wrong: 'unlock-error' }); await p.close(); });
        // the feed's radius: the sheet; a pick closes it, the feed says the new circle and the sheet has it pressed
        await attempt('radius', async () => {
          const open = async () => { await go2(page, '/feed'); await page.click('[data-testid="radius-open"]', { timeout: SHORT }); };
          await open();   // the presses go before the frame: a part ends with its last frame
          await page.click('[data-testid="radius-3000"]', { timeout: SHORT });
          const shut = await page.waitForSelector('[data-testid="radius-sheet"]', { state: 'detached', timeout: 5000 }).then(() => true, () => false);
          const says = (await page.locator('[data-testid="radius-open"]').innerText()).replace(/\s+/g, ' ');
          await page.click('[data-testid="radius-open"]', { timeout: SHORT });
          const on = await stands(page, '[data-testid="radius-3000"][aria-pressed="true"]', 5000);
          await page.click('[data-testid="radius-1000"]', { timeout: SHORT });
          step('radius-pick', shut && /\b3\b/.test(says) && on, `shut=${shut} says=${says} pressed=${on}`);
          await open(); await see(page, 'radius', '/feed', '[data-testid="radius-sheet"]', 900, open);
          await page.click('[data-testid="radius-done"]', { timeout: SHORT });   // an open sheet would lie over the next screens of the lane
        });
        // T-090.11.1: four screens no route opens. The appeal: from the sampled restriction, «You can appeal»
        await attempt('appeal', async () => {
          const open = async () => { await go2(page, '/me/statements'); await page.click('[data-testid="statements-next"]', { timeout: SHORT }); };
          await open(); await see(page, 'appeal', '/me/statements', '[data-screen="appeal"]', 900, open); await go2(page, '/feed');
        });
        // a newer build on the server
        await attempt('update', async () => {
          const newer = (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"version":"999.0.0"}' });
          const p = await tab(B, '/feed'); await p.waitForSelector('[data-screen="feed"]', { timeout: LONG });
          await p.route('**/version.json', newer); await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));   // the page asks again when it comes back into view
          await see(p, 'update', '/feed', '[data-screen="update"]');
          await p.click('[data-testid="update-later"]', { timeout: SHORT }); await p.waitForTimeout(400);
          step('update-later', !(await p.locator('[data-screen="update"]').count()) && await stands(p, '[data-screen="feed"]', 5000), '«Later» closes the notice, the feed is under it');
          await p.close();
        });
        // the lock after five idle minutes, its wait cut to 12 s (the page's clock itself is not moved: the node would refuse the signed calls); then a wrong PIN shakes and says so, the right one opens
        await attempt('locked', async () => {
          const p = diagPages.tab = await B.ctx.newPage(); await p.addInitScript(() => { const real = window.setTimeout; window.setTimeout = (f, ms, ...a) => real(f, ms === 300000 ? 12000 : ms, ...a); }); await p.goto(base + '/feed', { waitUntil: 'load' });
          await p.waitForSelector('[data-screen="unlock"]', { timeout: LONG }); await pinIn(p); await p.waitForSelector('[data-screen="feed"]', { timeout: LONG });
          asleep.add(p); await p.waitForSelector('[data-screen="locked"]', { timeout: LONG });
          await see(p, 'locked', '/feed', '[data-screen="locked"]');
          await pinIn(p, '111111');
          const shook = await stands(p, '[data-screen="locked"] .rw-pin[data-bad]', 5000), said = await stands(p, '[data-screen="locked"] [data-testid="error"]', 5000);
          await p.waitForTimeout(1800); await pinIn(p);
          const opened = await p.waitForSelector('[data-screen="locked"]', { state: 'detached', timeout: LONG }).then(() => true, () => false);
          step('locked-pin', shook && said && opened, `shook=${shook} said=${said} opened=${opened}`);
          await p.close();
        });
        // a person of 15 inside Telegram
        await attempt('telegram-young', async () => {
          const p = diagPages.tab = await B.ctx.newPage();
          await p.addInitScript(() => { window.Telegram = { WebApp: new Proxy({ initData: 'x', platform: 'ios', version: '8.0', themeParams: {}, BackButton: { show() {}, hide() {}, onClick() {} } }, { get: (o, k) => k in o ? o[k] : () => undefined }) }; });
          await p.route(/\/(profile|me)(\?|$)/, async (r) => { if (!['fetch', 'xhr'].includes(r.request().resourceType())) return r.fallback(); const a = await r.fetch(); await r.fulfill({ response: a, json: { ...await a.json().catch(() => ({})), age: 15 } }); });
          await p.goto(base + '/feed', { waitUntil: 'load' });
          await p.waitForSelector('[data-screen="unlock"]', { timeout: LONG }); await pinIn(p);
          await see(p, 'telegram-young', '/feed', '[data-screen="telegram-young"]'); await p.close();
        });

        await attempt(['tables-filled', 'table-guest'], async () => {
          const tableId = await got(tableUp, 'the table of the owner');
          await full;
          want['tables-filled'] = filled.tables + 1;   // the tables fillCrowd made (plan.tables) + the owner's «Evening chess» (T-082.7.6)
          await startTables(filled);   // T-083.5: the crowd's rounds, just before the frame (the guests become players)
          await go2(B.page, '/tables');
          await B.page.locator('[data-testid="table-card"]').first().waitFor({ timeout: LONG });
          const seated = await seatedTables(B.page, filled);
          step('seated', seated >= 4, `${seated} table(s) of the list show two or more seated, want 4 or more`);
          await see(B.page, 'tables-filled', '/tables', '[data-testid="tables"] [data-testid="table-card"]');
          await go2(B.page, '/table/' + tableId);
          await see(B.page, 'table-guest', '/table/' + tableId, '[data-screen^="table"]');
        });
        await seenAll();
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
      }),
      // C, a person with no seat: the links that open before any unlock
      lane('C', ['spot-gone', 'offer', 'offer-disabled', 'offer-missing', 'lost-page-gone', NOTICE, SPOT_LINKS], [noticeShot], async () => {
        const cp = (await person1('stranger', '203.0.113.23', 'C')).page;
        await attempt('spot-gone', async () => { await cp.goto(base + '/s/zzzzzzzzzz', { waitUntil: 'load' }); await see(cp, 'spot-gone', '/s/<unknown>', '[data-screen="spot-gone"]'); });
        await attempt('offer', async () => { await cp.goto(base + '/o/walkoffer-live-01', { waitUntil: 'load' }); await see(cp, 'offer', '/o/<code>', '[data-screen="offer"]'); });
        await attempt('offer-disabled', async () => { await cp.goto(base + '/o/walkoffer-off-001', { waitUntil: 'load' }); await see(cp, 'offer-disabled', '/o/<code>', '[data-screen="offer"]'); });
        await attempt('offer-missing', async () => { await cp.goto(base + '/o/walkoffer-none-01', { waitUntil: 'load' }); await see(cp, 'offer-missing', '/o/<code>', '[data-testid="missing"]'); });
        await attempt('lost-page-gone', async () => { await cp.goto(base + '/l/00000000-0000-4000-8000-000000000000', { waitUntil: 'load' }); await see(cp, 'lost-page-gone', '/l/<unknown>', '[data-screen="link-gone"][data-state="gone"]'); });
        if (mine(NOTICE)) {
          let lostId = null;
          await attempt('lost-page', async () => {
            lostId = await got(noticeUp, 'the notice');
            await cp.goto(base + '/l/' + lostId, { waitUntil: 'load' });
            // T-090.8: «Once more» after a failure reads the notice again, on the same page (no reload)
            await holdRoute(cp, new RegExp('/l/' + lostId), async (letGo) => {
              await cp.goto(base + '/l/' + lostId, { waitUntil: 'load' });
              await cp.locator('[data-screen="lost-scan"][data-state="failed"]').waitFor({ timeout: LONG });
              await cp.evaluate(() => { window.walkSamePage = true; });
              await letGo();
              await cp.locator('[data-testid="retry"]').click({ timeout: SHORT });
              await cp.locator('[data-screen="lost-scan"][data-state="live"]').waitFor({ timeout: LONG });
              step('lost-again', await cp.evaluate(() => window.walkSamePage === true), 'a failed notice opened by «Once more», the page was not reloaded');
            }, 503);
            await see(cp, 'lost-page', '/l/' + lostId, '[data-screen="lost-scan"][data-state="live"]');
          }, NOTICE);
          noticeShot.open();
          await attempt('lost-page-found', async () => { await got(noticeFound, 'the found notice'); await cp.goto(base + '/l/' + lostId, { waitUntil: 'load' }); await see(cp, 'lost-page-found', '/l/' + lostId, '[data-screen="lost-scan"][data-state="found"]'); });
          await attempt('lost-page-loading', () => holdRoute(cp, new RegExp('/l/' + lostId), async () => { await cp.goto(base + '/l/' + lostId, { waitUntil: 'load' }); await see(cp, 'lost-page-loading', '/l/' + lostId, '[data-screen="lost-scan"][data-state="loading"]', 300); }, 'hang'));
        }
        const { code: spotCode } = mine(SPOT_LINKS) ? await got(spotUp, 'the spot') : {};
        await attempt('spot-link-loading', () => holdRoute(cp, new RegExp('/s/' + spotCode), async () => { await cp.goto(base + '/s/' + spotCode, { waitUntil: 'load' }); await see(cp, 'spot-link-loading', '/s/' + spotCode, '[data-screen="spot-link"][data-state="loading"]', 300); }, 'hang'));
        await attempt('spot-link', async () => { await cp.goto(base + '/s/' + encodeURIComponent(spotCode), { waitUntil: 'load' }); await see(cp, 'spot-link', '/s/' + spotCode, '[data-screen="spot-scan"]'); });
      }),
      lane('Cab', ['cabinet-venues', 'cabinet-offers', 'cabinet-new-offer', 'cabinet-new-offer-past', 'cabinet-new-offer-far'], [], async () => {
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
          // on a small phone the line about the day is in sight as soon as it is said, however long the page's words are
          await cp2.setViewportSize({ width: 360, height: 640 });
          await until.fill(dayIn(10));
          await cp2.waitForSelector('[data-testid="offer-lives"]', { state: 'detached', timeout: SHORT });
          // the day's field at the bottom edge of the form, nothing in focus: the browser itself brings only a focused field in sight
          await until.evaluate((el) => { document.activeElement?.blur(); const f = el.closest('.rw-fill'); f.scrollTop = 0; f.scrollTop = Math.max(0, el.getBoundingClientRect().bottom - f.getBoundingClientRect().bottom + 8); });
          await until.evaluate((el, day) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, day); el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); }, dayIn(-3));
          await cp2.waitForSelector('[data-testid="offer-lives"][data-state="past"]', { state: 'attached', timeout: SHORT });
          await cp2.waitForTimeout(400);
          const said = await cp2.evaluate(() => { const l = document.querySelector('[data-testid="offer-lives"]'), r = l.getBoundingClientRect(), at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { ok: !!at && (l === at || l.contains(at)), top: Math.round(r.top), of: innerHeight, moved: [...document.querySelectorAll('*')].filter((f) => f.scrollTop).map((f) => f.className + ':' + Math.round(f.scrollTop)).join(' ') }; });
          console.log(`walk-lost: offer-day-in-sight ${said.ok ? 'ok' : 'FAIL'} top=${said.top} of ${said.of} moved=${said.moved}`);
          if (!said.ok) throw new Error('offer-day-in-sight: the line about the day is out of sight at 360');
          await until.fill(dayIn(150));
          await see(cp2, 'cabinet-new-offer-far', '/adv/new-offer', '[data-testid="offer-lives"][data-state="far"]', 300);
          await cctx.close();
        });
      }),
    ]);
  };
  try {
    plan = loadPlan();
    // the check of the check (app-walk-lost-break t082 ...): the last part dies in its walk, the parent must name it and end with rc 1
    if (BREAK && BREAK !== 'no-qr' && PART.last) { console.log(`walk-node: WALK_BREAK=${BREAK}: this part dies here`); process.exit(3); }
    await (PART.chain === 'rest' ? rest() : talks());
  } catch (e) { step('walk-node', false, String(e.message ?? e).split('\n')[0].slice(0, 300)); }
  finally { await browser.close(); }
  finish();   // the chain came to its end and not every screen has frames: the parent names those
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
      if ((at === 'place' || (at === 'intro' && await page.locator('[data-testid="intro-place"]').count())) && !placed) { placed = true; await page.waitForTimeout(1000); await ba(page, 5); }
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

// T-090.1.2 `actions` (`flow compose run -f tests.compose.yml --rm app-walk-lost actions`): the things of ALL a person does, pressed live on the real node, each
// one checked in ANOTHER browser context than the one that pressed. One line per step, `actions: ok|FAIL <name> <evidence>`; a step that was not
// reached is a FAIL; `actions: <all> of <all>` and rc 0, else rc 1. Two lanes side by side: Alex and Boris (phrase .. game), Clio and Dana (table .. move).
// Everything is found by data-screen, data-testid, data-id and by the words the walk itself typed, never by a class or a word of the interface.
// It stands in this file: tests.compose.yml mounts run.sh and walk.mjs only. WALK_BREAK=no-tap: the map is not tapped, act-lost-mark must FAIL.
// WALK_BREAK=no-say: Dana types into the spot and does not send, act-spot-say must FAIL.
// WALK_BREAK=no-mark: the words do not make the stand's moderator slow or broken (node.sh), act-spot-judge and act-spot-leave must FAIL.
// WALK_BREAK=cover: the notice of a refused phrase lies over the menu and over a talk's field, act-spot-leave and act-spot-notice must FAIL.
if (process.argv[3] === 'actions') {
  const ALL = ['act-phrase', 'act-like', 'act-match', 'act-talk', 'act-back', 'act-game', 'act-spot-notice', 'act-table', 'act-lost-mark', 'act-spot', 'act-spot-say', 'act-spot-refused', 'act-spot-judge', 'act-spot-leave', 'act-move'];
  const PHRASE_A = 'Anyone for a walk by the river tonight?', PHRASE_B = 'Looking for a chess partner near Sololaki';
  const LINE_A = 'Hi, shall we meet by the bridge at nine?', LINE_B = 'Yes, I will bring some tea';
  const SPOT = 'Riverside bench', TABLE = 'Evening chess';
  const born = Date.now(), done = new Map(), pages = {};
  const line = (name, ok, why) => { done.set(name, ok); console.log(`actions: ${ok ? 'ok' : 'FAIL'} ${name} ${why}`); };
  const one = (page, sel, text) => page.locator(`${sel} >> visible=true`).filter(text ? { hasText: text } : {}).first();
  const tid = (page, id, text) => one(page, `[data-testid="${id}"]`, text);
  const need = (loc, what, ms = LONG) => loc.waitFor({ timeout: ms }).catch(() => { throw new Error(`${what}: not on the screen in ${ms} ms`); });
  // a node-side poll (the app's CSP refuses waitForFunction): `f` gives the value or something falsy
  const until = async (f, what, ms = LONG) => {
    for (const t = Date.now(); Date.now() - t < ms; await new Promise((r) => setTimeout(r, 200))) { const v = await f().catch(() => null); if (v) return v; }
    throw new Error(`${what}: not in ${ms} ms`);
  };
  // the lists are read when their screen comes in: another screen first, then the one that is wanted
  const fresh = async (page, path, screen) => { await go(page, '/me'); await page.waitForTimeout(200); await go(page, path); await need(one(page, `[data-screen="${screen}"]`), `${path} (data-screen=${screen})`, SHORT); };
  const pinOf = async (page, pin) => { for (const d of pin) await tid(page, `pad-${d}`).click({ timeout: SHORT }); };
  const act = async (name, body) => {
    const t = Date.now();
    try { const said = await body(); line(name, true, `${said} (${Math.round((Date.now() - t) / 1000)} s)`); }
    catch (e) {
      line(name, false, String(e.message ?? e).split('\n')[0].slice(0, 300));
      for (const [who, p] of Object.entries(pages)) {
        const s = await p.evaluate(() => ({ url: location.pathname, screens: [...document.querySelectorAll('[data-screen]')].map((x) => `${x.dataset.screen}:${x.dataset.state ?? ''}`).join(','),
          tids: [...new Set([...document.querySelectorAll('[data-testid]')].map((x) => x.dataset.testid))].slice(0, 40).join(',') })).catch(() => null);
        console.log(`actions: at ${name} ${who} ${JSON.stringify(s)}`);
        await p.screenshot({ path: `${out}/fail-${name}-${who}.png` }).catch(() => {});
      }
    }
  };
  // a phrase through the composer; the composer closes into the feed
  const say = async (page, text) => {
    await go(page, '/write'); await need(one(page, '[data-screen="composer"]'), 'the composer', SHORT);
    await tid(page, 'text').fill(text); await tid(page, 'send').click({ timeout: SHORT });
    await need(one(page, '[data-screen="feed"]'), 'the feed after «send»');
  };
  const cardIn = (page, text) => until(async () => { await fresh(page, '/feed', 'feed'); const c = tid(page, 'card', text); return await c.waitFor({ timeout: 4000 }).then(() => c, () => null); }, `the card «${text}» in the feed`);
  const like = async (page, text) => {
    await (await cardIn(page, text)).locator('[data-testid="card-open"]').click({ timeout: SHORT });
    await one(page, '[data-screen="card"] [data-testid="like"]').click({ timeout: SHORT });
    await need(one(page, '[data-testid="like-line"], [data-testid="matched"]'), 'the card after «I am in»');
  };
  // what the app shows the author about answers: the number on the screen of their own phrase (there is no list of names)
  const answers = async (page, text) => {
    await (await cardIn(page, text)).locator('[data-testid="card-open"]').click({ timeout: SHORT });
    await need(one(page, '[data-screen="my-phrase"]'), 'the author\'s own phrase', SHORT);
    return Number((await tid(page, 'my-phrase-likes').innerText({ timeout: SHORT })).trim());
  };
  const talkOf = async (page, who) => {
    if (await one(page, '[data-screen="chat"]').count()) return;
    await fresh(page, '/inbox', 'inbox'); await tid(page, 'chat', who).click({ timeout: LONG });
    await need(one(page, '[data-screen="chat"]'), `the talk with ${who}`);
  };
  const speakIn = async (page, text) => {
    await need(one(page, '[data-testid="text"]:not([disabled])'), 'the open line of the talk');
    await tid(page, 'text').fill(text); await tid(page, 'send').click({ timeout: SHORT });
    await need(tid(page, 'mine', text), 'the line on the sender\'s own screen');
  };
  const enter = async (code, address, name) => { const p = await person(code, address); pages[name] = p.page; await register(p.page, CODES[code], { cards: false, name }); return p; };

  const first = async () => {
    const [A, B] = (await Promise.all([enter('owner', '203.0.113.31', 'Alex'), enter('neighbour', '203.0.113.32', 'Boris')])).map((p) => p.page);
    await act('act-phrase', async () => {
      // T-090.5: «Lost» opens from the phrase and comes back with the words still there; WALK_BREAK=no-draft wipes them, act-phrase must FAIL
      await go(A, '/write'); await need(one(A, '[data-screen="composer"]'), 'the composer', SHORT);
      await tid(A, 'text').fill(PHRASE_A); await tid(A, 'lost-kind-lost').click({ timeout: SHORT });
      await need(one(A, '[data-screen="composer"][data-state="lost"]'), 'the notice «Lost»', SHORT);
      await tid(A, 'lost-kind-phrase').click({ timeout: SHORT });
      await need(one(A, '[data-screen="composer"]:not([data-state="lost"])'), 'the phrase again', SHORT);
      if (BREAK === 'no-draft') await tid(A, 'text').fill('');
      const kept = await tid(A, 'text').inputValue({ timeout: SHORT });
      if (kept !== PHRASE_A) throw new Error(`the words after «Lost» and back are «${kept}», not «${PHRASE_A}»`);
      await say(A, PHRASE_A);
      await cardIn(B, PHRASE_A);
      return `«${PHRASE_A}» kept over «Lost» and back; sent by Alex it is a card in the feed of Boris`;
    });
    await act('act-like', async () => {
      await say(B, PHRASE_B);   // the node takes a like only from a person with a live phrase of their own
      const before = await answers(A, PHRASE_A);
      await like(B, PHRASE_A);
      const after = await until(async () => { const n = await answers(A, PHRASE_A); return n > before ? n : 0; }, `more than ${before} answer(s) on the phrase of Alex`);
      return `my-phrase-likes on the screen of Alex ${before} -> ${after} after Boris pressed like`;
    });
    await act('act-match', async () => {
      await like(A, PHRASE_B);
      const agree = async (page, who) => {
        await until(async () => { await fresh(page, '/inbox', 'inbox'); return tid(page, 'match', who).waitFor({ timeout: 4000 }).then(() => true, () => false); }, `the match with ${who}`);
        await tid(page, 'match', who).locator('[data-testid="open-match"]').click({ timeout: SHORT });
        await tid(page, 'talk').click({ timeout: SHORT });
      };
      await agree(A, 'Boris');
      await need(tid(A, 'waiting'), 'Alex waits for Boris');
      await agree(B, 'Alex');
      const id = (page, who) => until(async () => { await fresh(page, '/inbox', 'inbox'); const r = tid(page, 'chat', who); return r.waitFor({ timeout: 4000 }).then(() => r.getAttribute('data-id'), () => null); }, `the talk with ${who} in the inbox`);
      const [a, b] = [await id(A, 'Boris'), await id(B, 'Alex')];
      if (a !== b) throw new Error(`two different talks: ${a} and ${b}`);
      return `both pressed talk; the inbox of each has the same talk ${a.slice(0, 8)}`;
    });
    await act('act-talk', async () => {
      await talkOf(A, 'Boris'); await speakIn(A, LINE_A);
      await talkOf(B, 'Alex'); await need(tid(B, 'theirs', LINE_A), 'the line of Alex on the screen of Boris');
      await speakIn(B, LINE_B); await need(tid(A, 'theirs', LINE_B), 'the answer of Boris on the screen of Alex');
      return 'the line of Alex is «theirs» at Boris, the answer of Boris is «theirs» at Alex';
    });
    // T-090.14: the keyboard and the browser's «back» on the talk's menu; WALK_BREAK=no-escape does not press Escape, act-back must FAIL
    await act('act-back', async () => {
      await talkOf(A, 'Boris');
      const menu = tid(A, 'chat-actions'), more = tid(A, 'chat-more');
      const inside = () => A.evaluate(() => { const d = document.querySelector('[role="dialog"]'); return !!d && d.contains(document.activeElement); });
      await more.focus(); await A.keyboard.press('Enter'); await need(menu, 'the menu of the talk by Enter', SHORT);
      if (!(await until(inside, 'the focus in the menu', SHORT))) throw new Error('the focus is not in the menu');
      for (let i = 0; i < 12; i++) { await A.keyboard.press('Tab'); if (!(await inside())) throw new Error(`Tab ${i + 1} left the open menu`); }
      if (BREAK !== 'no-escape') await A.keyboard.press('Escape');
      await menu.waitFor({ state: 'detached', timeout: SHORT }).catch(() => { throw new Error('Escape did not close the menu'); });
      if (!(await more.evaluate((n) => n === document.activeElement))) throw new Error('the focus did not come back to «…»');
      await go(A, '/inbox'); await tid(A, 'chat', 'Boris').locator('[data-testid="open-chat"]').first().click({ timeout: SHORT });
      await need(tid(A, 'text'), 'the talk from the list', SHORT);
      await A.goBack(); await need(tid(A, 'chat', 'Boris'), 'the list of talks after «back»', SHORT);
      return 'Enter opens the menu, 12 Tabs stay in it, Escape closes it and gives the focus back; «back» from the talk is the list';
    });
    await act('act-game', async () => {
      await talkOf(A, 'Boris'); await talkOf(B, 'Alex');
      const panel = (page, stage) => one(page, `[data-testid="chat-game"]${stage ? `[data-stage="${stage}"]` : ''}`);
      await tid(A, 'quick-game').click({ timeout: SHORT });
      await tid(A, 'game-pick-chess').click({ timeout: SHORT }); await tid(A, 'game-propose').click({ timeout: SHORT });
      await need(tid(A, 'game-waiting'), 'the offer of Alex waits');
      // the offer opens the panel of Boris as a live event; a panel that stayed shut is opened by the dice chip
      await until(async () => {
        if (await tid(B, 'game-accept').waitFor({ timeout: 3000 }).then(() => true, () => false)) return true;
        await tid(B, await panel(B).count() ? 'game-hide' : 'quick-game').click({ timeout: 2000 });
        return false;
      }, 'the offer on the screen of Boris');
      await tid(B, 'game-accept').click({ timeout: SHORT });
      for (const p of [A, B]) await until(async () => {
        if (await panel(p, 'playing').waitFor({ timeout: 4000 }).then(() => true, () => false)) return true;
        if (!(await panel(p).count())) await tid(p, 'quick-game').click({ timeout: 2000 });
        return false;
      }, 'the board');
      const [mover, other, who] = await until(async () => {
        for (const x of [[A, B, 'Alex'], [B, A, 'Boris']]) if (await one(x[0], '[data-testid="game-board"][data-state="mine"]').count()) return x;
        return null;
      }, 'a side whose move it is');
      const stand = (page, sq, s) => page.locator(`[data-testid="sq-${sq}"] [data-stand="${s}"]`).count();
      const [from, to] = await stand(mover, 'e2', 'mine') ? ['e2', 'e4'] : ['e7', 'e5'];
      if (!(await stand(other, from, 'theirs')) || await stand(other, to, 'theirs')) throw new Error(`before the move the other side has no pawn on ${from} or has one on ${to}`);
      await tid(mover, `sq-${from}`).click({ timeout: SHORT }); await tid(mover, `sq-${to}`).click({ timeout: SHORT });
      await until(async () => await stand(other, to, 'theirs') && !(await stand(other, from, 'theirs')), `the pawn ${from}-${to} on the other board`);
      // a tablet's game has a head of its own: its «…» opens the talk's menu over the board
      const size = A.viewportSize(); await A.setViewportSize({ width: 820, height: 1180 });
      try {
        await tid(A, 'game-talk-more').click({ timeout: SHORT }); await need(tid(A, 'chat-actions'), 'the menu of the talk over the board', SHORT);
        await tid(A, 'span').click({ timeout: SHORT }); await A.keyboard.press('Escape');
        await tid(A, 'chat-actions').waitFor({ state: 'detached', timeout: SHORT });
      } finally { await A.setViewportSize(size); }
      return `chess offered by Alex, accepted by Boris; ${who} moved ${from}-${to}, the pawn stands on ${to} on the other board`;
    });
    // T-095.6: Alex is refused in a spot of his own and leaves it. The notice stands on the sections, clear of the menu and of an open talk's field at every
    // width, and not in the talk itself; when the spot is over (the node's answer to its GET is replaced), its button shows the end and the notice is gone
    await act('act-spot-notice', async () => {
      const made = A.waitForResponse((r) => r.request().method() === 'POST' && new URL(r.url()).pathname === '/spots', { timeout: LONG }); made.catch(() => {});
      await go(A, '/spots/new'); await tid(A, 'spot-name').fill('Old oak'); await tid(A, 'spot-make').click({ timeout: SHORT });
      const { id } = await (await made).json(), notice = A.locator('[data-testid="spot-unsent-away"] >> visible=true');
      await need(one(A, '[data-screen="spot-poster"]'), 'the poster of the spot'); await go(A, '/spot/' + id);
      await tid(A, 'spot-write').click({ timeout: LONG }); await tid(A, 'spot-text').fill('Who is here? judge-down'); await tid(A, 'spot-send').click({ timeout: SHORT });
      await need(tid(A, 'spot-refused'), 'the reason in the spot', SHORT);
      await tid(A, 'sheet-close').click({ timeout: SHORT }); await tid(A, 'spot-feed-back').click({ timeout: SHORT });
      await need(notice, 'the notice in the feed', SHORT);
      const size = A.viewportSize(), seen = [];
      try {
        for (const [width, height] of [[390, 844], [820, 1180], [1440, 900], [1920, 1080]]) {
          await A.setViewportSize({ width, height });
          for (const at of ['feed', 'tables', 'me', 'inbox']) {
          await go(A, '/' + at); await need(one(A, `[data-screen="${at}"]`), `${at} at ${width}`, SHORT); await need(notice, `the notice over ${at} at ${width}`, SHORT);
          if (at === 'inbox' && width >= 1440) { await tid(A, 'chat', 'Boris').click({ timeout: LONG }); await need(tid(A, 'text'), 'the field of the talk beside the list', SHORT); }
          if (BREAK === 'cover') await A.evaluate(() => { Object.assign(document.querySelector('.rw-toast').style, { left: 'auto', right: '32px' }); });
          await until(() => A.evaluate(() => !document.getAnimations().some((x) => x.playState === 'running' && x.effect?.getTiming().iterations !== Infinity)), 'the notice at rest', SHORT);
          const under = await A.evaluate(() => { const t = document.querySelector('[data-testid="spot-unsent-away"]').getBoundingClientRect();
            return [...document.querySelectorAll('.rw-nav, [data-testid="text"], [data-testid="send"], [data-testid="chat-quick"], .rw-fab')].filter((x) => { const r = x.getBoundingClientRect(); return r.width && r.top < t.bottom && r.bottom > t.top && r.left < t.right && r.right > t.left; }).map((x) => x.dataset.testid ?? x.className).join(','); });
          if (under) throw new Error(`${at} at ${width}: the notice lies over ${under}`);
          await A.screenshot({ path: `${out}/notice-${at}-${width}.png` });
          }
          seen.push(width);
        }
      } finally { await A.setViewportSize(size); }
      await go(A, '/feed'); await need(notice, 'the notice before the sheet', SHORT);
      await tid(A, 'radius-open').click({ timeout: SHORT }); await need(A.locator('[aria-modal="true"] >> visible=true'), 'the sheet over the feed', SHORT);
      if (await notice.count()) throw new Error('the notice lies over an open sheet');
      await A.keyboard.press('Escape'); await need(notice, 'the notice after the sheet', SHORT);
      await talkOf(A, 'Boris'); await need(tid(A, 'text'), 'the field of the talk', SHORT);
      if (await notice.count()) throw new Error('the notice lies over the talk');
      await go(A, '/feed'); await need(notice, 'the notice after the talk', SHORT);
      const its = (u) => u.pathname === `/spots/${encodeURIComponent(id)}`, gone = (r) => r.request().method() !== 'GET' ? r.fallback() : r.fulfill({ status: 404, contentType: 'application/json', body: '{"error":{"code":"not_found","message":"walk"}}' });
      await A.route(its, gone);
      try { await tid(A, 'spot-unsent-open').click({ timeout: SHORT }); await need(one(A, '[data-screen="spot-gone"]'), 'the end of the spot', SHORT); } finally { await A.unroute(its, gone); }
      await go(A, '/me'); await need(one(A, '[data-screen="me"]'), '«me» after the end of the spot', SHORT); await A.waitForTimeout(300);
      if (await notice.count()) throw new Error('the notice stays after the spot is over');
      return `over the feed, the tables, the talks and «me» at ${seen.join(', ')} it covers neither the menu nor the field of a talk, it is not over a sheet nor in the talk, and it goes with the spot`;
    });
  };

  const second = async () => {
    const [CP, DP] = await Promise.all([enter('stranger', '203.0.113.33', 'Clio'), enter('guest', '203.0.113.34', 'Dana')]);
    const C = CP.page, D = DP.page;
    await act('act-table', async () => {
      await go(C, '/tables/new'); await tid(C, 'new-table-game-chess').click({ timeout: SHORT }); await tid(C, 'new-table-next').click({ timeout: SHORT });
      await need(one(C, '[data-screen="new-table"][data-step="2"]'), 'step 2 of the new table', SHORT);
      await tid(C, 'new-table-name').fill(TABLE); await tid(C, 'new-table-next').click({ timeout: SHORT });
      const made = C.waitForResponse((r) => r.request().method() === 'POST' && new URL(r.url()).pathname === '/tables', { timeout: LONG });
      made.catch(() => {});
      await tid(C, 'new-table-go').click({ timeout: SHORT });
      const r = await made; if (r.status() >= 300) throw new Error(`POST /tables ${r.status()}`);
      const { id } = await r.json();
      await go(C, '/feed'); await go(C, `/table/${id}`);
      await need(tid(C, 'seat-free'), 'the free seat on the table of Clio');
      const row = one(D, `[data-id="${id}"] [data-testid="table-open"]`);
      await until(async () => { await fresh(D, '/tables', 'tables'); return row.waitFor({ timeout: 4000 }).then(() => true, () => false); }, 'the table in the list of Dana', 60000);
      await row.click({ timeout: SHORT }); await tid(D, 'apply').click({ timeout: LONG });
      await tid(C, 'guest-start').click({ timeout: LONG });
      const seated = one(C, '[data-screen="table"]', 'Dana');
      await until(async () => {
        const yes = one(D, '[data-testid="accept-game"]:not([disabled]), [data-testid="start-game"]:not([disabled]):not([aria-disabled="true"])');
        if (await yes.count()) await yes.click({ timeout: 2000 }).catch(() => null);
        return await seated.count() && !(await tid(C, 'seat-free').count());
      }, 'Dana in the seat on the screen of Clio');
      return `table ${id.slice(0, 8)}: Clio had a free seat, Dana asked and was let in, the screen of Clio names Dana and has no free seat`;
    });
    await act('act-lost-mark', async () => {
      await go(C, '/write/lost'); await need(one(C, '[data-screen="composer"][data-state="lost"]'), 'the composer of a notice', SHORT);
      await tid(C, 'lost-who').fill(WHO); await tid(C, 'lost-signs').fill('Shy, white paw'); await tid(C, 'lost-seen').fill('Molos, near the kiosk');
      await tid(C, 'send').click({ timeout: SHORT }); await need(one(C, '[data-screen="lost-print"]'), 'the flyer after «send»');
      const dots = () => C.locator('[data-testid="seen-dots-map"] [data-testid="seen-dot"]').count();
      await go(C, '/me'); await openNotice(C); const before = await dots();
      await go(D, '/me'); await openNotice(D);
      await tid(D, 'lost-seen-here').click({ timeout: SHORT });
      const map = tid(D, 'seen-map'); await need(map, 'the map', SHORT);
      if (BREAK !== 'no-tap') { await map.click({ timeout: SHORT }); await need(tid(D, 'seen-pin'), 'the pin where Dana tapped', SHORT); }
      await one(D, '[data-screen="lost-seen"] [data-testid="send"]').click({ timeout: SHORT }).catch(() => { throw new Error('the mark could not be sent: «send» took no press'); });
      await oneMark(D);
      const after = await until(async () => { await go(C, '/me'); await openNotice(C); return tid(C, 'seen-dot').waitFor({ timeout: 4000 }).then(dots, () => 0); }, 'the dot on the map of Clio');
      if (before !== 0 || after !== 1) throw new Error(`dots on the map of Clio ${before} -> ${after}, want 0 -> 1`);
      return `Dana tapped the map and sent; dots on the map of Clio ${before} -> ${after}`;
    });
    let spotId = null;   // the spot Clio made and Dana is in, for act-spot-say
    await act('act-spot', async () => {
      await go(C, '/spots/new'); await tid(C, 'spot-name').fill(SPOT); await tid(C, 'spot-make').click({ timeout: SHORT });
      await need(one(C, '[data-screen="spot-poster"]'), 'the poster of the spot');
      const code = await C.evaluate(() => history.state?.code ?? null);   // what the poster's QR carries: <origin>/s/<code>
      if (!code) throw new Error('no code in the entry of the poster');
      const p = await DP.ctx.newPage(); pages.DanaSpot = p;
      try {
        await p.goto(`${base}/s/${encodeURIComponent(code)}`, { waitUntil: 'load' });
        await need(tid(p, 'spot-scan-name', SPOT), 'the name of the spot behind its link');
        await tid(p, 'spot-check-in').click({ timeout: SHORT });
        await need(one(p, '[data-screen="unlock"], [data-screen="spot-feed"]'), 'the PIN or the spot after «check in»');
        if (await one(p, '[data-screen="unlock"]').count()) await pinOf(p, PIN);
        await need(one(p, '[data-screen="spot-feed"][data-state="ready"]'), 'the spot from inside');
        await need(tid(p, 'spot-feed-name', SPOT), `«${SPOT}» inside the spot`, SHORT);
        spotId = decodeURIComponent(new URL(p.url()).pathname.split('/').pop());
        return `Clio made «${SPOT}»; Dana opened /s/<code>, checked in and is inside, spot-feed-name is «${SPOT}»`;
      } finally { delete pages.DanaSpot; await p.close().catch(() => {}); }
    });
    // T-094: a phrase written into the spot is read by the other person there, both ways; two quick presses of «send» send one phrase
    await act('act-spot-say', async () => {
      if (!spotId) throw new Error('no spot: act-spot did not come to its end');
      const say = async (page, text) => {
        await fresh(page, '/spot/' + spotId, 'spot-feed');
        await tid(page, 'spot-write').click({ timeout: LONG }); await tid(page, 'spot-text').fill(text);
        if (BREAK === 'no-say') { await tid(page, 'sheet-close').click({ timeout: SHORT }); return; }
        await tid(page, 'spot-send').dblclick({ timeout: SHORT });
        await need(tid(page, 'spot-tile', text), `«${text}» in the feed of the one who wrote it`);
        if (await page.locator('[data-testid="spot-write-sheet"]').count()) throw new Error('the sheet stays open after the phrase was sent');
      };
      const read = async (page, text) => {
        await until(async () => { await fresh(page, '/spot/' + spotId, 'spot-feed'); return tid(page, 'spot-tile', text).waitFor({ timeout: 4000 }).then(() => true, () => false); }, `«${text}» in the spot of the other person`);
        const n = await page.locator('[data-testid="spot-tile"]').filter({ hasText: text }).count();
        if (n !== 1) throw new Error(`«${text}» stands ${n} times, want 1`);
      };
      const FROM_DANA = 'Is the bench by the water still free?', FROM_CLIO = 'Yes, and there is hot tea';
      await say(D, FROM_DANA); await read(C, FROM_DANA);
      await say(C, FROM_CLIO); await read(D, FROM_CLIO);
      return `Dana wrote «${FROM_DANA}», Clio reads it once; Clio wrote «${FROM_CLIO}», Dana reads it once`;
    });
    // T-094: each refusal on the screen of Dana. The node's answer to the POST is replaced (its moderator does not fail, its hour is not full); after
    // each one the reason is shown, the words are whole and may go again; the last press goes to the node itself, then a spot that is over (404)
    const refusals = () => act('act-spot-refused', async () => {
      if (!spotId) throw new Error('no spot: act-spot did not come to its end');
      const TEXT = 'Who has a spare cup?', here = (u) => u.pathname.endsWith(`/spots/${encodeURIComponent(spotId)}/messages`);
      const answered = async (how, body) => {
        const h = (r) => r.request().method() !== 'POST' ? r.fallback() : how === 'cut' ? r.abort() : r.fulfill({ status: how, contentType: 'application/json', body: JSON.stringify({ error: { code: 'walk', message: 'walk' } }) });
        await D.route(here, h);
        try { await body(); } finally { await D.unroute(here, h); }
      };
      await fresh(D, '/spot/' + spotId, 'spot-feed');
      await tid(D, 'spot-write').click({ timeout: LONG }); await tid(D, 'spot-text').fill(TEXT);
      const said = [];
      for (const how of [422, 429, 500, 'cut']) await answered(how, async () => {
        await tid(D, 'spot-send').click({ timeout: SHORT });
        await need(tid(D, 'spot-refused'), `the reason after ${how}`, SHORT);
        said.push(await tid(D, 'spot-refused').innerText());
        if (await tid(D, 'spot-text').inputValue() !== TEXT) throw new Error(`the words are lost after ${how}`);
        await until(() => tid(D, 'spot-send').isEnabled(), `«send» may be pressed again after ${how}`, 3000);
        // the sheet closed and opened again keeps the words
        await tid(D, 'sheet-close').click({ timeout: SHORT }); await tid(D, 'spot-write').click({ timeout: SHORT });
        if (await tid(D, 'spot-text').inputValue() !== TEXT) throw new Error(`the words are lost with the sheet closed after ${how}`);
      });
      await tid(D, 'spot-send').click({ timeout: SHORT });
      await need(tid(D, 'spot-tile', TEXT), 'the phrase after the refusals');
      await tid(D, 'spot-write').click({ timeout: SHORT }); await tid(D, 'spot-text').fill('Anyone still here?');
      await answered(404, async () => { await tid(D, 'spot-send').click({ timeout: SHORT }); await need(one(D, '[data-screen="spot-gone"]'), 'the end of the spot after a 404', SHORT); });
      return `422, 429, 500 and a cut line: ${said.map((x) => `«${x}»`).join(', ')}, the words whole each time and sent at last; a 404 shows the end of the spot`;
    });
    // T-095: the moderator of the node is down (node.sh answers 500 to these words): the refusal is the node's own, nothing is replaced in the browser
    const MARK = (m) => BREAK === 'no-mark' ? 'calm' : m;
    const posted = (u) => new URL(u).pathname.endsWith(`/spots/${encodeURIComponent(spotId)}/messages`);
    const write = async (page, text) => { await tid(page, 'spot-write').click({ timeout: LONG }); await tid(page, 'spot-text').fill(text); };
    const tilesOf = (page, text) => page.locator('[data-testid="spot-tile"]').filter({ hasText: text }).count();
    const judged = () => act('act-spot-judge', async () => {
      if (!spotId) throw new Error('no spot: act-spot did not come to its end');
      const TEXT = `The kettle is on, ${MARK('judge-down')}`, GOOD = 'The kettle is on, come over';
      await fresh(D, '/spot/' + spotId, 'spot-feed'); await write(D, TEXT);
      const statuses = [];
      for (let k = 0; k < 2; k++) {   // the second press: it may go again as it is
        const answer = D.waitForResponse((r) => r.request().method() === 'POST' && posted(r.url()), { timeout: LONG }); answer.catch(() => {});
        await tid(D, 'spot-send').click({ timeout: SHORT });
        const r = await answer, e = (await r.json().catch(() => null))?.error;
        if (r.status() !== 422 || e?.offer) throw new Error(`the node answered ${r.status()} ${JSON.stringify(e ?? null)}, want its own 422 with no offer`);
        statuses.push(r.status());
        await need(tid(D, 'spot-refused'), 'the reason after the moderator failed', SHORT);
        await until(() => tid(D, 'spot-send').isEnabled(), '«send» may be pressed again', 3000);
        if (await tid(D, 'spot-text').inputValue() !== TEXT) throw new Error('the words are lost after the moderator failed');
      }
      const why = await tid(D, 'spot-refused').innerText();
      if (/link|phone/i.test(why)) throw new Error(`the reason speaks of links: «${why}»`);
      await tid(D, 'spot-text').fill(GOOD); await tid(D, 'spot-send').click({ timeout: SHORT });
      await need(tid(D, 'spot-tile', GOOD), 'the phrase the moderator could read');
      return `the node itself answered ${statuses.join(', ')} with its moderator down: «${why}», the words whole; «${GOOD}» went after it`;
    });
    // T-095: the sheet is closed or the screen is left while the node's moderator still reads. Published: the phrase stands once and the field is empty.
    // Refused: the reason is on the spot's screen with the sheet closed (at once, or on coming back) and the words are whole.
    const left = () => act('act-spot-leave', async () => {
      if (!spotId) throw new Error('no spot: act-spot did not come to its end');
      const ways = {
        sheet: async () => { await tid(C, 'sheet-close').click({ timeout: SHORT }); await C.locator('[data-testid="spot-write-sheet"]').waitFor({ state: 'detached', timeout: SHORT }); },
        // the dim lies over the button: the sheet goes first, as a person does it
        back: async () => { await tid(C, 'sheet-close').click({ timeout: SHORT }); await tid(C, 'spot-feed-back').click({ timeout: SHORT }); await need(one(C, '[data-screen="feed"]'), 'the feed after «back»'); },
        browser: async () => { await C.goBack({ timeout: SHORT }).catch(() => {}); await C.locator('[data-screen="spot-feed"]').waitFor({ state: 'detached', timeout: SHORT }); },
      };
      const bad = [], good = [];
      for (const [way, leave] of Object.entries(ways)) for (const end of ['published', 'refused']) {
        const TEXT = `${way} ${end} ${MARK('judge-slow')}${end === 'refused' ? ' ' + MARK('judge-down') : ''}`;
        try {
          await fresh(C, '/spot/' + spotId, 'spot-feed'); await write(C, TEXT);
          let status = null;
          const over = new Promise((done) => {
            const ok = (r) => { if (r.request().method() === 'POST' && posted(r.url())) { status = r.status(); off(); } };
            const no = (r) => { if (r.method() === 'POST' && posted(r.url())) { status = `cut: ${r.failure()?.errorText}`; off(); } };
            const t = setTimeout(() => { status ??= 'no answer'; off(); }, LONG);
            const off = () => { clearTimeout(t); C.off('response', ok); C.off('requestfailed', no); done(); };
            C.on('response', ok); C.on('requestfailed', no);
          });
          const gone = C.waitForRequest((r) => r.method() === 'POST' && posted(r.url()), { timeout: SHORT }); gone.catch(() => {});
          await tid(C, 'spot-send').click({ timeout: SHORT }); await gone;
          await leave();
          if (status !== null && !String(status).startsWith('cut')) throw new Error(`the answer ${status} came before the person left: nothing was checked`);
          await over;
          if (status !== (end === 'refused' ? 422 : 200)) throw new Error(`the request ended with ${status}`);
          // refused outside the spot: the notice over the screen says why, and its button is the way back (a guest has no other)
          if (way !== 'sheet' && end === 'refused') {
            await need(tid(C, 'spot-unsent-away'), 'the notice outside the spot', SHORT);
            if (BREAK === 'cover') await C.addStyleTag({ content: '.rw-toast { bottom: 40px !important; }' }).catch(() => C.evaluate(() => { document.querySelector('.rw-toast').style.bottom = '40px'; }));
            // it comes up from below, 40 px lower than it stands (tokens/rw.css rw-up): measured at rest
            await until(() => C.evaluate(() => !document.getAnimations().some((x) => x.playState === 'running' && x.effect?.getTiming().iterations !== Infinity)), 'the notice at rest', SHORT);
            const over = await C.evaluate(() => { const t = document.querySelector('[data-testid="spot-unsent-away"]').getBoundingClientRect();
              return [...document.querySelectorAll('.rw-fab, .rw-nav')].map((x) => x.getBoundingClientRect()).filter((r) => r.width && r.top < t.bottom && r.bottom > t.top && r.left < t.right && r.right > t.left).length; });
            if (over) throw new Error('the notice covers the menu or the round «say»');
            if (way === 'back') { await need(one(C, '.rw-fab'), 'the round «say» of the feed under the notice', SHORT); }
            await tid(C, 'spot-unsent-open').click({ timeout: SHORT });
            await need(one(C, '[data-screen="spot-feed"][data-state="ready"]'), 'the spot after the button of the notice', SHORT);
            if (await C.locator('[data-testid="spot-unsent-away"]').count()) throw new Error('the notice stays over the spot itself');
          } else if (way !== 'sheet') await fresh(C, '/spot/' + spotId, 'spot-feed');
          if (end === 'published') {
            await need(tid(C, 'spot-tile', TEXT), 'the phrase in the feed', SHORT);
            const n = await tilesOf(C, TEXT); if (n !== 1) throw new Error(`the phrase stands ${n} times`);
            await tid(C, 'spot-write').click({ timeout: SHORT });
            const kept = await tid(C, 'spot-text').inputValue(); if (kept) throw new Error(`the field keeps «${kept}» after it was published`);
          } else {
            await need(tid(C, 'spot-unsent'), 'the reason on the screen of the spot', SHORT);
            if (await tilesOf(C, TEXT)) throw new Error('a refused phrase stands in the feed');
            await tid(C, 'spot-write').click({ timeout: SHORT });
            const kept = await tid(C, 'spot-text').inputValue(); if (kept !== TEXT) throw new Error(`the field has «${kept}», the words are lost`);
          }
          await tid(C, 'sheet-close').click({ timeout: SHORT });
          good.push(`${way}/${end}`);
        } catch (e) {
          const why = String(e.message ?? e).split('\n')[0].slice(0, 160);
          console.log(`actions: act-spot-leave ${way}/${end}: ${why}`); bad.push(`${way}/${end}`);
        }
      }
      if (bad.length) throw new Error(`wrong: ${bad.join(', ')}; right: ${good.join(', ') || 'none'}`);
      return `left while the moderator was reading: ${good.join(', ')}`;
    });
    const moved = () => act('act-move', async () => {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'en-US',
        extraHTTPHeaders: { 'x-origin-token': 'walk-lost-origin-token', 'x-client-ip': '203.0.113.35' } });
      await ctx.addInitScript(() => { try { localStorage.setItem('lang-asked', '1'); } catch {} });
      const N = await ctx.newPage(); pages.DanaNew = N;
      await N.goto(base + '/', { waitUntil: 'load' });
      await tid(N, 'start').click({ timeout: LONG }); await tid(N, 'arrive').click({ timeout: SHORT });
      const field = N.locator('[data-testid="arrive-code"]'); await field.waitFor({ timeout: SHORT });
      await go(D, '/me'); await go(D, '/me/move'); await pinOf(D, PIN);
      const shown = tid(D, 'move-code');
      await until(async () => { if (await shown.count()) return true; const b = tid(D, 'move-go'); if (await b.count()) await b.click({ timeout: 1000 }).catch(() => null); return false; }, 'the code of the move', 60000);
      const code = (await shown.innerText()).replace(/[^0-9A-Z]/gi, '').toUpperCase();
      await field.pressSequentially(code);
      await need(tid(N, 'arrive-check'), 'the check signs on the new device', 30000);
      await need(tid(D, 'move-check'), 'the check signs on the old device', 30000);
      await tid(D, 'move-yes').click({ timeout: SHORT });
      await need(one(N, '[data-screen="arrival"][data-state="approved"]'), 'the new PIN on the new device');
      const pin = N.locator('[data-testid="arrive-pin"]'), NEW = '271828';
      await pin.pressSequentially(NEW); await N.waitForTimeout(300); await pin.press('End'); await pin.pressSequentially(NEW);
      for (let t = Date.now(); Date.now() - t < 60000;) {
        const at = await N.waitForSelector('[data-screen="intro"], [data-screen="place"], [data-screen="feed"]', { timeout: 30000 }).then((n) => n.getAttribute('data-screen'));
        if (at === 'feed') break;
        await N.click(at === 'intro' ? '[data-testid="intro-close"], [data-screen="intro"] [data-testid="place-here"]' : '[data-testid="place-here"]', { timeout: 3000 }).catch(() => null);
        await N.waitForTimeout(100);
      }
      await go(N, '/me'); await need(tid(N, 'me-name-age', 'Dana'), '«Dana» on the page «me» of the new device');
      // the old device: the goodbye, then the same address opened again finds nobody to unlock
      await tid(D, 'move-exit').click({ timeout: SHORT });
      await need(tid(D, 'start'), 'the start after the goodbye on the old device');   // the key is wiped before the start is shown (App.tsx gone)
      await D.goto(base + '/', { waitUntil: 'load' });
      await need(tid(D, 'start'), 'the start for a newcomer on the old device');
      if (await D.locator('[data-screen="unlock"], [data-screen="feed"]').count()) throw new Error('the old device still keeps the identity');
      return 'the new device opens «me» as Dana; the old one, loaded again, shows the start and asks for no PIN';
    });
    await Promise.all([refusals().then(judged).then(moved), left()]);   // Dana, and Clio beside: neither looks at the other's screen
  };

  const lane = (who, body) => body().catch((e) => console.log(`actions: the lane of ${who} stopped: ${String(e.message ?? e).split('\n')[0].slice(0, 300)}`));
  await Promise.all([lane('Alex and Boris', first), lane('Clio and Dana', second)]);
  await browser.close().catch(() => {});
  for (const name of ALL) if (!done.has(name)) line(name, false, 'not reached');
  const good = ALL.filter((name) => done.get(name)).length;
  console.log(`actions: the steps took ${Math.round((Date.now() - born) / 1000)} s with the registrations${BREAK ? `, WALK_BREAK=${BREAK}` : ''}`);
  console.log(`actions: ${good} of ${ALL.length}`);
  process.exit(good === ALL.length ? 0 : 1);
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
