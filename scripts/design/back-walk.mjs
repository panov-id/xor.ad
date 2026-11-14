// Live check of «back» in app/: the feed card (Feed.tsx openCard/closeCard/onPop, App.tsx popstate guard), Me → Move,
// and the away screen (router.ts seatScreen: /me, /away with its until).
// Run by scripts/back-walk.sh (build + preview :4174 + stand dev :5174 in containers, no network out).
// The node is a stub (same routes as scripts/design/measure-app.mjs nodeStub, trimmed to registration + feed).
import { chromium } from "@playwright/test";

const PREVIEW = process.env.PREVIEW_URL ?? "http://localhost:4174";
// The dev server is the stand build (VITE_STAND=1): it reads the grace from sessionStorage "xor-grace-ms" (app/src/vault.ts).
const DEV = process.env.DEV_URL ?? "http://localhost:5174";
// WALK_ONLY=134,135: only those legs (a leg is its comment's number; «135» picks «135–137»). Unset: every leg.
// DEV_LEGS are the legs opened on DEV; scripts/back-walk.sh reads this line to skip the dev server when none is chosen.
const DEV_LEGS = ["3c", "G", "C1", "C2", "C3", "G2", "L9", "L9s"];
const ONLY = (process.env.WALK_ONLY ?? "").split(",").map((x) => x.trim()).filter(Boolean);
const only = (id) => ONLY.length === 0 || ONLY.some((x) => x === id || id.split("–")[0] === x);
{ // DEV_LEGS must be exactly the legs whose body opens on DEV, read from this file, or WALK_ONLY would skip the dev server a leg needs
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL(import.meta.url), "utf8").split("\n");
  const opens = src.map((l, i) => [l.match(/^  if \(only\("([^"]+)"\)\)/)?.[1], i]).filter(([id]) => id);
  const uses = opens.filter(([, i], k) => src.slice(i, opens[k + 1]?.[1] ?? src.length).some((l) => l.includes("base: DEV"))).map(([id]) => id);
  if (uses.sort().join() !== [...DEV_LEGS].sort().join()) { console.log(`back-walk: SPOILED — DEV_LEGS ${DEV_LEGS} but the legs on DEV are ${uses}`); process.exit(2); }
  const bare = src.map((l, i) => (l === "  {" ? i + 1 : 0)).filter(Boolean);
  if (bare.length) { console.log(`back-walk: SPOILED — a leg block without only("<id>") at line ${bare}: WALK_ONLY would not skip it`); process.exit(2); }
  const unknown = ONLY.filter((x) => !opens.some(([id]) => id === x || id.split("–")[0] === x));
  if (unknown.length) { console.log(`back-walk: SPOILED — WALK_ONLY names no leg: ${unknown}`); process.exit(2); }
}
const PIN = "483915";
const NODE_PATH = /^\/(identities|vault|recovery|legal|health|limits|feed|hidden|blocks|report|sessions|away|statements|inbox|likes|matches|tables|chats)(\/|$)/;
const DOCS = ["terms", "privacy", "guidelines"].map((document) => ({ document, revision_date: "2026-01-01", revision_sha256: `sha-${document}`, reaccept: "none" }));
const phrase = (n) => ({ id: `ph-${n}`, text: `Walk phrase number ${n}`, mode: "walk", lang: "en", like_count: n });
const ITEMS = [phrase(1), phrase(2), phrase(3)];

const results = [];
const check = (ok, text) => { results.push({ ok, text }); console.log(`${ok ? "PASS" : "FAIL"} ${text}`); };

// awayIn: seconds from the first profile read to the step away's end (null: no step away).
async function open(browser, { base = PREVIEW, graceMs, awayIn = null, game = null, path = "/" } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: "en-US" });
  if (graceMs !== undefined) await ctx.addInitScript((g) => { sessionStorage.setItem("xor-grace-ms", String(g)); }, graceMs);
  // SHOTS_DIR: always day, as the archive's PNGs (kypros-day); by the sun an evening run shot night
  if (process.env.SHOTS_DIR) await ctx.addInitScript(() => { try { localStorage.setItem("theme-when:sosed", "day"); } catch {} });
  await ctx.addInitScript(() => {
    try { localStorage.setItem("lang-asked", "1"); } catch {}
    // a chosen place, so no wizard place step stands between the paper code and the feed (as measure-app-overlap.mjs)
    try { localStorage.setItem("place.v1", JSON.stringify({ lat: 41.69, lon: 44.8, name: "Sololaki" })); } catch {}
    // registerFull types groups 2 and 4 of this paper code (measure-app.mjs does the same)
    const alphabet = "0123456789ABCDEFGHJKMNPQRSTVWXYZ", want = "K7QM2XWDPE4R9FTE";
    const real = crypto.getRandomValues.bind(crypto); let used = false;
    crypto.getRandomValues = (a) => {
      if (!used && a instanceof Uint8Array && a.length === 16) { used = true; for (let i = 0; i < 16; i++) a[i] = alphabet.indexOf(want[i]); return a; }
      return real(a);
    };
  });
  let share = null, until = null, pinAuth = null;
  const gameMoves = [];   // a talk's game (G): what the board sent to POST /chats/<id>/game/moves
  const said = [];
  await ctx.route("**/*", async (route) => {
    const req = route.request(), u = new URL(req.url());
    if (!["fetch", "xhr"].includes(req.resourceType()) || !NODE_PATH.test(u.pathname)) return route.fallback();
    const key = `${req.method()} ${u.pathname}`;
    const json = (status, body) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (key === "GET /legal/manifest") return json(200, { documents: DOCS });
    if (key === "POST /identities") { share = JSON.parse(req.postData()).share; return json(200, { identity_id: "id-stub", session_id: "sess-stub" }); }
    // like the node (relay/node/src/routes/transfer.ts): the first proof is the PIN's, another one is a miss (409
    // pin_mismatch with attempts left), so L9s sees a refusal; it answered 200 to any PIN before 11.11
    if (key === "POST /vault/share") { const auth = JSON.parse(req.postData() || "{}").auth; if (pinAuth === null) pinAuth = auth; return auth === pinAuth ? json(200, { share }) : json(409, { error: { code: "pin_mismatch", attempts_left: 9 } }); }
    if (key === "POST /vault/pin") { pinAuth = null; return json(200, {}); } // the node keeps only the new PIN's hash: the next share call brings the new proof
    if (key === "GET /feed/density") return json(200, { step: "few" });
    if (key === "GET /feed") return json(200, { items: ITEMS, next: null });
    // the composer (12): a phrase out at once, the node's limits
    if (key === "POST /feed") { said.push(JSON.parse(req.postData())); return json(200, { id: "ph-new" }); }
    if (key === "GET /limits") return json(200, { phrase_length: 128, chat_ciphertext_chars: 8000 });
    // the report (57): taken with a reference, as the node answers it (202)
    if (key === "POST /report") { said.push({ report: JSON.parse(req.postData()) }); return json(202, { id: "rep-1" }); }
    if (key === "GET /identities/me") {
      if (awayIn !== null && until === null) until = Math.floor(Date.now() / 1000) + awayIn;
      return json(200, { identity_id: "id-stub", name: "Alex", ...(until ? { stepped_away_until: until } : {}) });
    }
    if (key === "GET /statements") return json(200, []);
    if (key === "POST /matches/m1/consent") return json(200, { state: "waiting" });
    if (key === "GET /likes") return json(200, { items: [{ kind: "phrase", id: "p1", text: "Who has a ladder?", mode: "alone", like_count: 4, state: "liked", liked_at: 0 }], next: null });
    if (key === "POST /inbox/ticket") return json(503, { error: "unavailable" });   // no live room in the walk: the list is read by GET /inbox
    if (key === "GET /inbox") return json(200, { items: [{ kind: "match", id: "m1", name: "Nino", age: 27, waiting_for_you: false, state: "proposed", phrase: { text: "Backgammon tonight?", mode: "alone" } }, { kind: "chat", id: "c1", name: "Nino", age: 27, state: "open", chat_expires_at: Math.floor(Date.now() / 1000) + 1800 }], events: {} });
    if (key === "GET /tables") return json(200, { items: [{ id: "t1", game: "grid", set: "four", playing: 2, free_seats: 0, watching: 0, like_count: 0 }], next: null, mine: [] });
    if (key === "GET /tables/t1") return json(200, { id: "t1", class: "grid", set: "four", seat: 1, is_playing: true, playing: 2, watching: 0, like_count: 0, lines: [{ seq: 1, id: "l-t1-1", kind: "line", seat: 2, text: "Coffee after the game?", sticker: null, refuses_seat: false, created_at: "2026-11-12T10:00:00Z" }],
      seats: [{ seat: 1, name: "Alex", role: "playing" }, { seat: 2, name: "Nino", role: "playing" }],
      board: { seq: 1, state: { grid: { cells: {}, claim: null, rules: "four" } }, turn: 1, score: {}, expires_at: Math.floor(Date.now() / 1000) + 200, pending: null } });
    if (key === "POST /tables/t1/seat") return json(200, { seat: 1 });
    if (key === "POST /tables/t1/ticket") return json(503, { error: { code: "unavailable" } });
    // t2: a dots table before its first move (screen 160): two players seated, no board yet
    // t10: reversi at the opening on my move (screen 231 «N good moves»); t11: dots on my move (screen 165)
    for (const [id, cls, set, state] of [["t10", "grid", "reversi", { grid: { cells: { d5: { seat: 1, piece: "O" }, e4: { seat: 1, piece: "O" }, d4: { seat: 2, piece: "O" }, e5: { seat: 2, piece: "O" } }, claim: null, rules: "reversi" } }],
      ["t11", "dots", "3x3", { dots: { n: 3, edges: [], boxes: {} } }],
      // t12: hangman, Nikos set the word, I guess (screen 197 «guess a letter»)
      ["t12", "word", "en", { word: { setter: 2, set: "en", alphabet: [..."abcdefghijklmnopqrstuvwxyz"], word: null, mask: "s_a____", guessed: ["s", "a"], misses: 3 } }],
      // t13: dominoes, the line 6:3 3:2, my 6:2 fits both ends (screen 215 «place the 6·2 on either end»)
      ["t13", "free", "double-six", { free: { hands: { "1": ["5:5", "6:2", "4:1"], "2": { count: 5 } }, boneyard: { count: 9 }, line: ["6:3", "3:2"] } }],
      // t14: durak, Nikos attacks with the 9♥, I defend (screen 189 «beat the 9♥ or take»)
      ["t14", "deck", "36", { deck: { kind: "durak", hands: { "1": ["JH", "7C", "6S"], "2": { count: 5 } }, stock: { count: 12 }, trump: "QD", attacker: 2, defender: 1, table: [{ attack: "9H", beat: null }] } }],
      // t15 tavli rolled 5 · 3 (206); t16 battleship shooting (247); t17 poker, 40 to call (257)
      ["t15", "dice", "backgammon", { dice: { rolled: [5, 3], claim: null, board: { points: [-2, 0, 0, 0, 0, 5, 0, 3, 0, 0, 0, -5, 5, 0, 0, 0, -3, 0, -5, 0, 0, 0, 0, 2], bar: [0, 0], off: [0, 0] } } }],
      ["t16", "grid", "battleship", { sea: { phase: "shoot", fleets: { "1": [["a1", "a2"]], "2": { placed: true } }, shots: { "1": {}, "2": {} } } }],
      ["t17", "deck", "poker", { poker: { chips: { "1": 500, "2": 460 }, button: 2, hand: 1, street: "preflop", board: [], holes: { "1": ["KH", "9C"], "2": { count: 2 } }, bets: { "1": 0, "2": 40 }, pot: 60, current: 40, min_raise: 80, folded: [], to_act: 1, last: null } }],
      // t18: hangman, I set the word (screen 199 «7 letters» as typed)
      ["t18", "word", "en", { word: { setter: 1, set: "en", alphabet: [..."abcdefghijklmnopqrstuvwxyz"], word: null, mask: null, guessed: [], misses: 0 } }]]) {
      if (key === `GET /tables/${id}`) return json(200, { id, class: cls, set, seat: 1, is_playing: true, playing: 2, watching: 0, like_count: 0, lines: [],
        seats: [{ seat: 1, name: "Alex", role: "playing" }, { seat: 2, name: "Nikos", role: "playing" }],
        board: { seq: 2, state, turn: 1, score: {}, expires_at: Math.floor(Date.now() / 1000) + 200, pending: null } });
      if (key === `POST /tables/${id}/seat`) return json(200, { seat: 1 });
      if (key === `POST /tables/${id}/ticket`) return json(503, { error: { code: "unavailable" } });
    }
    // t19: my dots table alone (solo is dots or battleship), a watching neighbour applied (screen 107, the guest card)
    if (key === "GET /tables/t19") return json(200, { id: "t19", class: "dots", set: "3x3", seat: 1, is_playing: true, playing: 1, watching: 1, like_count: 0,
      lines: [{ seq: 1, id: "l-t19-1", kind: "application", seat: 2, text: "wants to play", sticker: null, refuses_seat: false, created_at: "2026-11-12T10:00:00Z" }],
      seats: [{ seat: 1, name: "Alex", role: "playing" }, { seat: 2, name: "Nikos", role: "watching" }], board: null });
    if (key === "POST /tables/t19/seat") return json(200, { seat: 1 });
    if (key === "POST /tables/t19/ticket") return json(503, { error: { code: "unavailable" } });
    // t9: durak for four before the first move (screen 184): the seats two by two
    if (key === "GET /tables/t9") return json(200, { id: "t9", class: "deck", set: "36", seat: 1, is_playing: true, playing: 4, watching: 0, like_count: 0, lines: [],
      seats: [{ seat: 1, name: "Alex", role: "playing" }, { seat: 2, name: "Nikos", role: "playing" }, { seat: 3, name: "Maria", role: "playing" }, { seat: 4, name: "Petros", role: "playing" }], board: null });
    if (key === "POST /tables/t9/seat") return json(200, { seat: 1 });
    if (key === "POST /tables/t9/ticket") return json(503, { error: { code: "unavailable" } });
    if (key === "GET /tables/t2") return json(200, { id: "t2", class: "dots", set: "3x3", seat: 1, is_playing: true, playing: 2, watching: 0, like_count: 0, lines: [],
      seats: [{ seat: 1, name: "Alex", role: "playing" }, { seat: 2, name: "Nikos", role: "playing" }], board: null });
    if (key === "POST /tables/t2/seat") return json(200, { seat: 1 });
    if (key === "POST /tables/t2/ticket") return json(503, { error: { code: "unavailable" } });
    // t3: a dots round over (screens 94/95, the result card); t4: the same table seen by a watcher (screen 102, the eye pill)
    const t34 = (id, seat, playing) => ({ id, class: "dots", set: "3x3", seat, is_playing: playing, playing: 2, watching: 1, like_count: 0, lines: [],
      seats: [{ seat: 1, name: "Alex", role: "playing" }, { seat: 2, name: "Nikos", role: "playing" }, ...(playing ? [] : [{ seat, name: "Me", role: "watching" }])],
      board: { seq: 9, state: null, turn: null, over: !playing ? false : true, score: { "1": 3, "2": 1 }, expires_at: Math.floor(Date.now() / 1000) + 200, pending: null } });
    if (key === "POST /tables/t1/lines") { said.push(JSON.parse(req.postData() || "{}")); return json(201, {}); }
    // t5: t1 with 42 s left of the move (screen 100, the last-minute bar)
    if (key === "GET /tables/t5") return json(200, { id: "t5", class: "grid", set: "four", seat: 1, is_playing: true, playing: 2, watching: 0, like_count: 0, lines: [],
      seats: [{ seat: 1, name: "Alex", role: "playing" }, { seat: 2, name: "Nino", role: "playing" }],
      board: { seq: 1, state: { grid: { cells: {}, claim: null, rules: "four" } }, turn: 1, score: {}, expires_at: Math.floor(Date.now() / 1000) + 42, pending: null } });
    // t6: my own four-in-a-row table, nobody across yet (screen 172, the free seat and «Waiting for a neighbour»)
    if (key === "GET /tables/t6") return json(200, { id: "t6", class: "grid", set: "four", seat: 1, is_playing: true, playing: 1, watching: 0, like_count: 0, lines: [],
      seats: [{ seat: 1, name: "Alex", role: "playing" }], board: null });
    // t7: my own dots table, nobody across (screen 104, the puzzle while waiting)
    if (key === "GET /tables/t7") return json(200, { id: "t7", class: "dots", set: "3x3", seat: 1, is_playing: true, playing: 1, watching: 0, like_count: 0, lines: [],
      seats: [{ seat: 1, name: "Alex", role: "playing" }], board: null });
    if (/^(POST|DELETE) \/tables\/t7\//.test(key)) return json(200, { seat: 1 });
    // t8: my own sea table alone (screen 105, the puzzle solved)
    if (key === "GET /tables/t8") return json(200, { id: "t8", class: "grid", set: "battleship", seat: 1, is_playing: true, playing: 1, watching: 0, like_count: 0, lines: [],
      seats: [{ seat: 1, name: "Alex", role: "playing" }], board: null });
    if (/^(POST|DELETE) \/tables\/t8\//.test(key)) return json(200, { seat: 1 });
    if (key === "GET /tables/t3") return json(200, t34("t3", 1, true));
    if (key === "GET /tables/t4") return json(200, t34("t4", 3, false));
    if (/^POST \/tables\/t[3456]\/(seat|ticket)$/.test(key)) return key.endsWith("seat") ? json(200, { seat: key.includes("t3") || key.includes("t6") ? 1 : 3 }) : json(503, { error: { code: "unavailable" } });
    // the chat (C1-C3): the node keeps no wrap and answers no chat room — the pane stands on its row alone.
    // 503, not 404: a ticket's 404 is the chat's end (room.ts), and the walks need it open
    // a talk's game (G): the view the node gives (ChatGames.view), and the move the board sends (ChatGames.move)
    if (game && key === `GET /chats/chat-walk/game`) return json(200, game);
    if (game && key === `POST /chats/chat-walk/game/moves`) { const b = JSON.parse(req.postData() ?? "{}"); gameMoves.push(b); return json(200, { ...game, board: { ...game.board, seq: game.board.seq + 1, turn: 2 } }); }
    if (u.pathname.startsWith("/chats/")) return json(503, { error: "unavailable" });
    if (key === "DELETE /away") { until = null; return route.fulfill({ status: 204 }); }
    if (key === "POST /recovery/confirm") return route.fulfill({ status: 204 });
    if (key === "POST /recovery/reissue") return route.fulfill({ status: 204 });
    if (key === "POST /legal/accept") return json(200, {});
    console.log(`UNEXPECTED ${key}`); return route.abort();
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log(`pageerror: ${e}`));
  await page.goto(base + path, { waitUntil: "load" });
  return { ctx, page, said, gameMoves };
}

async function registerFull(page, { land = "feed" } = {}) {
  await page.click('[data-testid="start"]');
  await page.waitForSelector('[data-screen="register-1"]');
  // the archive's register screens (nd4 enter-register-*): the sixth digit moves on, the repeat creates; «I wrote it down»,
  // then the two groups the screen asks for (data-pair) — the same path as measure-app-overlap.mjs register/fillPaper
  await page.fill('[data-testid="name"]', "Alex"); await page.fill('[data-testid="age"]', "32"); await page.check('[data-testid="consent"]');
  await page.click('[data-testid="next"]'); await page.waitForSelector('[data-screen="register-2"]');
  await page.fill('[data-testid="pin"]', PIN); await page.waitForSelector('[data-screen="register-2b"]');
  await page.fill('[data-testid="pin-again"]', PIN); await page.waitForSelector('[data-screen="register-3"]', { timeout: 90000 });
  await page.click('[data-testid="wrote"]'); await page.waitForSelector('[data-screen="register-3-check"]');
  const code = "K7QM2XWDPE4R9FTE";
  const pair = (await page.locator('[data-testid="paper-groups"]').getAttribute("data-pair")).split(",").map(Number);
  const gi = page.locator('[data-testid="paper-groups"] input');
  for (const [i, g] of pair.entries()) await gi.nth(i).fill(code.slice((g - 1) * 4, g * 4));
  await page.click('[data-testid="confirm"]');
  // a fresh registration may show «how it works» (Intro.tsx) and ask for the place; take whichever comes, no fixed waits,
  // so a short away (awayIn: 8) is still ahead when its screen is reached
  for (let t = Date.now(); Date.now() - t < 20000;) {
    const at = await page.waitForSelector(`[data-screen="intro"], [data-screen="place"], [data-screen="${land}"]`, { timeout: 20000 }).then((n) => n.getAttribute("data-screen")).catch(() => null);
    if (at === "intro" && !globalThis.swipeSeen) {
      // SCREENS_spec 253 «свайпом тоже»: a drag left steps to 2, a drag right back to 1 (Intro.tsx + intro-swipe.ts)
      globalThis.swipeSeen = true;
      const step = () => page.getAttribute('[data-testid="intro-step"]', "data-step").catch(() => null);
      const vp = page.viewportSize(); const y = vp.height / 2;
      const drag = async (x0, x1) => { await page.mouse.move(x0, y); await page.mouse.down(); await page.mouse.move(x1, y, { steps: 5 }); await page.mouse.up(); await page.waitForTimeout(300); };
      const s0 = await step(); await drag(vp.width * 0.8, vp.width * 0.2); const s1 = await step(); await drag(vp.width * 0.2, vp.width * 0.8); const s2 = await step();
      check(s0 === "1" && s1 === "2" && s2 === "1", `wizard swipe: step ${s0} → left ${s1} → right ${s2}`);
    }
    if (at === "intro") await page.click('[data-testid="intro-close"]', { timeout: 3000 }).catch(() => null);   // the screen may leave by itself
    else if (at === "place" && land !== "place") await page.click('[data-testid="place-here"]', { timeout: 3000 }).catch(() => null);   // the screen may leave by itself
    else break;
    await page.waitForTimeout(100);
  }
  await page.waitForSelector(`[data-screen="${land}"]`, { timeout: 20000 }).catch(async () => {
    throw new Error(`registerFull: no ${land} after the paper code; on screen: ${await page.evaluate(() => [...document.querySelectorAll("[data-screen],[data-testid]")].slice(0, 14).map((n) => n.getAttribute("data-screen") ?? n.getAttribute("data-testid")).join(",") + " | " + document.body.innerText.slice(0, 200).replace(/\s+/g, " "))}`);
  });
  if (land === "feed") await page.waitForSelector('[data-testid="cards"] [data-testid="card"]', { timeout: 20000 });
}

const tile = (page, n) => page.locator(`[data-testid="card"][data-id="ph-${n}"] [data-testid="card-open"]`);
const cardOpen = (page) => page.locator('[data-screen="card"]').count();
const onFeed = async (page) => (await page.locator('[data-screen="feed"]').count()) === 1 && new URL(page.url()).pathname === "/feed";
const depth = (page) => page.evaluate(() => history.length);
const state = (page) => page.evaluate(() => JSON.stringify(history.state));
// popstate is async after history.back(), and a slow box (--cpus=2) redraws later than any fixed pause: with the screen the
// next check expects, wait for it (10 s at most) — a screen that never comes still fails that check; without one, 300 ms
const settle = async (page, want) => {
  await page.waitForTimeout(300);
  if (want) await page.waitForSelector(`main[data-screen="${want}"]`, { timeout: 10000 }).catch(() => {});
};

const browser = await chromium.launch();
try {
  // 1. open a card → system Back → the feed, card closed, still /feed
  if (only("1")) {
    const { ctx, page } = await open(browser); await registerFull(page);
    const before = await depth(page);
    await tile(page, 1).click(); await page.waitForSelector('[data-screen="card"][data-id="ph-1"]');
    const pushed = await depth(page);
    await page.goBack(); await settle(page);
    check(pushed === before + 1 && (await cardOpen(page)) === 0 && (await onFeed(page)), `1 open → Back → feed (history ${before}→${pushed}, card ${await cardOpen(page)}, state ${await state(page)})`);
    // 1b. the card's own «back» button does the same and leaves no entry with a card
    await tile(page, 2).click(); await page.waitForSelector('[data-screen="card"][data-id="ph-2"]');
    await page.click('[data-screen="card"] [data-testid="back"]'); await settle(page);
    check((await cardOpen(page)) === 0 && (await onFeed(page)) && !(await state(page)).includes('"card"'), `1b card's back button → feed, state ${await state(page)}`);
    // 1c. two cards in a row (regression of the mount cleanup): A → Back → B → Back → feed
    await tile(page, 1).click(); await page.waitForSelector('[data-screen="card"][data-id="ph-1"]');
    await page.goBack(); await settle(page);
    await tile(page, 3).click(); await page.waitForSelector('[data-screen="card"][data-id="ph-3"]');
    await page.goBack(); await settle(page);
    check((await cardOpen(page)) === 0 && (await onFeed(page)), `1c two cards in a row, each closed by Back → feed (card ${await cardOpen(page)})`);
    await ctx.close();
  }
  // 2. double tap on a tile → one entry; a single Back closes the card
  if (only("2")) {
    const { ctx, page } = await open(browser); await registerFull(page);
    const before = await depth(page);
    // dispatch both clicks in one task: the second lands before React redraws (the race openCard guards)
    await tile(page, 1).evaluate((b) => { b.click(); b.click(); });
    await page.waitForSelector('[data-screen="card"][data-id="ph-1"]');
    const after = await depth(page);
    await page.goBack(); await settle(page);
    check(after === before + 1 && (await cardOpen(page)) === 0 && (await onFeed(page)), `2 double tap → +1 entry (${before}→${after}), one Back closes (card ${await cardOpen(page)})`);
    await ctx.close();
  }
  // 3. reload on an open card → feed without a card; Back opens nothing
  if (only("3")) {
    const { ctx, page } = await open(browser); await registerFull(page);
    await tile(page, 2).click(); await page.waitForSelector('[data-screen="card"][data-id="ph-2"]');
    await page.reload(); await page.waitForSelector('[data-screen="feed"], [data-screen="unlock"]', { timeout: 20000 });
    // inside the 30 s grace the reload lands on the feed; outside it the PIN is asked
    if (await page.locator('[data-screen="unlock"]').count()) {
      check(false, "3 reload asked the PIN (grace missed) — rerun faster or type the PIN here");
    } else {
      await page.waitForSelector('[data-testid="cards"] [data-testid="card"]', { timeout: 20000 });
      const afterReload = await state(page);
      check((await cardOpen(page)) === 0 && !afterReload.includes('"card"'), `3a reload on a card → feed, no card, state ${afterReload}`);
      await page.goBack(); await settle(page);
      check((await cardOpen(page)) === 0, `3b Back after the reload opens no card (url ${new URL(page.url()).pathname}, state ${await state(page)})`);
    }
    await ctx.close();
  }
  // 3c. reload on an open card OUTSIDE the grace (stand: 1.5 s) → the PIN → the feed; Back opens no old card
  if (only("3c")) {
    const { ctx, page } = await open(browser, { base: DEV, graceMs: 1500 }); await registerFull(page);
    await tile(page, 2).click(); await page.waitForSelector('[data-screen="card"][data-id="ph-2"]');
    const onCard = await state(page);
    await page.waitForTimeout(2500);   // past the stand's 1.5 s grace
    await page.reload(); await page.waitForSelector('[data-screen="feed"], [data-screen="unlock"]', { timeout: 20000 });
    const asked = (await page.locator('[data-screen="unlock"]').count()) === 1;
    const atUnlock = await state(page);
    check(asked, `3c-1 reload past the grace asks the PIN (state on the card ${onCard}, at unlock ${atUnlock})`);
    if (asked) {
      for (const d of PIN) await page.click(`[data-testid="pad-${d}"]`);   // the sixth digit asks the node (Unlock.tsx)
      await page.waitForSelector('[data-screen="feed"]', { timeout: 20000 });
      await page.waitForSelector('[data-testid="cards"] [data-testid="card"]', { timeout: 20000 });
      const afterPin = await state(page);
      check((await cardOpen(page)) === 0 && !afterPin.includes('"card"'), `3c-2 after the PIN: feed, no card, state ${afterPin}`);
      await page.goBack(); await settle(page);
      check((await cardOpen(page)) === 0, `3c-3 Back after the PIN opens no old card (url ${new URL(page.url()).pathname}, state ${await state(page)}, card ${await cardOpen(page)})`);
    }
    await ctx.close();
  }
  // 7. right after the registration, Back from the feed: the gates behind (/ , /register) must not draw the splash over a seated identity
  if (only("7")) {
    const { ctx, page } = await open(browser); await registerFull(page);
    await page.goBack(); await settle(page);
    const at = await page.locator("main[data-screen]").first().getAttribute("data-screen").catch(() => "(none)");
    check(at !== "splash" && at !== "register", `7 Back from the feed after the registration draws no gate (screen ${at}, url ${new URL(page.url()).pathname}, state ${await state(page)})`);
    await ctx.close();
  }
  // 7b. Back pressed again and again after the registration: never a gate drawn while the page is still the app's
  if (only("7b")) {
    const { ctx, page } = await open(browser); await registerFull(page);
    const seen = [];
    for (let n = 1; n <= 4; n++) {
      const r = await page.goBack({ timeout: 3000 }).catch(() => "none");
      await settle(page);
      const url = page.url();
      const at = url.startsWith("http://localhost") ? await page.locator("main[data-screen]").first().getAttribute("data-screen").catch(() => "(none)") : "(left the app)";
      seen.push(`${n}:${at}@${url.startsWith("http://localhost") ? new URL(url).pathname : url}${r === null ? " (no entry)" : ""}`);
    }
    check(!seen.some((x) => /:(splash|register)@/.test(x)), `7b four Backs after the registration draw no gate (${seen.join(", ")})`);
    await ctx.close();
  }
  // G. a talk's game: the table's board in the chat (chat-game.tsx GameBoard → boards.tsx Board); a move goes to ChatGames.move,
  // POST /chats/<id>/game/moves with the board's seq — four in a row by a column, backgammon by «move made»
  if (only("G")) for (const [name, view, tap, expect] of [
    ["four", { class: "grid", set: "four", your_seat: 1, pending: null, board: { seq: 9, state: { grid: { cells: { d1: { seat: 2, piece: "O" } }, claim: null, rules: "four" } }, turn: 1, score: {}, expires_at: null } },
      '[data-testid="four-col-f"]', { seq: 9, move: { column: "f" } }],
    ["backgammon", { class: "dice", set: "backgammon", your_seat: 1, pending: null, board: { seq: 4, state: { dice: { rolled: [5, 3], claim: null, board: { points: [-2, 0, 0, 0, 0, 5, 0, 3, 0, 0, 0, -5, 5, 0, 0, 0, -3, 0, -5, 0, 0, 0, 0, 2], bar: [0, 0], off: [0, 0] } } }, turn: 1, score: {}, expires_at: null } },
      '[data-testid="moved"]', "steps"],   // a step picked on the board first (below), then «move made» sends {move:[{from,to}]}
    ["dots", { class: "dots", set: "4x4", your_seat: 1, pending: null, board: { seq: 3, state: { dots: { n: 4, edges: [], boxes: {} } }, turn: 1, score: {}, expires_at: null } },
      '[data-testid="edge-h:0:0"]', { seq: 3, move: { edge: "h:0:0" } }],
    ["hangman", { class: "word", set: "en", your_seat: 1, pending: null, board: { seq: 5, state: { word: { setter: 2, set: "en", alphabet: [..."abcdefghijklmnopqrstuvwxyz"], word: null, mask: "ka__", guessed: ["k", "a"], misses: 0 } }, turn: 1, score: {}, expires_at: null } },
      '[data-testid="key-r"]', { seq: 5, move: { letter: "r" } }],
    ["reversi", { class: "grid", set: "reversi", your_seat: 1, pending: null, board: { seq: 2, state: { grid: { cells: { d5: { seat: 1, piece: "O" }, e4: { seat: 1, piece: "O" }, d4: { seat: 2, piece: "O" }, e5: { seat: 2, piece: "O" } }, claim: null, rules: "reversi" } }, turn: 1, score: {}, expires_at: null } },
      '[data-testid="cell-c4"]', { seq: 2, move: { to: "c4" } }],
    ["dominoes", { class: "free", set: "double-six", your_seat: 1, pending: null, board: { seq: 6, state: { free: { hands: { "1": ["0:6"], "2": { count: 5 } }, boneyard: { count: 4 }, line: ["6:3"] } }, turn: 1, score: {}, expires_at: null } },
      '[data-testid="hand-bone"]', { seq: 6, move: { play: "0:6", end: "left" } }],
  ]) {
    const ROW = { kind: "chat", id: "chat-walk", me: "me", key_epoch: 1, rekey_requested: false,
      peer: { key_epoch: 1, identity_id: "peer", identity_public_key: "pk" }, name: "Nino", age: 27, state: "open",
      chat_expires_at: Math.floor(Date.now() / 1000) + 3600, my_span: 60 };
    const { ctx, page, gameMoves } = await open(browser, { base: DEV, game: view }); await registerFull(page);
    await page.evaluate((row) => globalThis.xor.openChat(row), ROW); await page.waitForSelector('[data-screen="chat"]', { timeout: 15000 });
    await page.click('[data-testid="quick-game"]');
    const board = await page.locator(tap).waitFor({ timeout: 15000 }).then(() => true, () => false);
    const live = board && await page.locator(tap).isEnabled();   // a board without a move (out of turn, or none passed) is shut: said, not hung on
    if (live && expect === "steps") {   // backgammon: pick a point holding my men, then an empty one; the step joins the move
      for (const g of await page.locator('[data-testid^="bg-point-"][data-men]').all()) { await g.click(); if (await page.locator('[data-from]').count()) break; }
      await page.locator('[data-testid^="bg-point-"]:not([data-men])').first().click();
    }
    if (live) await page.click(tap);
    for (let k = 0; k < 40 && gameMoves.length === 0; k++) await page.waitForTimeout(100);
    const sentOk = expect === "steps" ? gameMoves[0]?.seq === 4 && Array.isArray(gameMoves[0]?.move?.move) && gameMoves[0].move.move.length === 1 && "from" in gameMoves[0].move.move[0] && "to" in gameMoves[0].move.move[0] : JSON.stringify(gameMoves[0]) === JSON.stringify(expect);
    check(live && sentOk, `G ${name} in a talk: the table's board stands in the game (${board ? (live ? "open" : "shut") : "absent"}), its move goes to ChatGames.move (${JSON.stringify(gameMoves[0] ?? null)})`);
    await ctx.close();
  }
  // C1. a chat over the feed (App.tsx openChat pushes i + 1; its row rides in the entry): C1a Back → the feed, address too;
  // C1b the chat's own back is the same; C1c Forward onto the chat entry opens it again from the row the entry keeps.
  if (only("C1")) {
    const ROW = { kind: "chat", id: "chat-walk", me: "me", key_epoch: 1, rekey_requested: false,
      peer: { key_epoch: 1, identity_id: "peer", identity_public_key: "pk" }, name: "Nino", age: 27, state: "open",
      chat_expires_at: Math.floor(Date.now() / 1000) + 3600, my_span: 60 };
    const { ctx, page } = await open(browser, { base: DEV }); await registerFull(page);
    const openIt = async () => { await page.evaluate((row) => globalThis.xor.openChat(row), ROW); await page.waitForSelector('[data-screen="chat"]', { timeout: 15000 }); };
    await openIt();
    check(new URL(page.url()).pathname === "/chat", `C1 the chat opens at /chat (url ${new URL(page.url()).pathname}, state ${await state(page)})`);
    await page.goBack(); await settle(page, "feed");
    let at = await page.locator("main[data-screen]").first().getAttribute("data-screen");
    check(at === "feed" && new URL(page.url()).pathname === "/feed", `C1a chat → Back lands on the feed (screen ${at}, url ${new URL(page.url()).pathname})`);
    await page.goForward(); await settle(page, "chat");
    at = await page.locator("main[data-screen]").first().getAttribute("data-screen");
    check(at === "chat" && (await page.locator('main[data-screen="chat"] [role="heading"][aria-level="1"]').first().textContent({ timeout: 5000 }).catch(() => null)) === "Nino, 27", `C1c Forward onto the chat entry opens it from its row (screen ${at}, url ${new URL(page.url()).pathname}, head ${await page.locator('main[data-screen="chat"] [role="heading"]').first().textContent().catch(() => null)})`);
    await page.click('[data-testid="chat-back"]'); await settle(page, "feed");
    at = await page.locator("main[data-screen]").first().getAttribute("data-screen");
    check(at === "feed" && new URL(page.url()).pathname === "/feed", `C1b the chat's own back lands on the feed (screen ${at}, url ${new URL(page.url()).pathname})`);
    await ctx.close();
  }
  // C2. the chat's «…» sheet rides its own entry (Chat.tsx openMenu): C2a Back closes it and leaves the chat open;
  // C2b the shade closes it the same way, no entry left behind; C2c «End the talk» asks once more, «Cancel» returns to the rows.
  if (only("C2")) {
    const ROW = { kind: "chat", id: "chat-menu", me: "me", key_epoch: 1, rekey_requested: false,
      peer: { key_epoch: 1, identity_id: "peer", identity_public_key: "pk" }, name: "Nino", age: 27, state: "open",
      chat_expires_at: Math.floor(Date.now() / 1000) + 3600, my_span: 60 };
    const { ctx, page } = await open(browser, { base: DEV }); await registerFull(page);
    await page.evaluate((row) => globalThis.xor.openChat(row), ROW); await page.waitForSelector('[data-screen="chat"]', { timeout: 15000 });
    const depth = () => page.evaluate(() => history.length);
    const before = await depth();
    await page.click('[data-testid="chat-more"]'); await page.waitForSelector('[data-testid="chat-menu"]');
    await page.goBack(); await settle(page, "chat");
    let menus = await page.locator('[data-testid="chat-menu"]').count();
    let at = await page.locator("main[data-screen]").first().getAttribute("data-screen");
    check(menus === 0 && at === "chat" && new URL(page.url()).pathname === "/chat", `C2a Back closes the «…» sheet, the chat stays (sheets ${menus}, screen ${at}, url ${new URL(page.url()).pathname})`);
    await page.click('[data-testid="chat-more"]'); await page.waitForSelector('[data-testid="chat-menu"]');
    await page.click('[data-testid="menu-close"]', { position: { x: 20, y: 20 } }); await settle(page);
    menus = await page.locator('[data-testid="chat-menu"]').count();
    const sheetLeft = await page.evaluate(() => history.state?.sheet ?? null);
    check(menus === 0 && sheetLeft === null, `C2b the shade closes it and leaves no sheet entry (sheets ${menus}, state.sheet ${sheetLeft}, history ${before}→${await depth()})`);
    await page.click('[data-testid="chat-more"]'); await page.waitForSelector('[data-testid="chat-menu"]');
    await page.click('[data-testid="end"]');
    const asks = await page.locator('[data-testid="end-confirm"]').count();
    await page.click('[data-testid="menu-cancel"]');
    const rows = await page.locator('[data-testid="end"]').count();
    check(asks === 1 && rows === 1, `C2c «End the talk» asks once more and «Cancel» returns to the rows (confirm ${asks}, rows ${rows})`);
    await ctx.close();
  }
  // C3. an ended chat (the row says so): the tombstone, no field, no «…»; its back is the feed
  if (only("C3")) {
    const ROW = { kind: "chat", id: "chat-ended", me: "me", key_epoch: 1, rekey_requested: false,
      peer: { key_epoch: 1, identity_id: "peer", identity_public_key: "pk" }, name: "Nino", age: 27, state: "ended",
      chat_expires_at: Math.floor(Date.now() / 1000), my_span: 60 };
    const { ctx, page } = await open(browser, { base: DEV }); await registerFull(page);
    await page.evaluate((row) => globalThis.xor.openChat(row), ROW); await page.waitForSelector('[data-testid="tombstone"]', { timeout: 15000 });
    const field = await page.locator('[data-testid="text"], [data-testid="chat-more"]').count();
    await page.click('[data-testid="chat-back"]'); await settle(page, "feed");
    const at = await page.locator("main[data-screen]").first().getAttribute("data-screen");
    check(field === 0 && at === "feed", `C3 an ended chat shows the tombstone without a field or «…», and its back is the feed (field/more ${field}, screen ${at})`);
    await ctx.close();
  }
  // G2. the game chip (w3_chat «Backgammon?»): the game takes the lines' place and the chips', with no game yet it
  // offers one; «Hide the game» gives the lines back
  if (only("G2")) {
    const ROW = { kind: "chat", id: "chat-game", me: "me", key_epoch: 1, rekey_requested: false,
      peer: { key_epoch: 1, identity_id: "peer", identity_public_key: "pk" }, name: "Nino", age: 27, state: "open",
      chat_expires_at: Math.floor(Date.now() / 1000) + 3600, my_span: 60 };
    const { ctx, page } = await open(browser, { base: DEV }); await registerFull(page);
    await page.evaluate((row) => globalThis.xor.openChat(row), ROW); await page.waitForSelector('[data-screen="chat"]', { timeout: 15000 });
    await page.click('[data-testid="quick-game"]'); await page.waitForSelector('[data-testid="chat-game"]');
    const open_ = { chips: await page.locator(".k-ch-quick").count(), lines: await page.locator('[data-testid="lines"]').count(), propose: await page.locator('[data-testid="game-propose"]').count() };
    await page.click('[data-testid="game-hide"]'); await settle(page);
    const shut = { game: await page.locator('[data-testid="chat-game"]').count(), lines: await page.locator('[data-testid="lines"]').count(), chips: await page.locator(".k-ch-quick").count() };
    check(open_.propose === 1 && shut.game === 0 && shut.lines === 1 && shut.chips === 1,
      `G2 the game chip opens the game over the lines, «Hide the game» gives them back (open ${JSON.stringify(open_)}, hidden ${JSON.stringify(shut)})`);
    await ctx.close();
  }
  // 12. the feed's «say it» opens the composer at /write over the feed: 12a Back → the feed; 12b its own back the same;
  // 12c a phrase said goes to the node with the feed's circle and lands on the feed
  if (only("12")) {
    const { ctx, page, said } = await open(browser); await registerFull(page);
    const at = async () => [await page.locator("main[data-screen]").first().getAttribute("data-screen"), new URL(page.url()).pathname];
    await page.click('[data-testid="write"]'); await page.waitForSelector('[data-screen="composer"]');
    const opened = await at();
    await page.goBack(); await settle(page, "feed");
    const a = await at();
    check(opened.join() === "composer,/write" && a.join() === "feed,/feed", `12a «say it» opens /write, Back lands on the feed (${opened} → ${a})`);
    await page.click('[data-testid="write"]'); await page.waitForSelector('[data-screen="composer"]');
    await page.click('[data-testid="composer-back"]'); await settle(page, "feed");
    const b = await at();
    check(b.join() === "feed,/feed", `12b the composer's own back lands on the feed (${b})`);
    await page.click('[data-testid="write"]'); await page.waitForSelector('[data-screen="composer"]');
    await page.fill('[data-testid="text"]', "Backgammon in the yard tonight?");
    await page.click('[data-testid="send"]'); await page.waitForSelector('[data-screen="feed"]', { timeout: 15000 }).catch(() => null);
    const c = await at();
    check(c.join() === "feed,/feed" && said.length === 1 && said[0].text === "Backgammon in the yard tonight?" && said[0].area_radius === 1000 && said[0].mode === "alone",
      `12c a phrase said goes out (${JSON.stringify(said[0] ?? null)}) and lands on the feed (${c})`);
    await ctx.close();
  }
  // 4. Me → Move → Back: Me again, not the feed (App.tsx toMove pushes i: 1; popstate → seatScreen("/me"))
  if (only("4")) {
    const { ctx, page } = await open(browser); await registerFull(page);
    await page.click('[data-testid="tab-me"]'); await page.waitForSelector('[data-screen="me"]');
    await page.click('[data-testid="me-hub-security"]'); await page.waitForSelector('[data-testid="me-move"]');
    await page.click('[data-testid="me-move"]'); await page.waitForSelector('[data-screen="departure"]');
    // screen 138 departure-1: the archive's head and the three rows of what the move does
    const head138 = await page.locator('[data-testid="move-head"]').allTextContents();
    const rows138 = await page.locator('[data-testid^="move-row-"]').allTextContents();
    check(head138.length === 1 && head138[0].startsWith("Move sosed") && rows138.join(" | ") === "Talkscome along | Keyssafety codes stay | This deviceforgets you",
      `138 departure head «${head138.join()}», rows «${rows138.join(" | ")}»`);
    await page.goBack(); await settle(page, "me-hub-security");
    const at = await page.locator("main[data-screen]").first().getAttribute("data-screen");
    check(at === "me-hub-security" && new URL(page.url()).pathname === "/me/hub-security", `4 Me → Security → Move → Back lands on Security (screen ${at}, url ${new URL(page.url()).pathname}, state ${await state(page)})`);
    await ctx.close();
  }
  // L9. Idle on the feed past the stand's idle time: the lock screen (nd4 09 `locked`, Locked.tsx), the PIN opens it again;
  // SHOTS_DIR set: shot at 390/820/1440 as locked-<width>.png for scripts/design/nd4-compare.py
  if (only("L9")) {
    // the idle wait is read once when the clock starts (App.tsx watchIdle): set it after the feed, reload inside the grace
    const { ctx, page } = await open(browser, { base: DEV }); await registerFull(page);
    await page.evaluate(() => sessionStorage.setItem("xor-idle-ms", "3000"));
    await page.reload(); await page.waitForSelector('[data-screen="feed"], [data-screen="unlock"]', { timeout: 20000 }).catch(() => null);
    // a reload of a fresh page asks the PIN (measured 11.11: url /feed, screen unlock); the clock starts once seated again
    if (await page.locator('[data-screen="unlock"]').count()) for (const d of PIN) await page.click(`[data-testid="pad-${d}"]`);
    const locked = await page.waitForSelector('[data-screen="locked"]', { timeout: 20000 }).then(() => true).catch(() => false);
    const paper = locked ? await page.locator('[data-testid="lock-restore"]').isVisible() : null;
    if (locked && process.env.SHOTS_DIR) {
      for (const width of [390, 820, 1440]) {
        await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 });
        await page.waitForTimeout(1500); await page.screenshot({ path: `${process.env.SHOTS_DIR}/locked-${width}.png` });
      }
      await page.setViewportSize({ width: 390, height: 844 });
    }
    if (locked) for (const d of PIN) await page.click(`[data-testid="pad-${d}"]`);
    const open9 = locked && await page.waitForSelector('[data-screen="locked"]', { state: "detached", timeout: 20000 }).then(() => true).catch(() => false);
    const at9 = locked ? "locked" : await page.locator("main[data-screen]").first().getAttribute("data-screen").catch(() => null);
    check(locked && paper === false && open9, `L9 idle locks (${locked}, on screen ${at9}, url ${new URL(page.url()).pathname}, idle ${await page.evaluate(() => sessionStorage.getItem("xor-idle-ms"))}),no paper-code key seen (${paper}), the PIN opens it (${open9})`);
    await ctx.close();
  }
  // L9s. The lock screen refuses a wrong PIN: the dots row takes the archive's kshake (Locked.tsx shake), the right PIN
  // then opens it (GOALS §7 session 1, 11.11); SHOTS_DIR set: locked-shake-<width>.png inside the shake
  if (only("L9s")) {
    const { ctx, page } = await open(browser, { base: DEV }); await registerFull(page);
    await page.evaluate(() => sessionStorage.setItem("xor-idle-ms", "3000"));
    await page.reload(); await page.waitForSelector('[data-screen="feed"], [data-screen="unlock"]', { timeout: 20000 }).catch(() => null);
    if (await page.locator('[data-screen="unlock"]').count()) for (const d of PIN) await page.click(`[data-testid="pad-${d}"]`);
    const locked = await page.waitForSelector('[data-screen="locked"]', { timeout: 20000 }).then(() => true).catch(() => false);
    const vault = []; page.on("response", (r) => { if (r.url().includes("/vault")) vault.push(`${r.request().method()} ${new URL(r.url()).pathname} ${r.status()}`); });
    page.on("requestfailed", (r) => { if (r.url().includes("/vault")) vault.push(`FAILED ${new URL(r.url()).pathname} ${r.failure()?.errorText}`); });
    const wrong = PIN.slice(0, -1) + (PIN.at(-1) === "0" ? "1" : "0");
    const shots = [];
    let shook = false, said = null;
    for (const width of process.env.SHOTS_DIR ? [390, 820, 1440] : [390]) {
      if (!locked) break;
      await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 });
      await page.waitForTimeout(1500);
      for (const d of wrong) await page.click(`[data-testid="pad-${d}"]`);
      const row = await page.waitForSelector('[data-screen="locked"] .kshake', { timeout: 25000 }).then(() => true).catch(() => false);
      shook = shook || row;
      said = await page.locator('[data-screen="locked"]').first().innerText().then((t) => t.replace(/\s+/g, " ").slice(0, 160)).catch(() => null);
      // kshake waits 1 s and runs .45 s: the shot lands inside it
      if (row && process.env.SHOTS_DIR) { await page.waitForTimeout(1150); const path = `${process.env.SHOTS_DIR}/locked-shake-${width}.png`; await page.screenshot({ path }); shots.push(path); }
      await page.waitForSelector('[data-screen="locked"] .kshake', { state: "detached", timeout: 5000 }).catch(() => null);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    if (locked) for (const d of PIN) await page.click(`[data-testid="pad-${d}"]`);
    const opened = locked && await page.waitForSelector('[data-screen="locked"]', { state: "detached", timeout: 20000 }).then(() => true).catch(() => false);
    check(locked && shook && opened, `L9s a wrong PIN shakes the dots (locked ${locked}, kshake ${shook}, line «${said}», shots ${shots.length}, vault ${vault.join("; ")}), the right PIN opens (${opened})`);
    await ctx.close();
  }
  // 57. A card → «…» → Report (nd4 notice, generated from the archive): send stays closed until a reason and the good-faith
  // tick; the node gets the reason's words and bona_fide, and «sent» (58) comes; SHOTS_DIR set: notice-<width>.png
  if (only("57")) {
    const { ctx, page, said } = await open(browser); await registerFull(page);
    await tile(page, 1).click(); await page.waitForSelector('[data-screen="card"][data-id="ph-1"]');
    await page.click('[data-screen="card"] [data-testid="more-menu"]'); await page.click('[data-testid="notice"]');
    const form = await page.waitForSelector('[data-panel="notice"]', { timeout: 10000 }).then(() => true).catch(() => false);
    const shut = form && await page.locator('[data-testid="notice-send"]').isDisabled();
    if (form && process.env.SHOTS_DIR) {
      for (const width of [390, 820, 1440]) {
        await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 });
        await page.waitForTimeout(1500); await page.screenshot({ path: `${process.env.SHOTS_DIR}/notice-${width}.png` });
      }
      await page.setViewportSize({ width: 390, height: 844 });
    }
    if (form) { await page.click('[data-testid="notice-rude"]'); await page.click('[data-testid="notice-bona"]'); await page.click('[data-testid="notice-send"]'); }
    const sent = form && await page.waitForSelector('text=rep-1', { timeout: 10000 }).then(() => true).catch(() => false);
    const rep = said.find((x) => x.report)?.report;
    check(form && shut && sent && rep?.bona_fide === true && /hateful|ненавист/.test(rep?.reason_text ?? ""),
      `57 the report opens (${form}), send shut before a reason and the tick (${shut}), sent with its reference (${sent}), the node got ${JSON.stringify(rep)}`);
    await ctx.close();
  }
  // 87. Tables → a table → «…»: the archive's sheet (nd4 table-more): the app's items as tiles, «Leave» tinted;
  // SHOTS_DIR set: table-more-<width>.png for nd4-compare.py
  if (only("87")) {
    const { ctx, page } = await open(browser); await registerFull(page);
    await page.click('[data-testid="tab-tables"]'); await page.waitForSelector('[data-screen="tables"]');
    await page.locator('[data-testid="table-open"]').first().click(); await settle(page, "table");
    await page.locator('[data-testid="table-more"]').first().click();
    const sheet = await page.waitForSelector('[data-testid="table-menu"]', { timeout: 10000 }).then(() => true).catch(() => false);
    const tiles = sheet ? await page.locator('[data-testid="table-menu"] [role="button"]').count() : 0;
    const tinted = sheet && await page.locator('[data-testid="table-stand"][data-danger]').count() === 1;
    if (sheet && process.env.SHOTS_DIR) {
      for (const width of [390, 820, 1440]) {
        await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 });
        await page.waitForTimeout(1500); await page.screenshot({ path: `${process.env.SHOTS_DIR}/table-more-${width}.png` });
      }
    }
    check(sheet && tiles >= 1 && tinted, `87 the table's «…» opens the archive sheet (${sheet}), tiles ${tiles}, «Leave» tinted (${tinted})`);
    await ctx.close();
  }
  // 147. Me → Security → «Start over»: the archive's head and rows (nd4 reset): three rows of what goes, the paper code tinted,
  // the prompt over the PIN; SHOTS_DIR set: reset-<width>.png for nd4-compare.py
  if (only("147")) {
    const { ctx, page } = await open(browser); await registerFull(page);
    await page.click('[data-testid="tab-me"]'); await page.waitForSelector('[data-screen="me"]');
    await page.click('[data-testid="me-hub-security"]'); await page.locator('[data-testid="me-reset"]').first().click();
    const head = await page.waitForSelector('[data-screen="reset"] [data-testid="reset-warning"]', { timeout: 10000 }).then(() => true).catch(() => false);
    const rows = head ? await page.locator('[data-testid="reset-warning"] div.rise').count() : 0;
    const tinted = head && await page.locator('[data-testid="reset-code"] span').first().evaluate((e) => getComputedStyle(e).color) !== await page.locator('[data-testid="reset-warning"] div.rise span').first().evaluate((e) => getComputedStyle(e).color);
    const pin = head && await page.locator('[data-testid="reset-pin"]').count() === 1;
    if (head && process.env.SHOTS_DIR) {
      for (const width of [390, 820, 1440]) {
        await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 });
        await page.waitForTimeout(1500); await page.screenshot({ path: `${process.env.SHOTS_DIR}/reset-${width}.png` });
      }
    }
    check(head && rows === 3 && tinted && pin, `147 «Start over» shows the archive head (${head}), rows ${rows}, the paper code tinted (${tinted}), the PIN (${pin})`);
    await ctx.close();
  }
  // 1. The splash (nd4 splash-lang): the name card, the share button, the links, the language and «Continue»;
  // SHOTS_DIR set: splash-lang-<width>.png for nd4-compare.py
  if (only("1")) {
    const { ctx, page } = await open(browser);
    const shown = await page.waitForSelector('[data-screen="splash"] [data-testid="start"]', { timeout: 10000 }).then(() => true).catch(() => false);
    const parts = shown ? await page.locator('[data-testid="splash-share"], [data-testid="splash-terms"], [data-testid="splash-privacy"], [data-testid="lang-open"]').count() : 0;
    if (shown && process.env.SHOTS_DIR) {
      for (const width of [390, 820, 1440]) {
        await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 });
        await page.waitForTimeout(2500); await page.screenshot({ path: `${process.env.SHOTS_DIR}/splash-lang-${width}.png` });
      }
    }
    // owner 12.11 «переходы … анимацию»: the base screen enters with the archive's rise (shell.css .layer-base > [data-screen])
    const enter = await page.evaluate(() => { const el = document.querySelector('[data-screen="splash"]'); return el ? { name: getComputedStyle(el).animationName, parent: el.parentElement?.className ?? "" } : null; });
    check(enter?.name === "rise", `1 the splash enters with «${enter?.name}» (parent «${enter?.parent}»)`);
    check(shown && parts === 4, `1 the splash (${shown}), share, terms, privacy and language (${parts} of 4)`);
    await ctx.close();
  }
  // 10. Splash → «Start» → «Paper code» under the form → the archive's restore (nd4 enter-restore): «Continue» shut, a paste lays the code over the four
  // boxes, «Continue» opens at sixteen; SHOTS_DIR set: restore-<width>.png for nd4-compare.py (two groups typed, as the archive)
  if (only("10")) {
    const { ctx, page } = await open(browser);
    await page.click('[data-testid="start"]'); await page.waitForSelector('[data-screen="register-1"]');
    await page.locator('[data-testid="restore"]').first().click();
    const shown = await page.waitForSelector('[data-screen="restore"] [data-testid="restore-code"]', { timeout: 10000 }).then(() => true).catch(() => false);
    const fields = shown ? await page.locator('[data-testid^="restore-group-"]').count() : 0;
    const shut = shown && await page.locator('[data-testid="restore-go"]').getAttribute("aria-disabled") === "true";
    if (shown) await page.locator('[data-testid="restore-group-1"]').fill("K7QMR2XD9H");
    const laid = shown ? await page.locator('[data-testid="restore-group-2"]').inputValue() : "";
    if (shown && process.env.SHOTS_DIR) {
      for (const width of [390, 820, 1440]) {
        await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 });
        await page.waitForTimeout(1500); await page.screenshot({ path: `${process.env.SHOTS_DIR}/restore-${width}.png` });
      }
      await page.setViewportSize({ width: 390, height: 844 });
    }
    if (shown) await page.locator('[data-testid="restore-group-3"]').fill("9HJKPQRS");
    const open16 = shown && await page.locator('[data-testid="restore-go"]').getAttribute("aria-disabled") === null;
    check(shown && fields === 4 && shut && laid === "R2XD" && open16,
      `10 the paper code screen (${shown}), fields ${fields}, Continue shut first (${shut}), a paste runs on (group 2 «${laid}»), open at sixteen (${open16})`);
    await ctx.close();
  }
  // 30. A place QR (`/location#p=…&s=…`, depth/core/place_qr.ts) opened before registering: after the paper code the feed comes
  // with the archive's sheet over it (nd4 place-qr-ask): «Not now» and «Switch»; Switch waits for the place's name, then closes
  // the sheet. SHOTS_DIR set: place-qr-<width>.png for nd4-compare.py
  if (only("30")) {
    const hash = "#p=3860.3025&s=3";   // qrLink("https://x", { lat: 34.6786, lon: 33.0413 }, 3) of depth/core/place_qr.ts
    const { ctx, page } = await open(browser, { path: "/location" + hash });
    await registerFull(page);
    const shown = await page.waitForSelector('[data-testid="place-qr-ask"]', { timeout: 15000 }).then(() => true).catch(() => false);
    const both = shown && await page.locator('[data-testid="place-qr-later"]').isVisible() && await page.locator('[data-testid="place-qr-yes"]').isVisible();
    const named = shown && await page.waitForFunction(() => !document.querySelector('[data-testid="place-qr-yes"]')?.hasAttribute("disabled"), null, { timeout: 15000 }).then(() => true).catch(() => false);
    if (shown && process.env.SHOTS_DIR) {
      for (const width of [390, 820, 1440]) {
        await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 });
        await page.waitForTimeout(1500); await page.screenshot({ path: `${process.env.SHOTS_DIR}/place-qr-${width}.png` });
      }
      await page.setViewportSize({ width: 390, height: 844 });
    }
    if (named) await page.click('[data-testid="place-qr-yes"]');
    const gone = named && await page.waitForSelector('[data-testid="place-qr-ask"]', { state: "detached", timeout: 10000 }).then(() => true).catch(() => false);
    check(shown && both && named && gone, `30 a place QR asks over the feed (${shown}), Not now and Switch (${both}), Switch opens once named (${named}), Switch closes it (${gone})`);
    await ctx.close();
  }
  // 160. A table before its first move (nd4 table-start, generated from the archive): the seats, «Rules» → the short rules
  // (161) → «Full rules» (162) → back → back lands on the table again; SHOTS_DIR set: table-start-, rules-short-, rules-full-<width>.png
  if (only("160")) {
    const { ctx, page } = await open(browser); await registerFull(page);
    await page.evaluate(() => { history.pushState({}, "", "/table/t2"); dispatchEvent(new PopStateEvent("popstate", { state: {} })); });
    const shots = async (name) => { if (!process.env.SHOTS_DIR) return;
      for (const width of [390, 820, 1440]) {
        await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 });
        await page.waitForTimeout(1500); await page.screenshot({ path: `${process.env.SHOTS_DIR}/${name}-${width}.png` });
      }
      await page.setViewportSize({ width: 390, height: 844 }); };
    const start = await page.waitForSelector('[data-testid="table-start"]', { timeout: 15000 }).then(() => true).catch(() => false);
    const seats = start ? await page.locator('[data-testid="table-start"] [data-testid="start-head"] + div > div').count() : 0;
    if (!start) { const scr = await page.evaluate(() => [location.pathname, [...document.querySelectorAll("[data-screen]")].map((n) => n.getAttribute("data-screen")).join(",")]);
      console.log(`  160: not on table-start — at ${scr[0]}, screens ${scr[1]}`); if (process.env.SHOTS_DIR) await page.screenshot({ path: `${process.env.SHOTS_DIR}/table-start-miss.png` }); }
    if (start) await shots("table-start");
    if (start) await page.click('[data-testid="start-rules"]');
    const short = start && await page.waitForSelector('[data-testid="rules-short"][data-game="dots"]', { timeout: 10000 }).then(() => true).catch(() => false);
    if (short) { await shots("rules-short"); await page.click('[data-testid="rules-more"]'); }
    const full = short && await page.waitForSelector('[data-testid="rules-full"][data-game="dots"]', { timeout: 10000 }).then(() => true).catch(() => false);
    if (full) { await shots("rules-full"); await page.click('[data-testid="rules-back"]'); }
    const backShort = full && await page.waitForSelector('[data-testid="rules-short"]', { timeout: 10000 }).then(() => true).catch(() => false);
    if (backShort) await page.click('[data-testid="rules-back"]');
    const backTable = backShort && await page.waitForSelector('[data-testid="table-start"]', { timeout: 10000 }).then(() => true).catch(() => false);
    // the tablet: the start screen (dots-start-tablet.html) sits beside the archive's rail too (review 13.11: only the game render had it)
    await page.setViewportSize({ width: 820, height: 1180 }); await page.waitForTimeout(800);
    const startRail = await page.locator('main[data-screen="table"] .nd-nav-tablet').first().boundingBox().catch(() => null);
    await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(500);
    check(!!startRail && startRail.width > 40 && startRail.x < 40, `820 the table's start screen has the archive's rail (${startRail ? `${Math.round(startRail.x)}+${Math.round(startRail.width)}` : "none"})`);
    check(start && seats === 2 && short && full && backShort && backTable, `160 a table before its first move (${start}, seats ${seats} of 2), Rules → short (${short}) → full (${full}) → back (${backShort}) → back to the table (${backTable})`);
    await ctx.close();
  }
  // 94/102. A round over shows the archive's result card (game-over.gen.tsx), a watcher the eye pill (game-watch.gen.tsx), and
  // neither shows the other's (GOALS §7 session 2); SHOTS_DIR set: game-over-, game-watch-<width>.png
  if (only("94")) {
    const { ctx, page, said } = await open(browser); await registerFull(page);
    const go = async (id) => { await page.evaluate((t) => { history.pushState({}, "", `/table/${t}`); dispatchEvent(new PopStateEvent("popstate", { state: {} })); }, id);
      await page.waitForSelector('[data-testid="table-board"]', { timeout: 15000 }).catch(() => null); await page.waitForTimeout(800); };
    const shots = async (name) => { if (!process.env.SHOTS_DIR) return;
      for (const width of [390, 820, 1440]) {
        await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 });
        await page.waitForTimeout(1500); await page.screenshot({ path: `${process.env.SHOTS_DIR}/${name}-${width}.png` });
      }
      await page.setViewportSize({ width: 390, height: 844 }); };
    await go("t3");
    const over = await page.locator('[data-testid="over-banner"]').count(), overWatch = await page.locator('[data-testid="watching"]').count();
    const overText = await page.locator('[data-testid="over-banner"]').first().innerText().then((t) => t.replace(/\s+/g, " ")).catch(() => null);
    if (over) await shots("game-over");
    await go("t4");
    const watch = await page.locator('[data-testid="watching"]').count(), watchOver = await page.locator('[data-testid="over-banner"]').count();
    if (watch) await shots("game-watch");
    // screen 89: on t1 it is seat 1's move — the left chip is the accent one (145deg, game-seat-on), the right one light (155deg); colours follow the theme
    await go("t1");
    // the tablet (kypros-tablet.html): the table sits beside the archive's rail, as every game screen of the archive at 820 does
    await page.setViewportSize({ width: 820, height: 1180 }); await page.waitForTimeout(800);
    const railBox = await page.locator('main[data-screen="table"] .nd-nav-tablet').first().boundingBox().catch(() => null);
    const boardLeft = await page.locator('[data-testid="table-board"]').first().boundingBox().then((b) => b?.x ?? -1).catch(() => -1);
    await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(500);
    check(!!railBox && railBox.width > 40 && railBox.x < 40 && boardLeft >= (railBox?.x ?? 0) + (railBox?.width ?? 0),
      `820 the table has the archive's rail on the left (rail ${railBox ? `${Math.round(railBox.x)}+${Math.round(railBox.width)}` : "none"}, board from ${Math.round(boardLeft)})`);
    // spec 574: Nino's line floats over the board with the archive's chatfloat; the eye «Show messages on the board» hides it
    const fl = await page.evaluate(() => { const el = document.querySelector('[data-testid="talk-float"]'); return el ? { text: el.textContent, anim: getComputedStyle(el).animationName } : null; });
    await page.click('[data-testid="talk-float-eye"]').catch(() => null);
    const flHidden = await page.locator('[data-testid="talk-float"]').count() === 0;
    await page.click('[data-testid="talk-float-eye"]').catch(() => null);
    check(fl?.text === "Nino Coffee after the game?" && fl?.anim === "chatfloat" && flHidden, `574 a line floats over the board («${fl?.text}», ${fl?.anim}), the eye hides it (${flHidden})`);
    // after 574: the floating line lives a few seconds, the confirm's waits before it let it fade (red 13.11)
    // 093 give-up confirm at the tablet (png/tablet-kypros-day/093): beside the rail too (review 13.11: SureMove kept the phone bar)
    await page.setViewportSize({ width: 820, height: 1180 }); await page.waitForTimeout(500);
    await page.click('[data-testid="table-more"]').catch(() => null);
    await page.click('[data-testid="resign"]', { timeout: 5000 }).catch(() => null);
    // measured once the screen settled: a box taken mid-transition read 44+74 (13.11)
    const sureRail = await page.waitForSelector('main[data-screen="table-giveup-confirm"] .nd-nav-tablet', { timeout: 5000 })
      .then(async (h) => { await page.waitForTimeout(1500); return h.boundingBox(); }).catch(() => null);
    await page.click('#sure-cancel, [data-testid="sure-cancel"]', { timeout: 3000 }).catch(() => null);
    await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(500);
    check(!!sureRail && sureRail.width > 40 && sureRail.x < 40, `820 the give-up confirm has the archive's rail (${sureRail ? `${Math.round(sureRail.x)}+${Math.round(sureRail.width)}` : "none"})`);
    const bgOf = (sel) => page.locator(sel).first().evaluate((e) => getComputedStyle(e).backgroundImage).catch(() => "");
    const [onBg, offBg] = [await bgOf('[data-testid="face-left"]'), await bgOf('[data-testid="face-right"]')];
    if (process.env.SHOTS_DIR) await shots("game-seats");
    check(/^linear-gradient\(145deg/.test(onBg) && /^linear-gradient\(155deg/.test(offBg), `89 the chip on the move is the accent one (left «${onBg.slice(0, 60)}», right «${offBg.slice(0, 60)}»)`);
    // screen 101: «…» → «stickers» opens the archive's sheet; a sticker is sent and the sheet closes
    await page.click('[data-testid="table-more"]'); await page.click('[data-testid="menu-stickers"]');
    const sheetUp = await page.waitForSelector('[data-testid="table-board"] [data-testid="stickers"]', { timeout: 5000 }).then(() => 1).catch(() => 0);
    if (sheetUp) await shots("game-stickers");
    const first = await page.locator('[data-testid="table-board"] [data-testid^="sticker-"]').first().getAttribute("data-testid").catch(() => null);
    if (first) await page.click(`[data-testid="table-board"] [data-testid="${first}"]`);
    await page.waitForTimeout(800);
    const sheetGone = await page.locator('[data-testid="table-board"] [data-testid="stickers"]').count() === 0;
    check(sheetUp === 1 && !!first && said.some((l) => l.kind === "sticker" && `sticker-${l.sticker}` === first) && sheetGone,
      `101 the sticker sheet opens, sends «${first}» (${JSON.stringify(said)}), closes (${sheetGone})`);
    // screen 88: below desk «Open talk» on the board opens the archive's talk sheet; a line typed there reaches the node
    // (POST /tables/t1/lines in said), «back to the game» closes it; at 1440 the talk is the right column and the button is gone
    await page.click('[data-testid="talk-open"]');
    const talkUp = await page.waitForSelector('[data-testid="talk-sheet"]', { timeout: 5000 }).then(() => 1).catch(() => 0);
    if (talkUp) { await page.fill('[data-testid="talk-input"]', "Coffee later?"); await page.click('[data-testid="talk-send"]'); await page.waitForTimeout(800); }
    const talkSaid = said.some((l) => l.kind === "line" && l.text === "Coffee later?");
    if (talkUp && process.env.SHOTS_DIR) for (const width of [390, 820]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1180 }); await page.waitForTimeout(1500);
      await page.screenshot({ path: `${process.env.SHOTS_DIR}/game-talk-${width}.png` });
    }
    await page.setViewportSize({ width: 390, height: 844 });
    if (talkUp) await page.click('[data-testid="talk-close"]');
    const talkGone = await page.locator('[data-testid="talk-sheet"]').count() === 0;
    await page.setViewportSize({ width: 1440, height: 900 }); await page.waitForTimeout(1000);
    const openAtDesk = await page.locator('[data-testid="talk-open"]').count();
    await page.setViewportSize({ width: 390, height: 844 });
    check(talkUp === 1 && talkSaid && talkGone && openAtDesk === 0,
      `88 the talk sheet opens (${talkUp}), a line reaches the node (${talkSaid}), «back to the game» closes it (${talkGone}), no button at 1440 (${openAtDesk})`);
    // screen 172: on my table alone the other chip is «free seat» and the row says «Waiting for a neighbour» with the game;
    // a table with two players (t1, just walked) has neither
    const freeT1 = await page.locator('[data-testid="seat-free"]').count(), waitT1 = await page.locator('[data-testid="table-waiting"]').count();
    await go("t6");
    const free = await page.locator('[data-testid="seat-free"]').count();
    const seen172 = free ? "" : ` — on screen: «${(await page.locator("main").first().innerText().catch(() => "")).replace(/\s+/g, " ").slice(0, 160)}»`;
    const waitRow = await page.locator("main").first().innerText().then((t) => t.replace(/\s+/g, " ")).catch(() => null);
    const readyOff = await page.locator('[data-testid="table-start"] [aria-disabled="true"], [data-testid="table-start"] button[disabled]').count();
    if (free) await shots("game-wait");
    check(freeT1 === 0 && waitT1 === 0 && free === 1 && /Waiting for a neighbour/.test(waitRow ?? "") && !/All seats taken/.test(waitRow ?? "") && readyOff > 0,
      `172 my table alone shows the free seat (${free}) and «${(waitRow ?? "").slice(0, 120)}», Ready off (${readyOff}); a full table neither (${freeT1}, ${waitT1})${seen172}`);
    // screen 104: on my dots table alone «a puzzle meanwhile» opens the archive's pill and the puzzle head
    await go("t7");
    const soloBtn = await page.locator('[data-testid="solo-open"]').count();
    if (soloBtn) await page.locator('[data-testid="solo-open"]').first().click();
    await page.waitForTimeout(300);
    const pill = await page.locator('[data-testid="solo-pill"]').first().innerText().then((t) => t.replace(/\s+/g, " ")).catch(() => null);
    const shead = await page.locator('[data-testid="solo-head"]').first().innerText().then((t) => t.replace(/\s+/g, " ")).catch(() => null);
    if (pill) await shots("table-solo");
    check(soloBtn > 0 && /Waiting for a neighbour .*1 seated/.test(pill ?? "") && /puzzle · dots/.test(shead ?? ""), `104 the puzzle on my table alone (open ${soloBtn}): pill «${pill}», head «${shead}»`);
    // screen 105: the sea puzzle shot through is solved — the same head says so, «next» stays
    await go("t8");
    if (await page.locator('[data-testid="solo-open"]').count()) await page.locator('[data-testid="solo-open"]').first().click();
    for (let i = 0; i < 36; i++) {
      if (await page.locator('[data-testid="solo"][data-over]').count()) break;
      await page.locator(`[data-testid="solo-cell-${i}"]`).click().catch(() => {});
    }
    const overAt = await page.locator('[data-testid="solo"]').first().getAttribute("data-over").catch(() => null);
    const head105 = await page.locator('[data-testid="solo-done"]').first().innerText().then((t) => t.replace(/\s+/g, " ")).catch(() => null);
    const next105 = await page.locator('[data-testid="solo-next"]').count();
    if (overAt) await shots("table-solo-over");
    check(overAt === "solved" && /puzzle · sea battle/.test(head105 ?? "") && next105 === 1, `105 the sea puzzle solved (${overAt}): the archive's banner (solo-done) «${head105}», next ${next105}`);
    // screen 167: under my result card the three rows — rematch, keep talking (phone), other tables
    await go("t3");
    const rows167 = await page.locator('[data-testid^="over-"]').evaluateAll((els) => els.map((e) => e.getAttribute("data-testid")));
    if (rows167.length) await shots("dots-summary");
    check(["over-banner", "over-rematch", "over-talk", "over-tables"].every((id) => rows167.includes(id)), `167 the rows under my result: ${rows167.join(", ")}`);
    // screen 184: four players before the first move sit two by two
    await go("t9");
    const cols184 = await page.locator('[data-testid="table-start"]').evaluate((el) => { const g = [...el.querySelectorAll("div")].find((d) => getComputedStyle(d).display === "grid"); return g ? [g.children.length, getComputedStyle(g).gridTemplateColumns.split(" ").length] : [0, 0]; }).catch(() => [0, 0]);
    if (cols184[0]) await shots("durak-start");
    const at184 = cols184[0] ? "" : ` on «${(await page.locator("main").first().innerText().catch(() => "")).replace(/\s+/g, " ").slice(0, 120)}»`;
    check(cols184[0] === 4 && cols184[1] === 2, `184 four seats in two columns (seats ${cols184[0]}, columns ${cols184[1]})${at184}`);
    // screens 165/239: t1 is four in a row on my move: the other chip carries the rule of the move
    await go("t1");
    const hint239 = await page.locator('[data-testid="move-hint"]').allTextContents();
    if (hint239.length) await shots("four-turn");
    check(hint239.length === 1 && hint239[0] === "drop in a column", `239 the rule of the move under the other chip: «${hint239.join(", ")}»`);
    // screen 231: reversi at the opening — the other chip counts my four moves (c4, d3, e6, f5)
    await go("t10");
    const hint231 = await page.locator('[data-testid="move-hint"]').allTextContents();
    if (hint231.length) await shots("reversi-turn");
    check(hint231.length === 1 && hint231[0] === "4 good moves", `231 the count of my moves under the other chip: «${hint231.join(", ")}»`);
    // screen 165: dots on my move — the rule «close a box to move again»
    await go("t11");
    const hint165 = await page.locator('[data-testid="move-hint"]').allTextContents();
    if (hint165.length) await shots("dots-turn");
    check(hint165.length === 1 && hint165[0] === "close a box to move again", `165 the rule of the move under the other chip: «${hint165.join(", ")}»`);
    // screen 197: hangman, I guess the other's word — «guess a letter»
    await go("t12");
    const hint197 = await page.locator('[data-testid="move-hint"]').allTextContents();
    if (hint197.length) await shots("hangman-turn");
    check(hint197.length === 1 && hint197[0] === "guess a letter", `197 the rule of the move under the other chip: «${hint197.join(", ")}»`);
    // screen 215: dominoes, my 6·2 fits both ends of the line
    await go("t13");
    const hint215 = await page.locator('[data-testid="move-hint"]').allTextContents();
    if (hint215.length) await shots("dominoes-turn");
    check(hint215.length === 1 && hint215[0] === "place the 6·2 on either end", `215 the bone for either end under the other chip: «${hint215.join(", ")}»`);
    // screen 189: durak, I defend — «beat the 9♥ or take»
    await go("t14");
    const hint189 = await page.locator('[data-testid="move-hint"]').allTextContents();
    if (hint189.length) await shots("durak-turn");
    check(hint189.length === 1 && hint189[0] === "beat the 9♥ or take", `189 the card to beat under the other chip: «${hint189.join(", ")}»`);
    // screens 206 tavli, 247 battleship, 257 poker: the line of the move on my move
    for (const [id, want, shot] of [["t15", "you rolled 5 · 3", "tavli-turn"], ["t16", "your shot", "battleship-turn"], ["t17", "call 40 or raise", "poker-turn"]]) {
      await go(id);
      const got = await page.locator('[data-testid="move-hint"]').allTextContents();
      if (got.length) await shots(shot);
      check(got.length === 1 && got[0] === want, `${{ t15: 206, t16: 247, t17: 257 }[id]} the line of the move under the other chip: «${got.join(", ")}»`);
    }
    // screen 107: a neighbour asks to join my solo table — the archive's card with «Not now» and «Play»
    await go("t19");
    const card107 = await page.locator('[data-testid="solo-guest"]').count();
    const keys107 = await page.locator('[data-testid="guest-refuse"], [data-testid="guest-start"]').allTextContents();
    if (card107) await shots("solo-guest");
    check(card107 === 1 && keys107.join(" · ") === "Not now · Play", `107 the guest card ${card107}, keys «${keys107.join(" · ")}»`);
    // screen 259: poker raise — «½ pot · pot · all in» under the slider; «pot» on a pot of 60 sets 60
    await go("t17");
    await page.locator('[data-testid="raise-open"]').click().catch(() => {});
    const presets259 = await page.locator('[data-testid^="raise-"][data-testid$="half"], [data-testid="raise-pot"], [data-testid="raise-all"]').allTextContents();
    await page.locator('[data-testid="raise-pot"]').click().catch(() => {});
    const value259 = await page.locator('[data-testid="raise-value"]').textContent().catch(() => null);
    if (presets259.length) await shots("poker-raise");
    check(presets259.join(" · ") === "½ pot · pot · all in" && value259 === "80", `259 the raise presets «${presets259.join(" · ")}», «pot» sets ${value259}`);
    // screen 199: hangman, I set the word — the count of letters as I type
    await go("t18");
    await page.locator('[data-testid="word-input"]').fill("seaside").catch(() => {});
    const count199 = await page.locator('[data-testid="word-count"]').allTextContents();
    if (count199.length) await shots("hangman-word");
    const set199 = await page.locator('[data-testid="hangman-set"]').innerText().then((t) => t.replace(/\s+/g, " ")).catch(() => "");
    const gallows199 = await page.locator('[data-testid="gallows"]').count();
    check(count199.length === 1 && count199[0] === "7 letters" && /Think of a word/.test(set199) && /One word, 4–12 letters, no names/.test(set199) && gallows199 === 0,
      `199 the archive's set screen: «${set199}», count «${count199.join(", ")}», gallows ${gallows199}`);
    // screen 100: t5 is in its last minute — the bar shows; t1 (200 s) has none
    const barT1 = await page.locator('[data-testid="last-minute"]').count();
    await go("t5");
    const bar = await page.locator('[data-testid="last-minute"]').first().innerText().then((t) => t.replace(/\s+/g, " ")).catch(() => null);
    if (bar) await shots("game-timer");
    check(barT1 === 0 && /^0:[34]\d of 1 min$/.test(bar ?? ""), `100 the last-minute bar only in the last minute (t1 ${barT1}, t5 «${bar}»)`);
    check(over === 1 && overWatch === 0 && /Alex · Nikos/.test(overText ?? "") && watch === 1 && watchOver === 0,
      `94/102 a round over shows the result card (${over}, «${overText}», pill ${overWatch}), a watcher the eye pill (${watch}, card ${watchOver})`);
    await ctx.close();
  }
  // 48. Feed → the place line → the radius sheet (nd4 radius, generated from the archive): a circle per radius, a pick closes it
  // with the circle lit next time; SHOTS_DIR set: radius-<width>.png for nd4-compare.py
  if (only("48")) {
    const { ctx, page } = await open(browser); await registerFull(page);
    await page.click('[data-testid="radius-open"]');
    const sheet = await page.waitForSelector('[data-testid="radius-sheet"]', { timeout: 10000 }).then(() => true).catch(() => false);
    const circles = sheet ? await page.locator('[data-testid="radius-sheet"] [data-testid^="radius-"][aria-pressed]').count() : 0;
    if (sheet && process.env.SHOTS_DIR) {
      for (const width of [390, 820, 1440]) {
        await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 });
        await page.waitForTimeout(1500); await page.screenshot({ path: `${process.env.SHOTS_DIR}/radius-${width}.png` });
      }
      await page.setViewportSize({ width: 390, height: 844 });
    }
    if (sheet) await page.click('[data-testid="radius-3000"]');
    const closed = sheet && await page.waitForSelector('[data-testid="radius-sheet"]', { state: "detached", timeout: 10000 }).then(() => true).catch(() => false);
    if (closed) await page.click('[data-testid="radius-open"]');
    const lit = closed && await page.locator('[data-testid="radius-3000"]').getAttribute("aria-pressed").catch(() => null);
    check(sheet && circles === 5 && closed && lit === "true", `48 the radius sheet opens (${sheet}) with 5 circles (${circles}), a pick closes it (${closed}) and is lit next time (${lit})`);
    await ctx.close();
  }
  // 134. Me → Security → Change PIN (nd4 me-change-pin): one PIN at a time on the pad, the sixth digit of the repeat saves;
  // the node gets the old PIN's proof and the new one (POST /vault/pin), Me comes back
  if (only("134")) {
    const { ctx, page } = await open(browser); await registerFull(page);
    const sent = []; page.on("request", (r) => { if (r.method() === "POST" && new URL(r.url()).pathname === "/vault/pin") sent.push(r.url()); });
    await page.click('[data-testid="tab-me"]'); await page.waitForSelector('[data-screen="me"]');
    // SHOTS_DIR set: 131 me-security and 134 change-pin at 390/820/1440 as <archive id>-<width>.png for nd4-compare.py
    const shot = async (id) => {
      if (!process.env.SHOTS_DIR) return;
      const was = page.viewportSize() ?? { width: 390, height: 844 };
      try { for (const width of [390, 820, 1440]) {
        await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 });
        await page.waitForTimeout(1500); await page.screenshot({ path: `${process.env.SHOTS_DIR}/${id}-${width}.png` });
      } } finally { await page.setViewportSize(was); }
    };
    await page.click('[data-testid="me-hub-security"]'); await page.waitForSelector('[data-testid="me-pin"]'); await shot("me-security");
    await page.click('[data-testid="me-pin"]');
    await page.waitForSelector('[data-screen="change-pin"]'); await shot("change-pin");
    const steps = [];
    for (const [id, pin] of [["pin-current", PIN], ["pin-next", "620417"], ["pin-again", "620417"]]) {
      await page.waitForSelector(`[data-testid="${id}"]`, { timeout: 5000 }).catch(() => null);
      steps.push(await page.locator('[data-testid="pin-step"]').textContent().catch(() => null));
      for (const d of pin) await page.click(`[data-testid="pad-${d}"]`);
    }
    // saved, the page goes back to its parent, the Security hub (Me.tsx done → meParent)
    const back = await page.waitForSelector('[data-screen="me-hub-security"]', { timeout: 20000 }).then(() => true).catch(() => false);
    check(new Set(steps).size === 3 && sent.length === 1 && back,
      `134 the pad types the current, the new, the repeat (steps ${JSON.stringify(steps)}), one POST /vault/pin (${sent.length}), Security again (${back})`);
    if (process.env.SHOTS_DIR) { const { existsSync } = await import("node:fs");
      const want = ["me-security", "change-pin"].flatMap((id) => [390, 820, 1440].map((w) => `${id}-${w}.png`));
      const have = want.filter((f) => existsSync(`${process.env.SHOTS_DIR}/${f}`));
      check(have.length === 6, `131/134 shots: ${have.length} of 6 in SHOTS_DIR`); }
    await ctx.close();
  }
  // 135–137. Me → Security → New paper code (nd4 me-reissue-1..3): the current code in the four boxes, the new one shown,
  // groups 2 and 4 typed back; «Check» is the one call to the node (POST /recovery/reissue), the Security hub comes back
  if (only("135–137")) {
    const { ctx, page } = await open(browser); await registerFull(page);
    const sent = []; page.on("request", (r) => { if (r.method() === "POST" && new URL(r.url()).pathname === "/recovery/reissue") sent.push(r.url()); });
    await page.click('[data-testid="tab-me"]'); await page.waitForSelector('[data-screen="me"]');
    await page.click('[data-testid="me-hub-security"]'); await page.click('[data-testid="me-reissue"]');
    const seen = [];
    const asked = [0, 0];
    // SHOTS_DIR set: each step is shot at 390/820/1440 as <id>-<width>.png for scripts/design/nd4-compare.py
    const shoot = async (id) => {
      if (!process.env.SHOTS_DIR) return;
      const was = page.viewportSize() ?? { width: 390, height: 844 };
      try { for (const width of [390, 820, 1440]) {
        await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 });
        await page.waitForTimeout(1500); await page.screenshot({ path: `${process.env.SHOTS_DIR}/${id}-${width}.png` });
      } } finally { await page.setViewportSize(was); }
    };
    await page.waitForSelector('[data-screen="reissue-1"]'); seen.push("reissue-1"); await shoot("reissue-1");
    await page.fill('[data-testid="reissue-current"]', "K7QM2XWDPE4R9FTE"); await page.click('[data-testid="reissue-next"]');
    const two = await page.waitForSelector('[data-screen="reissue-2"]', { timeout: 15000 }).catch(() => null); if (two) seen.push("reissue-2");
    const code = two ? ((await page.locator('[data-testid="reissue-code"]').textContent()) ?? "").trim().split(/\s+/) : [];
    if (two) { await shoot("reissue-2"); await page.click('[data-testid="reissue-wrote"]'); }
    const three = await page.waitForSelector('[data-screen="reissue-3"]', { timeout: 5000 }).catch(() => null); if (three) { seen.push("reissue-3"); await shoot("reissue-3"); }
    if (three) {
      // the pair is random (pickPlaces): its numbers are read off the fields' labels, «Group 3» → code[2]
      for (const [i, id] of ["reissue-group-1", "reissue-group-2"].entries()) {
        const n = Number(((await page.getAttribute(`[data-testid="${id}"]`, "aria-label")) ?? "").match(/\d/)?.[0] ?? 0);
        asked[i] = n; await page.fill(`[data-testid="${id}"]`, code[n - 1] ?? "");
      }
      await page.click('[data-testid="reissue-confirm"]');
    }
    const back = await page.waitForSelector('[data-screen="me-hub-security"]', { timeout: 20000 }).then(() => true).catch(() => false);
    check(seen.length === 3 && code.length === 4 && asked[0] >= 1 && asked[1] >= 1 && asked[0] !== asked[1] && sent.length === 1 && back,
      `135-137 the current code, the new one (${code.length} groups), groups ${asked[0]} and ${asked[1]} back (screens ${seen}), one POST /recovery/reissue (${sent.length}), Security again (${back})`);
    if (process.env.SHOTS_DIR) {
      const { existsSync } = await import("node:fs");
      const want = seen.flatMap((id) => [390, 820, 1440].map((w) => `${id}-${w}.png`));
      const have = want.filter((f) => existsSync(`${process.env.SHOTS_DIR}/${f}`));
      check(want.length === 9 && have.length === 9, `135-137 shots: ${have.length} of 9 (${want.length} wanted) in SHOTS_DIR`);
    }
    await ctx.close();
  }
  // 8. the talks tab (App.tsx tab: replaces the entry, as Me): /inbox, and Back from it draws no gate over the seat
  if (only("8")) {
    const { ctx, page } = await open(browser); await registerFull(page);
    await page.click('[data-testid="tab-chats"]'); await page.waitForSelector('[data-screen="inbox"]');
    await page.locator('[data-testid="chat"]').first().waitFor({ timeout: 10000 });
    check(new URL(page.url()).pathname === "/inbox", `8a the talks tab opens the inbox at ${new URL(page.url()).pathname}, state ${await state(page)}`);
    await page.goBack({ timeout: 3000 }).catch(() => null); await settle(page);
    const url = page.url();
    const at = url.startsWith("http://localhost") ? await page.locator("main[data-screen]").first().getAttribute("data-screen").catch(() => "(none)") : "(left the app)";
    check(at !== "splash" && at !== "register", `8b Back from the inbox draws no gate (screen ${at}, url ${url.startsWith("http://localhost") ? new URL(url).pathname : url})`);
    await ctx.close();
  }
  // 9. the feed's menu → what I am in on → Back: the feed again (owner 04.11: likes open from the feed's menu only)
  if (only("9")) {
    const { ctx, page } = await open(browser); await registerFull(page);
    await page.waitForSelector('[data-screen="feed"]');
    await page.click('[data-testid="feed-more"]'); await page.click('[data-testid="menu-likes"]'); await page.waitForSelector('[data-screen="likes"]');
    await page.locator('[data-testid="liked-card"]').first().waitFor({ timeout: 10000 });
    const onLikes = new URL(page.url()).pathname;
    await page.goBack(); await settle(page, "feed");
    const at = await page.locator("main[data-screen]").first().getAttribute("data-screen");
    check(onLikes === "/likes" && at === "feed", `9 feed menu → likes (${onLikes}) → Back lands on the feed (screen ${at}, url ${new URL(page.url()).pathname})`);
    await page.click('[data-testid="feed-more"]'); await page.click('[data-testid="menu-likes"]'); await page.waitForSelector('[data-screen="likes"]');
    await page.click('[data-testid="likes-back"]'); await page.waitForSelector('[data-screen="feed"]', { timeout: 10000 }).catch(() => null);
    const at2 = await page.locator("main[data-screen]").first().getAttribute("data-screen");
    check(at2 === "feed", `9b likes' own back button → the feed (screen ${at2}, url ${new URL(page.url()).pathname})`);
    await ctx.close();
  }
  // 10. inbox → a face → the match → Back: the inbox (App.tsx toMatch pushes i: 1 with the row; popstate → seatScreen("/inbox"))
  if (only("10")) {
    const { ctx, page } = await open(browser); await registerFull(page);
    await page.click('[data-testid="tab-chats"]'); await page.waitForSelector('[data-screen="inbox"]');
    await page.locator('[data-testid="open-match"]').first().click(); await page.waitForSelector('[data-screen="match"]', { timeout: 10000 }).catch(() => null);
    const onMatch = new URL(page.url()).pathname, rowIn = (await state(page)).includes('"row"');
    await page.goBack(); await settle(page, "inbox");
    const at = await page.locator("main[data-screen]").first().getAttribute("data-screen");
    check(onMatch === "/match" && rowIn && at === "inbox" && new URL(page.url()).pathname === "/inbox", `10 inbox → a face (${onMatch}, row in the entry ${rowIn}) → Back lands on the inbox (screen ${at}, url ${new URL(page.url()).pathname})`);
    await page.goForward(); await settle(page, "match");
    const again = await page.locator("main[data-screen]").first().getAttribute("data-screen");
    check(again === "match", `10b Forward brings the match back from its entry (screen ${again}, url ${new URL(page.url()).pathname})`);
    await ctx.close();
  }
  // 11. the match → «Let's talk» (the other has not said yes) → the wait in place → its back and the system Back: the inbox
  if (only("11")) {
    const { ctx, page } = await open(browser); await registerFull(page);
    await page.click('[data-testid="tab-chats"]'); await page.waitForSelector('[data-screen="inbox"]');
    await page.locator('[data-testid="open-match"]').first().click(); await page.waitForSelector('[data-screen="match"]');
    await page.click('[data-testid="talk"]'); await page.waitForSelector('[data-screen="match-waiting"]', { timeout: 10000 }).catch(() => null);
    const waitUrl = new URL(page.url()).pathname;
    await page.click('[data-testid="waiting-back"]').catch(() => null); await settle(page, "inbox");
    const at = await page.locator("main[data-screen]").first().getAttribute("data-screen");
    check(waitUrl === "/match" && at === "inbox" && new URL(page.url()).pathname === "/inbox", `11 match → Let's talk → the wait (${waitUrl}) → its back → the inbox (screen ${at}, url ${new URL(page.url()).pathname})`);
    await page.goForward(); await settle(page, "match-waiting");
    const fwd = await page.locator("main[data-screen]").first().getAttribute("data-screen");
    await page.goBack(); await settle(page, "inbox");
    const back = await page.locator("main[data-screen]").first().getAttribute("data-screen");
    check(fwd === "match-waiting" && back === "inbox", `11b after my yes, Forward onto /match is the wait (screen ${fwd}), then Back: the inbox again (screen ${back})`);
    await ctx.close();
  }
  // T1. the tables → a row's «Watch» → the table → Back: the list (App.tsx toTable pushes i: 1 with the id); T1b Forward: the table again
  if (only("T1")) {
    const { ctx, page } = await open(browser); await registerFull(page);
    await page.click('[data-testid="tab-tables"]'); await page.waitForSelector('[data-screen="tables"]');
    await page.locator('[data-testid="table-open"]').first().click(); await page.waitForSelector('[data-screen="table"]', { timeout: 10000 }).catch(() => null);
    const onTable = new URL(page.url()).pathname, idIn = (await state(page)).includes('"id":"t1"');
    await page.goBack(); await settle(page, "tables");
    const at = await page.locator("main[data-screen]").first().getAttribute("data-screen");
    check(onTable === "/table/t1" && idIn && at === "tables" && new URL(page.url()).pathname === "/tables", `T1 tables → Watch (${onTable}, id in the entry ${idIn}) → Back lands on the list (screen ${at}, url ${new URL(page.url()).pathname})`);
    await page.goForward(); await settle(page, "table");
    const again = await page.locator("main[data-screen]").first().getAttribute("data-screen");
    check(again === "table", `T1b Forward brings the table back from its entry (screen ${again}, url ${new URL(page.url()).pathname})`);
    await ctx.close();
  }
  // 5. the away screen (until an hour on) → Back: still the away screen
  if (only("5")) {
    const { ctx, page } = await open(browser, { awayIn: 3600 }); await registerFull(page, { land: "away" });
    const before = await state(page);
    await page.goBack(); await settle(page, "away");
    const at = await page.locator("main[data-screen]").first().getAttribute("data-screen").catch(() => "(none)");
    check(at === "away", `5 /away → Back stays on away while until is ahead (screen ${at}, url ${new URL(page.url()).pathname}, state before ${before}, after ${await state(page)})`);
    await ctx.close();
  }
  // 6. a lapsed until → the feed: 6a the screen's own clock; 6b an /away entry walked onto after the until lapsed (seatScreen)
  if (only("6")) {
    const { ctx, page } = await open(browser, { awayIn: 8 }); await registerFull(page, { land: "away" });
    const leftAt = Date.now();
    await page.waitForSelector('[data-screen="feed"]', { timeout: 20000 }).catch(() => null);
    const at = await page.locator("main[data-screen]").first().getAttribute("data-screen");
    check(at === "feed" && new URL(page.url()).pathname === "/feed", `6a until lapsed: the away screen leaves to the feed by itself (screen ${at}, after ${Math.round((Date.now() - leftAt) / 1000)} s)`);
    await ctx.close();
  }
  if (only("6")) {
    const { ctx, page } = await open(browser, { awayIn: 3600 }); await registerFull(page, { land: "away" });
    const entry = JSON.parse(await state(page));
    // an /away entry whose until is already past, under the current one: Back walks onto it (as after a long sleep)
    await page.evaluate((e) => { history.replaceState({ ...e, until: Math.floor(Date.now() / 1000) - 60 }, "", "/away"); history.pushState({ gate: "away", i: 1, until: e.until }, "", "/away"); }, entry);
    await page.goBack(); await settle(page, "feed");
    const at = await page.locator("main[data-screen]").first().getAttribute("data-screen");
    const url = new URL(page.url()).pathname;
    check(at === "feed" && url === "/feed", `6b Back onto an /away entry with a lapsed until opens the feed, the address too (screen ${at}, url ${url}, state ${await state(page)})`);
    await ctx.close();
  }
} finally {
  await browser.close();
}
const bad = results.filter((r) => !r.ok).length;
console.log(`${results.length - bad}/${results.length} passed`);
process.exit(bad ? 1 : 0);
