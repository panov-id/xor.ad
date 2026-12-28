// T-083.2: the crowd of the design walk. scripts/app-walk-lost/walk.mjs (`t082`) calls fillCrowd() BEFORE its first frame, so the
// feed, the tables, the likes and the chats are shot with people in them, not with one phrase and one table. Imported from
// /src/app/design-audit/fill.mjs (the :ro mount of app/, as measure.mjs); the data is /src/app/src/design/crowd-plan.json
// (tested by app/src/design/crowdPlan.test.ts in app-unit). Outside app/src: `vite build` and tsconfig never see it.
// Everything goes through the app's own screens in browser contexts of their own, as a person does it (register, the place, a phrase,
// the card's «I'm in», the match's «talk», the chat's line, «new table», a seat at a table): nothing is written into the node's
// database. The order follows scripts/flow/crowd.mjs: register 309, place 353, sayPhrase 439, like 517, makeGame 904, sitAt 957.
import { readFileSync } from 'node:fs';

export const PLAN_PATH = '/src/app/src/design/crowd-plan.json';
export const loadPlan = (path = PLAN_PATH) => JSON.parse(readFileSync(path, 'utf8'));

const PIN = '483915';
const SHORT = 8000;
const LONG = 25000;
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
// each person's own paper code (the identity's keys come from it): Q<nn>ABCDEFGHJKMNP, all signs of the alphabet
const codeOf = (i) => `Q${String(i).padStart(2, '0')}ABCDEFGHJKMNP`;
const head = (text, n = 24) => [...text].slice(0, n).join('');
const msg = (e) => String(e?.message ?? e).split('\n')[0].slice(0, 200);

// a person's page goes to a path of the app the way its own router does, after the PIN pad if the app locked itself (5 idle minutes)
export async function nav(page, path) {
  if (await page.locator('[data-screen="locked"]').count()) {
    for (const d of PIN) await page.click(`[data-testid="pad-${d}"]`, { timeout: SHORT }).catch(() => null);
    await page.waitForTimeout(1800);
  }
  await page.evaluate((u) => { history.pushState({}, '', u); dispatchEvent(new PopStateEvent('popstate', { state: {} })); }, path);
}

async function newPerson(browser, base, plan, i) {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'en-US',
    extraHTTPHeaders: { 'x-origin-token': 'walk-lost-origin-token', 'x-client-ip': `203.0.113.${50 + i}` },   // an address of their own each
  });
  await ctx.addInitScript(([code, alphabet, place]) => {
    try { localStorage.setItem('lang-asked', '1'); } catch {}
    // the place of the walk's other persons (they are neighbours): the place step then is one press of «here»
    try { localStorage.setItem('place.v1', JSON.stringify(place)); } catch {}
    const real = crypto.getRandomValues.bind(crypto); let used = false;
    crypto.getRandomValues = (a) => {
      if (!used && a instanceof Uint8Array && a.length === 16) { used = true; for (let k = 0; k < 16; k++) a[k] = alphabet.indexOf(code[k]); return a; }
      return real(a);
    };
  }, [codeOf(i), ALPHABET, plan.place]);
  const page = await ctx.newPage();
  return { i, ctx, page, who: plan.people[i], code: codeOf(i), errors: [] };
}

