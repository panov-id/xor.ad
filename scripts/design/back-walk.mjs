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
const DEV_LEGS = ["3c", "G", "C1", "C2", "C3", "G2"];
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
async function open(browser, { base = PREVIEW, graceMs, awayIn = null, game = null } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: "en-US" });
  if (graceMs !== undefined) await ctx.addInitScript((g) => { sessionStorage.setItem("xor-grace-ms", String(g)); }, graceMs);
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
  let share = null, until = null;
  const gameMoves = [];   // a talk's game (G): what the board sent to POST /chats/<id>/game/moves
  const said = [];
  await ctx.route("**/*", async (route) => {
    const req = route.request(), u = new URL(req.url());
    if (!["fetch", "xhr"].includes(req.resourceType()) || !NODE_PATH.test(u.pathname)) return route.fallback();
    const key = `${req.method()} ${u.pathname}`;
    const json = (status, body) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
    if (key === "GET /legal/manifest") return json(200, { documents: DOCS });
    if (key === "POST /identities") { share = JSON.parse(req.postData()).share; return json(200, { identity_id: "id-stub", session_id: "sess-stub" }); }
    if (key === "POST /vault/share") return json(200, { share });
    if (key === "POST /vault/pin") return json(200, {});
    if (key === "GET /feed/density") return json(200, { step: "few" });
    if (key === "GET /feed") return json(200, { items: ITEMS, next: null });
    // the composer (12): a phrase out at once, the node's limits
    if (key === "POST /feed") { said.push(JSON.parse(req.postData())); return json(200, { id: "ph-new" }); }
    if (key === "GET /limits") return json(200, { phrase_length: 128, chat_ciphertext_chars: 8000 });
    if (key === "GET /identities/me") {
      if (awayIn !== null && until === null) until = Math.floor(Date.now() / 1000) + awayIn;
      return json(200, { identity_id: "id-stub", name: "Alex", ...(until ? { stepped_away_until: until } : {}) });
    }
    if (key === "GET /statements") return json(200, []);
    if (key === "POST /matches/m1/consent") return json(200, { state: "waiting" });
    if (key === "GET /likes") return json(200, { items: [{ kind: "phrase", id: "p1", text: "Who has a ladder?", mode: "alone", like_count: 4, state: "liked", liked_at: 0 }], next: null });
    if (key === "GET /inbox") return json(200, { items: [{ kind: "match", id: "m1", name: "Nino", age: 27, waiting_for_you: false, state: "proposed", phrase: { text: "Backgammon tonight?", mode: "alone" } }, { kind: "chat", id: "c1", name: "Nino", age: 27, state: "open", chat_expires_at: Math.floor(Date.now() / 1000) + 1800 }], events: {} });
    if (key === "GET /tables") return json(200, { items: [{ id: "t1", game: "grid", set: "four", playing: 2, free_seats: 0, watching: 0, like_count: 0 }], next: null, mine: [] });
    if (key === "GET /tables/t1") return json(200, { id: "t1", class: "grid", set: "four", seat: 1, is_playing: true, playing: 2, watching: 0, like_count: 0, lines: [],
      seats: [{ seat: 1, name: "Alex", role: "playing" }, { seat: 2, name: "Nino", role: "playing" }],
      board: { seq: 1, state: { grid: { cells: {}, claim: null, rules: "four" } }, turn: 1, score: {}, expires_at: Math.floor(Date.now() / 1000) + 200, pending: null } });
    if (key === "POST /tables/t1/ticket") return json(503, { error: { code: "unavailable" } });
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
  await page.goto(base + "/", { waitUntil: "load" });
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
    ["backgammon", { class: "dice", set: "backgammon", your_seat: 1, pending: null, board: { seq: 4, state: { dice: { rolled: [5, 3], claim: null } }, turn: 1, score: {}, expires_at: null } },
      '[data-testid="moved"]', { seq: 4, move: { move: true } }],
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
    if (live) await page.click(tap);
    for (let k = 0; k < 40 && gameMoves.length === 0; k++) await page.waitForTimeout(100);
    check(live && JSON.stringify(gameMoves[0]) === JSON.stringify(expect), `G ${name} in a talk: the table's board stands in the game (${board ? (live ? "open" : "shut") : "absent"}), its move goes to ChatGames.move (${JSON.stringify(gameMoves[0] ?? null)})`);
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
    await page.goBack(); await settle(page, "me-hub-security");
    const at = await page.locator("main[data-screen]").first().getAttribute("data-screen");
    check(at === "me-hub-security" && new URL(page.url()).pathname === "/me/hub-security", `4 Me → Security → Move → Back lands on Security (screen ${at}, url ${new URL(page.url()).pathname}, state ${await state(page)})`);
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