// register-1 .. register-3-check, «how it works», the place (scripts/flow/crowd.mjs register + place; walk.mjs register)
async function register(p, base) {
  const pg = p.page;
  await pg.goto(base + '/', { waitUntil: 'load' });
  await pg.click('[data-testid="start"]', { timeout: LONG });
  await pg.waitForSelector('[data-screen="register-1"]', { timeout: SHORT });
  await pg.fill('[data-testid="name"]', p.who.name); await pg.fill('[data-testid="age"]', String(p.who.age)); await pg.check('[data-testid="consent"]');
  await pg.click('[data-testid="next"]'); await pg.waitForSelector('[data-screen="register-2"]', { timeout: SHORT });
  await pg.fill('[data-testid="pin"]', PIN); await pg.waitForSelector('[data-screen="register-2b"]', { timeout: SHORT });
  await pg.fill('[data-testid="pin-again"]', PIN); await pg.waitForSelector('[data-screen="register-3"]', { timeout: 120000 });
  await pg.click('[data-testid="wrote"]'); await pg.waitForSelector('[data-screen="register-3-check"]', { timeout: SHORT });
  const pair = (await pg.locator('[data-testid="paper-groups"]').getAttribute('data-pair')).split(',').map(Number);
  const inputs = pg.locator('[data-testid="paper-groups"] input');
  for (const [k, g] of pair.entries()) await inputs.nth(k).fill(p.code.slice((g - 1) * 4, g * 4));
  await pg.click('[data-testid="confirm"]');
  for (let t = Date.now(); Date.now() - t < LONG;) {
    const at = await pg.waitForSelector('[data-screen="intro"], [data-screen="place"], [data-screen="feed"]', { timeout: LONG }).then((n) => n.getAttribute('data-screen')).catch(() => null);
    if (at === 'intro') await pg.click('[data-testid="intro-close"], [data-screen="intro"] [data-testid="place-here"]', { timeout: 3000 }).catch(() => null);
    else if (at === 'place') await pg.click('[data-testid="place-here"]', { timeout: 3000 }).catch(() => null);
    else break;
    await pg.waitForTimeout(100);
  }
  await pg.waitForSelector('[data-screen="feed"]', { timeout: LONG });
}

// one phrase from the composer; the moderator answers at most two at once («could not read»): a person presses again
async function say(p, text) {
  const pg = p.page;
  await nav(pg, '/write');
  await pg.waitForSelector('[data-screen="composer"]', { timeout: SHORT });
  await pg.fill('[data-testid="text"]', text);
  let status = 0;
  for (let k = 0; k < 4; k++) {
    const sent = pg.waitForResponse((x) => x.request().method() === 'POST' && new URL(x.url()).pathname === '/feed', { timeout: 20000 }).catch(() => null);
    await pg.click('[data-testid="send"]', { timeout: SHORT });
    const r = await sent; if (!r) throw new Error('send pressed, no POST /feed answer');
    status = r.status();
    const busy = status === 422 && /could not read/.test((await r.json().catch(() => ({})))?.error?.message ?? '');
    if (!busy) break;
    await pg.waitForTimeout(1500 + 1000 * k);
  }
  if (status >= 300) throw new Error(`POST /feed ${status}`);
  await pg.waitForSelector('[data-screen="feed"]', { timeout: LONG });
}

// the card of a phrase (found by its words in the feed) -> «I'm in» -> back to the feed. Returns false when the card is not in the feed.
export async function like(pg, text) {
  // the feed is read when its screen mounts: a person who is on the feed already (after their own phrase) has the feed of that moment, so leave it first
  await nav(pg, '/inbox'); await pg.waitForSelector('[data-screen="inbox"]', { timeout: SHORT }).catch(() => null);
  await nav(pg, '/feed');
  await pg.waitForSelector('[data-screen="feed"]', { timeout: SHORT });
  const card = pg.locator('[data-testid="card"]', { hasText: head(text) }).first();
  if (!(await card.waitFor({ timeout: LONG }).then(() => true, () => false))) return false;
  await card.locator('[data-testid="card-open"]').click({ timeout: SHORT });
  await pg.waitForSelector('[data-screen="card"]', { timeout: SHORT });
  await pg.click('[data-screen="card"] [data-testid="like"]', { timeout: SHORT });
  await pg.waitForSelector('[data-testid="like-line"], [data-testid="matched"]', { timeout: LONG });
  await pg.click('[data-screen="card"] [data-testid="back"]', { timeout: 4000 }).catch(() => pg.goBack().catch(() => null));
  await pg.waitForTimeout(400);
  return true;
}

// the walk's own person (the neighbour) presses «I'm in» on `n` phrases of the crowd; returns how many
export async function likeCrowd(pg, plan, n = 3) {
  let done = 0;
  for (const ph of plan.phrases.slice(4, 4 + n + 3)) {
    if (done >= n) break;
    try { if (await like(pg, ph.text)) done++; } catch (e) { console.log(`fill: neighbour like FAIL ${head(ph.text, 20)}: ${msg(e)}`); }
  }
  console.log(`fill: neighbour liked ${done} phrase(s) of the crowd`);
  return done;
}

// a match in the person's inbox -> «talk». `who` ("Name") picks the match by its words, never the first of the list.
export async function agree(p, who = '') {
  const pg = p.page ?? p;
  await nav(pg, '/inbox');
  const open = pg.locator('[data-testid="match"]', who ? { hasText: who } : {}).locator('[data-testid="open-match"]').first();
  await open.waitFor({ timeout: LONG });
  await open.click({ timeout: SHORT });
  await pg.waitForSelector('[data-screen="match"][data-view]', { timeout: SHORT });
  await pg.click('[data-testid="talk"]', { timeout: SHORT });
}
export const STICKER = 'STICKER';
// one line (or one sticker) in the talk with `who` ("Name": the row of the inbox picked by its words)
export async function speak(p, text, who = '') {
  const pg = p.page ?? p;
  let why = '';
  // two tries: a talk row re-drawn under the click (the inbox polls) leaves the click on nothing; a line counts only when the screen shows it
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      await nav(pg, '/inbox');
      await pg.locator('[data-testid="chat"]', who ? { hasText: who } : {}).first().click({ timeout: LONG });
      await pg.waitForSelector('[data-testid="text"]:not([disabled])', { timeout: LONG });
      const lines = pg.locator('[data-testid="mine"], [data-testid="theirs"]');
      const before = await lines.count();
      if (text === STICKER) {
        await pg.click('[data-testid="quick-stickers"]', { timeout: SHORT });
        await pg.locator('[data-testid^="sticker-"]').first().click({ timeout: SHORT });
      } else {
        await pg.fill('[data-testid="text"]', text);
        await pg.click('[data-testid="send"]', { timeout: SHORT });
      }
      for (let t = Date.now(); Date.now() - t < 15000;) {
        // 2 s more: the line is sent and kept before the screen is left (a line still in flight is not held when the talk closes)
        if ((await lines.count()) > before) { await pg.waitForTimeout(2000); return; }
        await pg.waitForTimeout(150);
      }
      why = 'the line is not on the screen';
      break;   // it may be on its way: a second send would make two
    } catch (e) { why = msg(e); await pg.waitForTimeout(1500); }
  }
  throw new Error(why);
}

// T-083.2b: people of the crowd like the phrase of the person who shoots (`me`), `me` likes theirs back, both say «talk», lines go
// both ways: the inbox of the shooter has talks of its own. `meName` is how the crowd sees `me` ("Alex").
export async function meet({ plan, ps, me, myText, meName, crowd }) {
  let made = 0;
  for (const i of crowd) {
    const x = ps[i]; if (!x) continue;
    const who = x.who.name;   // the match chip and the row show the name (the age is in the aria-label)
    try {
      const theirs = plan.phrases.find((ph) => ph.by === i);
      if (!(await like(x.page, myText))) throw new Error('the phrase of the shooter is not in their feed');
      if (!(await like(me, theirs.text))) throw new Error(`${x.who.name}'s phrase is not in the feed of the shooter`);
      await agree(me, who); await agree(x.page, meName);
      await x.page.waitForSelector('[data-testid="chat"]', { timeout: LONG });
      await speak(x.page, plan.meetLines[0], meName);
      await speak(me, plan.meetLines[1], who);
      await speak(x.page, plan.meetLines[2], meName);
      made++;
    } catch (e) { console.log(`fill: meet FAIL ${x.who.name}: ${msg(e)}`); }
  }
  console.log(`fill: meet talks=${made}/${crowd.length}`);
  return made;
}

// «new table»: the game, the set, the name, the seats, «go» (scripts/flow/crowd.mjs makeGame)
async function makeTable(p, t) {
  const pg = p.page;
  await nav(pg, '/tables/new');
  await pg.waitForSelector('[data-screen="new-table"]', { timeout: SHORT });
  await pg.click(`[data-testid="new-table-game-${t.game}"]`, { timeout: SHORT });
  await pg.click('[data-testid="new-table-next"]', { timeout: SHORT });
  await pg.waitForSelector('[data-screen="new-table"][data-step="2"]', { timeout: SHORT });
  await pg.locator('[id^="new-table-set-"]').first().click({ timeout: 3000 }).catch(() => null);
  await pg.fill('[data-testid="new-table-name"]', t.name).catch(() => null);
  for (let k = 0; k < 4 && !(await pg.locator('[data-testid="new-table-go"]').count()); k++) {
    const count = pg.locator('[data-testid="new-table-count"]');
    if (await count.count()) for (let up = 0; up < 6 && (await count.textContent())?.trim() !== String(t.seats); up++) await pg.click('[data-testid="new-table-seats-more"]:not([aria-disabled="true"])', { timeout: 3000 }).catch(() => null);
    await pg.click('[data-testid="new-table-next"]', { timeout: SHORT }); await pg.waitForTimeout(400);
  }
  const made = pg.waitForResponse((r) => r.request().method() === 'POST' && new URL(r.url()).pathname === '/tables', { timeout: 20000 });
  await pg.click('[data-testid="new-table-go"]', { timeout: SHORT });
  const r = await made;
  if (r.status() >= 300) throw new Error(`POST /tables ${r.status()}: ${(await r.text()).slice(0, 120)}`);
  const id = (await r.json().catch(() => ({}))).id;
  if (!id) throw new Error('POST /tables answered with no id');
  return id;
}
async function sit(p, id) {
  const pg = p.page;
  const row = pg.locator(`[data-id="${id}"] [data-testid="table-open"]`);
  let seen = false;
  for (let t = Date.now(); Date.now() - t < 70000 && !seen; ) {
    await nav(pg, '/tables');
    seen = await row.waitFor({ timeout: 5000 }).then(() => true, () => false);
  }
  if (!seen) throw new Error(`table ${id.slice(0, 8)} is not in the list`);
  const seat = pg.waitForResponse((r) => r.request().method() === 'POST' && new URL(r.url()).pathname === `/tables/${id}/seat`, { timeout: 15000 }).catch(() => null);
  await row.click({ timeout: SHORT });
  await pg.waitForSelector('[data-screen="table"]', { timeout: 15000 });
  const r = await seat;
  if (r && r.status() >= 300) throw new Error(`POST seat ${r.status()}`);
  // T-083.5: a seat alone only watches; «ask to play» makes the guest one of the next round's players (startRound, the node)
  const asked = pg.waitForResponse((x) => x.request().method() === 'POST' && new URL(x.url()).pathname === `/tables/${id}/lines`, { timeout: 20000 }).catch(() => null);
  await pg.click('[data-screen="table"] [data-testid="apply"]', { timeout: LONG });
  const a = await asked;
  if (!a || a.status() >= 300) throw new Error(`POST application ${a ? a.status() : 'not answered'}`);
}

// T-083.5: each maker starts the round, so the guests who asked are seated as players. Called right before the tables are shot,
// not inside fillCrowd: unmoved turns lapse (5 min each) and the third pass of a seat makes its player a watcher again.
export async function startTables({ ps, made }) {
  for (const t of made) {
    const pg = ps[t.maker].page;
    try {
      await nav(pg, '/tables');   // leave first: a table already on the screen is not read again by the same path
      await pg.waitForSelector('[data-screen="tables"]', { timeout: SHORT });
      await nav(pg, `/table/${t.id}`);
      const go = pg.locator('[data-testid="guest-start"], [data-testid="start-game"]:not([disabled])').first();
      await go.waitFor({ timeout: LONG });
      const sent = pg.waitForResponse((x) => x.request().method() === 'POST' && new URL(x.url()).pathname === `/tables/${t.id}/proposals`, { timeout: 20000 }).catch(() => null);
      await go.click({ timeout: SHORT });
      const r = await sent;
      if (!r || r.status() >= 300) throw new Error(`POST proposals ${r ? r.status() : 'not answered'}`);
    } catch (e) { console.log(`fill: start FAIL ${t.name}: ${msg(e)}`); }
  }
}

// How many table cards of the list on `pg` say two or more are seated; written to the fill: line.
export async function seatedTables(pg, { people, phrases, tables, likes }) {
  const cards = pg.locator('[data-testid="tables"] [data-testid="table-card"]'), texts = await cards.allInnerTexts();
  const lines = texts.map((t) => t.replace(/\s+/g, ' ').trim());
  const n = (await cards.evaluateAll((l) => l.map((e) => e.querySelectorAll(".rw-tables-dots > i[data-on]").length))).filter((on) => on >= 2).length;   // the dots, not the words: the walk goes in any language
  for (const t of lines) console.log(`fill: table card: ${t}`);
  console.log(`fill: people=${people} phrases=${phrases} tables=${tables} likes=${likes} seated_tables=${n}`);
  return n;
}

// A bounded pool: `n` at a time
async function pool(items, n, fn) {
  const out = []; let at = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    for (; at < items.length;) { const k = at++; out[k] = await fn(items[k], k); }
  }));
  return out;
}

// Fills the node. Returns the counts of what stood (each step counts only what the node and the screens accepted).
export async function fillCrowd({ browser, base, plan = loadPlan() }) {
  const t0 = Date.now();
  const count = { people: 0, phrases: 0, tables: 0, likes: 0, chats: 0, lines: 0 };
  const ps = [];
  // 1. register + place (three at a time)
  await pool(plan.people.map((_, i) => i), 3, async (i) => {
    const p = await newPerson(browser, base, plan, i);
    p.page.on('pageerror', (e) => console.log(`fill: ${p.who.name} pageerror ${String(e).slice(0, 160)}`));
    try { await register(p, base); count.people++; ps[i] = p; console.log(`fill: registered ${p.who.name} (${p.who.age}) ${count.people}/${plan.people.length}`); }
    catch (e) { console.log(`fill: register FAIL ${p.who.name}: ${msg(e)}`); await p.page.screenshot({ path: `/tmp/fill-fail-register-${i}.png` }).catch(() => {}); }
  });
  // 2. phrases, one after another (the moderator is asked two at a time at most)
  const said = new Set();
  for (const [k, ph] of plan.phrases.entries()) {
    const p = ps[ph.by]; if (!p) continue;
    try { await say(p, ph.text); count.phrases++; said.add(k); } catch (e) { console.log(`fill: phrase FAIL #${k} by ${p.who.name}: ${msg(e)}`); }
  }
  console.log(`fill: phrases ${count.phrases}/${plan.phrases.length} in ${Math.round((Date.now() - t0) / 1000)} s`);
  // 3. likes: a card of another person's phrase, «I'm in»
  const liked = new Set();
  for (const l of plan.likes) {
    const p = ps[l.by]; if (!p || !said.has(l.of)) continue;
    try { if (await like(p.page, plan.phrases[l.of].text)) { count.likes++; liked.add(`${l.by}>${plan.phrases[l.of].by}`); } else console.log(`fill: like FAIL ${p.who.name}: the phrase #${l.of} is not in the feed`); }
    catch (e) { console.log(`fill: like FAIL ${p.who.name} #${l.of}: ${msg(e)}`); }
  }
  // 4. chats: both of a mutual pair say «talk», then the lines
  for (const c of plan.chats) {
    const a = ps[c.a], b = ps[c.b];
    if (!a || !b || !liked.has(`${c.a}>${c.b}`) || !liked.has(`${c.b}>${c.a}`)) { console.log(`fill: chat ${c.a}-${c.b} skipped: no mutual like`); continue; }
    try {
      await agree(a); await agree(b);
      await b.page.waitForSelector('[data-testid="chat"]', { timeout: LONG });
      count.chats++;
      for (const ln of c.lines) { await speak(ps[ln.from], ln.text); count.lines++; }
    } catch (e) { console.log(`fill: chat FAIL ${c.a}-${c.b}: ${msg(e)}`); }
  }
  // 5. tables: the maker, then the guests take their seats and ask to play (startTables starts the rounds later)
  const made = [];
  for (const t of plan.tables) {
    const m = ps[t.maker]; if (!m) continue;
    try {
      const id = await makeTable(m, t); count.tables++;
      if (t.guests.length) made.push({ id, maker: t.maker, name: t.name });
      for (const g of t.guests) { if (ps[g]) await sit(ps[g], id).catch((e) => console.log(`fill: seat FAIL ${plan.people[g].name} at ${t.name}: ${msg(e)}`)); }
    } catch (e) { console.log(`fill: table FAIL ${t.name}: ${msg(e)}`); }
  }
  // the contexts stay open: walk.mjs makes the shooter's talks (meet) after its own phrases; browser.close() ends them
  console.log(`fill: people=${count.people} phrases=${count.phrases} tables=${count.tables} likes=${count.likes}`);
  console.log(`fill: chats=${count.chats} lines=${count.lines} in ${Math.round((Date.now() - t0) / 1000)} s`);
  return { ...count, ps, plan, made };
}
