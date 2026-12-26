// Live check of «back» in app/: the feed card (Feed.tsx openCard/closeCard/onPop, App.tsx popstate guard), Me → Move,
// and the away screen (router.ts seatScreen: /me, /away with its until).
// Run by scripts/back-walk.sh (build + preview :4174 + stand dev :5174 in containers, no network out).
// The node is a stub (same routes as scripts/design/measure-app.mjs nodeStub, trimmed to registration + feed).
import { chromium } from "@playwright/test";
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import { pageSeen, readArchiveIds, seenDone, watchArchive } from "./shoot-nd4.mjs";
// SHOTS_DIR (GOALS §7 session 6): every archive screen the walk shows is shot as <id>-<width>.png for nd4-compare.py
// G12: the app's games with a class and a set each (depth/core/new_table.ts GAMES, the first set)
const G12 = { dots: ["dots", "3x3"], checkers: ["grid", "checkers"], chess: ["grid", "chess"], durak: ["deck", "36"], hangman: ["word", "ru"],
  backgammon: ["dice", "backgammon"], dominoes: ["free", "double-six"], chapayev: ["physics", "chapayev"], reversi: ["grid", "reversi"],
  four: ["grid", "four"], battleship: ["grid", "battleship"], poker: ["deck", "poker"] };
// G: a talk's game per board kind — [name, the table's view, the tap, the move it must send]; G12 takes the boards too
const G_TALK = [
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
];
// t10…t18: a table on my move per board kind — [id, class, set, the board state]; G12 takes the positions too
const T_BOARDS = [["t10", "grid", "reversi", { grid: { cells: { d5: { seat: 1, piece: "O" }, e4: { seat: 1, piece: "O" }, d4: { seat: 2, piece: "O" }, e5: { seat: 2, piece: "O" } }, claim: null, rules: "reversi" } }],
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
      // t20: battleship before the fleets (screen 250 battleship-place: the app deals my fleet, «Fleet ready»)
      ["t20", "grid", "battleship", { sea: { phase: "place", fleets: { "1": { placed: false }, "2": { placed: true } }, shots: { "1": {}, "2": {} } } }],
      // t18: hangman, I set the word (screen 199 «7 letters» as typed)
      ["t18", "word", "en", { word: { setter: 1, set: "en", alphabet: [..."abcdefghijklmnopqrstuvwxyz"], word: null, mask: null, guessed: [], misses: 0 } }]];
// t-<game> positions where the archive's <game>-turn sheet is not the opening: generated from
// app/src/nd4/raw/s223-chapayev-turn-tablet.gen.tsx (circles cx/cy on a 40-px grid, top row y=7), and the aim drawn there
// o-: the over position where an archive *-over sheet draws one (sheet 240: accent = mine, text = theirs, row 1 at the bottom)
// chess sheets 181 and 182 draw one middlegame (glyphs in app/src/nd4/raw/s182-chess-over-*.gen.tsx, accent = mine); checkers sheet 174 the men below
const G12_CHESS = { chess: { grid: { claim: null, rules: "chess", low: 1, high: 2, cells: {"e1":{"seat":1,"piece":"K"},"d1":{"seat":1,"piece":"Q"},"c2":{"seat":1,"piece":"P"},"f2":{"seat":1,"piece":"P"},"g3":{"seat":1,"piece":"N"},"a1":{"seat":1,"piece":"R"},"e8":{"seat":2,"piece":"K"},"d7":{"seat":2,"piece":"P"},"f6":{"seat":2,"piece":"N"},"g7":{"seat":2,"piece":"P"},"h8":{"seat":2,"piece":"R"},"c5":{"seat":2,"piece":"B"}} } } };
const G12_CHECKERS = { checkers: { grid: { claim: null, rules: "checkers", low: 1, high: 2, cells: Object.fromEntries([
  ...["b1", "d1", "f2", "c3", "g4"].map((c) => [c, { seat: 1, piece: "M" }]), ...["e7", "g7", "f6", "h6", "d5"].map((c) => [c, { seat: 2, piece: "M" }])]) } } };
const G12_OVER = { ...G12_CHESS, ...G12_CHECKERS, four: { grid: { claim: null, rules: "four", cells: Object.fromEntries([
  ...["b1", "d1", "e1", "c2", "e2", "d3"].map((c) => [c, { seat: 1, piece: "X" }]), ...["c1", "f1", "d2", "e3"].map((c) => [c, { seat: 2, piece: "O" }])]) } } };
const G12_TURN = { ...G12_CHESS, chapayev: { physics: { cells: { "0:0": 1, "1:0": 1, "3:0": 1, "4:0": 1, "5:0": 1, "7:0": 1, "3:3": 1,
  "0:7": 2, "1:7": 2, "2:7": 2, "4:7": 2, "5:7": 2, "6:7": 2, "7:7": 2 } } } };
// tavli sheet 207 (over): top row left to right is points 12..23, bottom row 11..0, the bar holds one of theirs, dice 5 · 3
G12_OVER.backgammon = { dice: { rolled: [5, 3], claim: null, board: { points: [0, 0, 2, 0, 0, 4, 0, 0, 0, 0, -3, 0, 5, 0, 0, 0, -3, 0, 0, 2, 0, 0, 0, -4], bar: [0, 1], off: [0, 0] } } };
// durak sheet 190 (over): four seats, theirs 5, 4, 6 cards, my six, 12 in the stock, the 9 beaten by the J♥ and the 7♣ not yet
G12_OVER.durak = { deck: { kind: "durak", hands: { "1": ["6S", "8H", "TC", "KH", "AS", "7D"], "2": { count: 5 }, "3": { count: 4 }, "4": { count: 6 } }, stock: { count: 12 }, trump: "QD", attacker: 2, defender: 1, table: [{ attack: "9H", beat: "JH" }, { attack: "7C", beat: null }] } };
G12_OVER.chapayev = G12_TURN.chapayev;   // sheet 224 (over) draws the same circles as 223 (turn)
const G12_AIM = { chapayev: ["3:3", "3:7"] };
// the opening of chess, checkers and chapayev: generated from relay/node/src/lib newGrid/newPhysics (seats 1, 2), 14.11
const G12_OPEN = {"chess":{"grid":{"cells":{"a1":{"seat":1,"piece":"R"},"a2":{"seat":1,"piece":"P"},"a7":{"seat":2,"piece":"P"},"a8":{"seat":2,"piece":"R"},"b1":{"seat":1,"piece":"N"},"b2":{"seat":1,"piece":"P"},"b7":{"seat":2,"piece":"P"},"b8":{"seat":2,"piece":"N"},"c1":{"seat":1,"piece":"B"},"c2":{"seat":1,"piece":"P"},"c7":{"seat":2,"piece":"P"},"c8":{"seat":2,"piece":"B"},"d1":{"seat":1,"piece":"Q"},"d2":{"seat":1,"piece":"P"},"d7":{"seat":2,"piece":"P"},"d8":{"seat":2,"piece":"Q"},"e1":{"seat":1,"piece":"K"},"e2":{"seat":1,"piece":"P"},"e7":{"seat":2,"piece":"P"},"e8":{"seat":2,"piece":"K"},"f1":{"seat":1,"piece":"B"},"f2":{"seat":1,"piece":"P"},"f7":{"seat":2,"piece":"P"},"f8":{"seat":2,"piece":"B"},"g1":{"seat":1,"piece":"N"},"g2":{"seat":1,"piece":"P"},"g7":{"seat":2,"piece":"P"},"g8":{"seat":2,"piece":"N"},"h1":{"seat":1,"piece":"R"},"h2":{"seat":1,"piece":"P"},"h7":{"seat":2,"piece":"P"},"h8":{"seat":2,"piece":"R"}},"claim":null,"rules":"chess","low":1,"high":2}},"checkers":{"grid":{"cells":{"a1":{"seat":1,"piece":"M"},"c1":{"seat":1,"piece":"M"},"e1":{"seat":1,"piece":"M"},"g1":{"seat":1,"piece":"M"},"b2":{"seat":1,"piece":"M"},"d2":{"seat":1,"piece":"M"},"f2":{"seat":1,"piece":"M"},"h2":{"seat":1,"piece":"M"},"a3":{"seat":1,"piece":"M"},"c3":{"seat":1,"piece":"M"},"e3":{"seat":1,"piece":"M"},"g3":{"seat":1,"piece":"M"},"b6":{"seat":2,"piece":"M"},"d6":{"seat":2,"piece":"M"},"f6":{"seat":2,"piece":"M"},"h6":{"seat":2,"piece":"M"},"a7":{"seat":2,"piece":"M"},"c7":{"seat":2,"piece":"M"},"e7":{"seat":2,"piece":"M"},"g7":{"seat":2,"piece":"M"},"b8":{"seat":2,"piece":"M"},"d8":{"seat":2,"piece":"M"},"f8":{"seat":2,"piece":"M"},"h8":{"seat":2,"piece":"M"}},"claim":null,"rules":"checkers","low":1,"high":2}},"chapayev":{"physics":{"cells":{"0:0":1,"1:0":1,"2:0":1,"3:0":1,"4:0":1,"5:0":1,"6:0":1,"7:0":1,"0:7":2,"1:7":2,"2:7":2,"3:7":2,"4:7":2,"5:7":2,"6:7":2,"7:7":2}}}};
// R: the app's routes after the registration (app/src/router.ts ROUTES, the gates and the id-taking ones left out)
const ROUTE_WALK = ["/feed", "/me", "/inbox", "/likes", "/match", "/tables", "/tables/mine", "/tables/new", "/place", "/intro", "/write", "/flyer",
  "/spots/new", "/move", "/spots/mine/sp1", "/spots/pin/sp1", "/spots/live/sp1",
  ["/spots/poster", { code: "ABCD12", name: "Kafeneio" }], ["/flyer", { id: "l1", text: "Lost a blue scarf by the bakery" }],
  ["/away", { until: Math.floor(Date.now() / 1000) + 3 * 86400 }],
];
// R: the public links, each opened cold in its own tab as a guest gets it (a link leaves the app's own screens)
// /arrival: a gate that opens only with no identity on the device (router.ts gateScreen), so cold; after the registration it drew «away» (14.11)
const LINK_WALK = ["/spot/sp1", "/l/l1", "/s/ABCD12", "/o/ABCD12", "/arrival"];
const ARCHIVE = process.env.SHOTS_DIR ? { ids: readArchiveIds(), done: seenDone(process.env.SHOTS_DIR) } : null;   // T-070.5.2: the second pass keeps the first pass's shots

const PREVIEW = process.env.PREVIEW_URL ?? "http://localhost:4174";
// The dev server is the stand build (VITE_STAND=1): it reads the grace from sessionStorage "xor-grace-ms" (app/src/vault.ts).
const DEV = process.env.DEV_URL ?? "http://localhost:5174";
// WALK_ONLY=134,135: only those legs (a leg is its comment's number; «135» picks «135–137»). Unset: every leg.
// DEV_LEGS are the legs opened on DEV; scripts/back-walk.sh reads this line to skip the dev server when none is chosen.
// GEO_WALK: the land tiles of scripts/design/geo-walk/ (copies of app/public/geo cells), embedded because the container mounts only this file
// of scripts/design. Generated: python3 scripts/design/geo-walk-embed.py (--check compares with the files).
// geo-walk:begin
const GEO_WALK = {
  "23_11": "{\"r\":[[0,1000,0,0,1000,0,1000,1000]]}",
  "23_12": "{\"r\":[[0,1000,0,0,1000,0,1000,1000]]}",
  "24_11": "{\"r\":[[0,1000,0,0,1000,0,1000,1000]]}",
  "24_12": "{\"r\":[[0,1000,0,0,1000,0,1000,1000]]}",
  "34_32": "{\"r\":[[306,1000,310,983,310,961,312,950,331,924,323,911,323,898,329,886,338,876,347,869,368,857,379,849,402,796,403,787,407,782,413,753,419,748,459,722,476,713,493,707,536,704,557,699,575,693,626,666,666,652,707,645,749,650,761,653,813,669,834,671,857,669,914,657,916,639,945,594,941,575,941,569,1000,569,1000,1000]]}",
  "34_33": "{\"r\":[[0,1000,0,569,30,569,30,575,9,597,10,625,16,634,26,651,72,687,86,695,102,698,174,705,246,698,260,701,273,707,282,712,297,718,371,731,399,745,400,773,415,758,439,763,468,774,500,781,513,785,525,796,535,808,544,815,557,818,590,818,606,822,610,827,617,845,623,849,633,852,635,861,633,880,635,898,640,916,647,932,654,945,680,966,702,973,717,978,760,980,781,976,782,976,804,973,820,965,847,942,862,938,875,941,884,949,892,958,900,965,910,970,957,982,1000,987,1000,1000]]}",
};
// geo-walk:end
const geoLog = { served: new Set(), missing: new Set(), failed: new Set() };
const DEV_LEGS = ["3c", "G", "G68", "C1", "C2", "C3", "G2", "L9", "L9e", "L9s", "CH", "AD", "CST", "N66s", "N66t"];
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
// feed "archive": the phrases sheet 35 (help-feed-2) draws under the tour card, read from the sheet so they never drift
const archiveFeed = (sheet, stop) => {
  const raw = readFileSync(new URL(`../../app/src/nd4/raw/${sheet}`, import.meta.url), "utf8");
  // the sheet's text nodes in order: per tile «<metres> m», its ✋ count when it has one, the phrase; the tour card ends it
  const tokens = [...raw.matchAll(/>([^<>{}]{1,90})</g)].map((m) => m[1].trim()).filter(Boolean);
  const end = tokens.findIndex((t) => t === stop);
  const out = [];
  tokens.slice(0, end < 0 ? tokens.length : end).forEach((t, k, all) => {
    if (!/^[A-Z].{6,}[.?!a-z0-9]$/.test(t) || /^\d+ (m|km)$/.test(t) || ["Neighbours", "Activities"].includes(t)) return;
    const prev = all[k - 1] ?? "";
    out.push({ id: `ph-${out.length + 1}`, text: t, mode: "walk", lang: "en", like_count: /^\d+$/.test(prev) ? Number(prev) : 0 });   // tile(page, n) finds ph-<n>
  });
  return out;
};
const ARCHIVE_FEED = archiveFeed("s035-help-feed-2-phone.gen.tsx", "A phrase");
// sheet 47 (feed-blocked at 1440): its 16 phrases, up to the «Blocked.» strip
const BLOCKED_FEED = archiveFeed("s047-feed-blocked-laptop.gen.tsx", "Blocked.");
// sheet 31 (nearby): the phrases the feed shows (T-066.5.2; the sheet has no tour card after them, so no stop word)
const NEARBY_FEED = archiveFeed("s031-nearby-phone.gen.tsx", "");

const results = [];
const check = (ok, text) => { results.push({ ok, text }); console.log(`${ok ? "PASS" : "FAIL"} ${text}`); };

// awayIn: seconds from the first profile read to the step away's end (null: no step away).
async function open(browser, { base = PREVIEW, graceMs, awayIn = null, game = null, path = "/", feed = null, tables = null, inbox = null, likes = null, saying = null, ownEnds = null, geoFail = [], wsRoute = null } = {}) {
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
  // The map's land tiles (/geo/<lat>_<lon>.json, Me/Place.tsx tile()) as the real server answers them: the file if the cell has one in GEO_WALK
  // (copies of app/public/geo, git-ignored and so not in the container), 404 if not (open sea has no file). `geoFail`: cells answered 500 —
  // a simulated server failure (the state noland), not data.
  await ctx.route(/\/geo\/-?\d+_-?\d+\.json$/, (route) => {
    const key = new URL(route.request().url()).pathname.match(/(-?\d+_-?\d+)\.json$/)[1];
    if (geoFail.includes(key)) { geoLog.failed.add(key); return route.fulfill({ status: 500, contentType: "text/plain", body: "no" }); }
    if (Object.hasOwn(GEO_WALK, key)) { geoLog.served.add(key); return route.fulfill({ status: 200, contentType: "application/json", body: GEO_WALK[key] }); }
    geoLog.missing.add(key); return route.fulfill({ status: 404, contentType: "text/plain", body: "" });
  });
  let share = null, until = null, pinAuth = null;
  const gameMoves = [];   // a talk's game (G): what the board sent to POST /chats/<id>/game/moves
  const said = [];
  let ownEndsAt = null;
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
    // feed (leg F): «empty» no phrases near, «error» the node fails, «slow» no answer for 90 s (the loading ghosts)
    if (key === "GET /feed" && feed === "empty") return json(200, { items: [], next: null });
    if (key === "GET /feed" && feed === "error") return json(500, { error: { code: "internal" } });
    if (key === "GET /feed" && feed === "slow") { await new Promise((r) => setTimeout(r, 90000)); return json(200, { items: ITEMS, next: null }).catch(() => {}); }
    // leg CS: 1 plain (53 card-need on the hand), 2 already liked (51 card-in), 3 both in (52 card-both, feed row match_id)
    if (key === "GET /feed" && ownEnds !== null) return json(200, { items: [{ id: "ph-own", text: "Who lends a drill for an hour?", mode: "walk", lang: "en", like_count: 2 }, phrase(2)], next: null });
    if (key === "GET /feed" && feed === "states") return json(200, { items: [phrase(1), { ...phrase(2), liked: true }, { ...phrase(3), liked: true, match_id: "m1" }], next: null });
    // leg OC: a venue offer first (62 offer-card), fields as the node's offer row
    if (key === "GET /feed" && feed === "offer") return json(200, { items: [{ id: "o1", kind: "offer", text: "−15% for two on coffee", mode: "walk", lang: "en", like_count: 0, offer: { discount_value: "−15%", conditions: "till 18:00", venue_name: "Kalinda" } }, phrase(2)], next: null });
    // leg LO: the author's own lost notice (lost-open, then «…» twice marks it found: lost-found), its marks list (lost-logic seenMarksOf)
    // PW: the node widened a quiet feed (radius_used over the asked radius; feed-logic.ts widenedTo) — screen 29's note
    if (key === "GET /feed" && feed === "wider") return json(200, { items: [phrase(1)], next: null, radius_used: 25000 });
    // NS: a feed long enough to scroll (32 nearby-scroll)
    if (key === "GET /feed" && feed === "long") return json(200, { items: Array.from({ length: 24 }, (_, i) => phrase(i + 1)), next: null });
    // LK: a lost notice deep in a long feed, to open after scrolling down to it
    if (key === "GET /feed" && feed === "lostdeep") return json(200, { items: [...Array.from({ length: 20 }, (_, i) => phrase(i + 1)), { id: "lw9", kind: "lost", text: "Lost a blue scarf by the bakery", mode: "walk", lang: "en", like_count: 0 }, phrase(30)], next: null });
    if (key === "GET /feed" && feed === "lost") return json(200, { items: [{ id: "lw1", kind: "lost", text: "Lost a blue scarf by the bakery", mode: "walk", lang: "en", like_count: 0 }, phrase(2)], next: null });
    if (key === "GET /feed/lw1/seen") return json(200, { mine: true, items: [{ id: "sm1", when: "15m", created_at: Math.floor(Date.now() / 1000) - 900, where: "by the bakery" }] });
    if (key === "POST /feed/lw1/found") return json(200, {});
    if (key === "GET /feed") return json(200, { items: feed === "archive" ? ARCHIVE_FEED : feed === "blocked" ? BLOCKED_FEED : feed === "nearby" ? NEARBY_FEED : ITEMS, next: null });
    // the composer (12): a phrase out at once, the node's limits
    if (key === "POST /feed" && saying === "rapid") return json(429, { error: { code: "rate_limited" } });   // leg NR: 70 composer-refused (feed-logic.ts 429 = rapid)
    if (key === "POST /feed" && saying === "refused") return json(422, { error: { code: "moderation_refused" } });   // leg MP: 39 phrase-rejected (phrase.test.ts)
    if (key === "POST /feed" && saying === "offer") return json(422, { error: { code: "moderation_refused", offer: true } });   // leg N66o: 61 composer-offer (a link or a phone: relay lib/moderator.ts offerOf, phrase.ts offerSuggested)
    if (key === "POST /feed") { said.push(JSON.parse(req.postData())); return json(200, { id: "ph-new" }); }
    if (key === "GET /limits") return json(200, { phrase_length: 128, chat_ciphertext_chars: 8000 });
    // the report (57): taken with a reference, as the node answers it (202)
    if (key === "POST /report") { said.push({ report: JSON.parse(req.postData()) }); return json(202, { id: "rep-1" }); }
    if (key === "GET /identities/me") {
      if (awayIn !== null && until === null) until = Math.floor(Date.now() / 1000) + awayIn;
      // leg PF: one live phrase of one's own that ends ownEnds seconds after the walk starts (then MyPhrase turns to 38 phrase-faded)
      const phrases = ownEnds === null ? {} : { phrases: [{ id: "ph-own", text: "Who lends a drill for an hour?", expires_at: ownEndsAt ??= Math.floor(Date.now() / 1000) + ownEnds }] };
      return json(200, { identity_id: "id-stub", name: "Alex", age: 34, ...phrases, ...(until ? { stepped_away_until: until } : {}) });
    }
    if (key === "GET /statements") return json(200, []);
    if (key === "POST /matches/m1/consent") return json(200, { state: "waiting" });
    if (key === "GET /likes" && likes === "empty") return json(200, { items: [], next: null });   // leg MK: archive 50 my-marks-empty
    if (key === "GET /likes") return json(200, { items: [{ kind: "phrase", id: "p1", text: "Who has a ladder?", mode: "alone", like_count: 4, state: "liked", liked_at: 0 }], next: null });
    if (key === "POST /inbox/ticket") return json(503, { error: "unavailable" });   // no live room in the walk: the list is read by GET /inbox
    // leg OG: my yes met their «not now» (talks-logic matchView: my_consent "gone" → 112 offer-gone)
    if (key === "GET /inbox" && inbox === "gone") return json(200, { items: [{ kind: "match", id: "m1", name: "Nino", age: 27, waiting_for_you: false, state: "proposed", my_consent: "gone", phrase: { text: "Backgammon tonight?", mode: "alone" } }], next: null });
    if (key === "GET /inbox" && inbox === "empty") return json(200, { items: [], next: null });   // leg IE: archive 109 inbox-empty
    if (key === "GET /inbox") return json(200, { items: [{ kind: "match", id: "m1", name: "Nino", age: 27, waiting_for_you: false, state: "proposed", phrase: { text: "Backgammon tonight?", mode: "alone" } }, { kind: "chat", id: "c1", name: "Nino", age: 27, state: "open", chat_expires_at: Math.floor(Date.now() / 1000) + 1800 }], events: {} });
    // tables (leg TE): «empty» no table near (archive 82 tables-empty)
    if (key === "GET /tables" && tables === "empty") return json(200, { items: [], next: null, mine: [] });
    if (key === "GET /tables") return json(200, { items: [{ id: "t1", game: "grid", set: "four", playing: 2, free_seats: 0, watching: 0, like_count: 0 }], next: null, mine: [] });
    // leg GS: t1 with its board state turned (table-logic pausedOf / goneOf / passedOf): 98 game-paused, 96 game-left, 97 game-timeout
    if (/^POST \/tables\/t1[pgtd]\/seat$/.test(key)) return json(200, { seat: 1 });   // the seat first, as for t1 (Table.tsx: the node answers a table to a live seat)
    if (/^POST \/tables\/t1[pgtd]\/ticket$/.test(key)) return json(503, { error: { code: "unavailable" } });
    const gs = /^GET \/tables\/t1([pgtd])$/.exec(key);
    if (gs) { const now = Math.floor(Date.now() / 1000), extra = gs[1] === "p" ? { paused: { by: 2, until: now + 1800 } } : gs[1] === "g" ? { gone: { seat: 2, until: now + 120 } }
      : gs[1] === "t" ? { moves: [{ seat: 2, pass: true }], passes: { 2: 1 } } : {};
      return json(200, { id: `t1${gs[1]}`, class: "grid", set: "four", seat: 1, is_playing: true, playing: 2, watching: 0, like_count: 0, lines: [],
        seats: [{ seat: 1, name: "Alex", role: "playing" }, { seat: 2, name: "Nino", role: "playing" }],
        board: { seq: 3, state: { grid: { cells: {}, claim: null, rules: "four" }, ...extra }, ...(gs[1] === "d" ? { over: true, winners: [] } : {}), turn: 1, score: {}, expires_at: now + 200, pending: null } }); }
    if (key === "GET /tables/t1") return json(200, { id: "t1", class: "grid", set: "four", seat: 1, is_playing: true, playing: 2, watching: 0, like_count: 0, lines: [{ seq: 1, id: "l-t1-1", kind: "line", seat: 2, text: "Coffee after the game?", sticker: null, refuses_seat: false, created_at: "2026-11-12T10:00:00Z" }],
      seats: [{ seat: 1, name: "Alex", role: "playing" }, { seat: 2, name: "Nino", role: "playing" }],
      board: { seq: 1, state: { grid: { cells: {}, claim: null, rules: "four" } }, turn: 1, score: {}, expires_at: Math.floor(Date.now() / 1000) + 200, pending: null } });
    if (key === "POST /tables/t1/seat") return json(200, { seat: 1 });
    if (key === "POST /tables/t1/ticket") return json(503, { error: { code: "unavailable" } });
    // t2: a dots table before its first move (screen 160): two players seated, no board yet
    // t10: reversi at the opening on my move (screen 231 «N good moves»); t11: dots on my move (screen 165)
    for (const [id, cls, set, state] of T_BOARDS) {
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
    if (key === "POST /hidden") return json(200, { id: "h-walk" });   // leg FH: hide a phrase (archive 46)
    if (key === "POST /blocks") return json(200, {});                  // leg FH: block its author (archive 47, 55)
    // G12: one table per app game before its first move (depth/core/new_table.ts GAMES), id «g-<game>»
    const g12 = key.match(/^(GET|POST) \/tables\/([gwto])-([a-z]+)(\/seat|\/ticket)?$/);
    if (g12 && G12[g12[3]]) {
      if (g12[4] === "/seat") return json(200, { seat: 1 });
      if (g12[4] === "/ticket") return json(503, { error: { code: "unavailable" } });
      // g-: two players before the first move; w-: alone at the table, waiting for a neighbour (the archive's <game>-wait);
      // t-: a game on, my move (<game>-turn); o-: the game over, 3:1 (<game>-over and its summary rows)
      const [klass, set] = G12[g12[3]], alone = g12[2] === "w", on = g12[2] === "t" || g12[2] === "o";
      const talk = G_TALK.find(([name]) => name === g12[3])?.[1].board.state ?? T_BOARDS.find(([, c, s]) => c === klass && s === set)?.[3] ?? G12_OPEN[g12[3]] ?? null;   // a real position where leg G has one
      const board = !on ? null : { seq: 3, state: (g12[2] === "t" && G12_TURN[g12[3]]) || (g12[2] === "o" && G12_OVER[g12[3]]) || talk, turn: g12[2] === "t" ? 1 : null, over: g12[2] === "o", ...(g12[2] === "o" ? { winners: [1] } : {}), score: g12[2] === "o" ? { "1": 3, "2": 1 } : {}, /* sheet 174: «You won» */ expires_at: Math.floor(Date.now() / 1000) + 200, pending: null };
      // name «table»: every archive *-turn/*-over sheet heads «<Game> · table» (72 of 72 with chips)
      return json(200, { id: `${g12[2]}-${g12[3]}`, name: "table", class: klass, set, seat: 1, is_playing: true, playing: alone ? 1 : g12[3] === "durak" && g12[2] === "o" ? 4 : 2, watching: 0, like_count: 0, lines: [],
        seats: alone ? [{ seat: 1, name: "Alex", role: "playing" }] : [{ seat: 1, name: "Alex", role: "playing" }, { seat: 2, name: "Nikos", role: "playing" },
          ...(g12[3] === "durak" && g12[2] === "o" ? [{ seat: 3, name: "Maria", role: "playing" }, { seat: 4, name: "Andreas", role: "playing" }] : [])], board });   // sheet 190 (durak over) seats four
    }
    console.log(`UNEXPECTED ${key}`); return route.abort();
  });
  // wsRoute { url, handler }: sockets the page opens are answered by the walk (T-066.5.2, N66g). Playwright routes a socket by an init script, so it
  // must stand before the page's first load: set after it, the page's own WebSocket goes to the network
  if (wsRoute) await ctx.routeWebSocket(wsRoute.url, wsRoute.handler);
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log(`pageerror: ${e}`));
  if (ARCHIVE) watchArchive(page, process.env.SHOTS_DIR, ARCHIVE.ids, ARCHIVE.done);
  await page.goto(base + path, { waitUntil: "load" });
  return { ctx, page, said, gameMoves };
}

async function registerFull(page, { land = "feed", cards = true } = {}) {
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
      // wizard-1 / wizard-2 at 820 and 1440 (no day shot there before): the step element must stand whole in the viewport at that width
      handBad.length = 0;
      const s0 = await step(); await shootAt(page, "wizard-1", 'main[data-screen="intro"]', [820, 1440]); if (await step() !== "1") handBad.push("wizard-1: the step moved while resizing");   // intro-step itself is display: contents (no box)
      await drag(vp.width * 0.8, vp.width * 0.2); const s1 = await step(); await shootAt(page, "wizard-2", 'main[data-screen="intro"]', [820, 1440]); if (s1 !== "2" || await step() !== "2") handBad.push("wizard-2: the step is not 2");
      await drag(vp.width * 0.2, vp.width * 0.8); const s2 = await step();
      check(s0 === "1" && s1 === "2" && s2 === "1", `wizard swipe: step ${s0} → left ${s1} → right ${s2}`);
      check(handBad.length === 0, `wizard-1, wizard-2 shot whole at 820 and 1440 (refused: ${handBad.join("; ")})`);
      // on through the steps, so the archive watcher sees wizard-3..5 (19-21; missing from the shots of 14.11)
      const steps = [];
      for (let k = 0; k < 4; k++) {
        await drag(vp.width * 0.8, vp.width * 0.2); steps.push(await step());
        // the watcher shoots at the current width only: 820 and 1440 by hand, then back to the swipe's width
        // the fifth step is the place inside the intro (wizard-5): it carries no intro-step, so its number is the swipe's own
        const n = steps.at(-1) || (k === 3 ? "5" : null);
        if (process.env.SHOTS_DIR && ["3", "4", "5"].includes(n)) {
          // T-068.3.1: the swipe's own width by hand too; the watcher's tick lost wizard-3 at 390 to the resize below (20261214-041908)
          await page.waitForTimeout(600);
          await page.screenshot({ path: `${process.env.SHOTS_DIR}/wizard-${n}-${vp.width}.png` });
          for (const width of [820, 1440]) {
            await page.setViewportSize({ width, height: width === 820 ? 1180 : 900 }); await page.waitForTimeout(1200);
            await page.screenshot({ path: `${process.env.SHOTS_DIR}/wizard-${n}-${width}.png` });
          }
          await page.setViewportSize(vp); await page.waitForTimeout(300);
        }
      }
      check(steps.slice(0, 3).join(",") === "2,3,4", `wizard swipe on: steps ${steps.join(" → ")} (want 2,3,4 then the fifth)`);
    }
    // the intro's fifth step is the place (wizard-5): no close there, «here» ends it
    if (at === "intro") await page.click('[data-testid="intro-close"], [data-screen="intro"] [data-testid="place-here"]', { timeout: 3000 }).catch(() => null);   // the screen may leave by itself
    else if (at === "place" && land !== "place") await page.click('[data-testid="place-here"]', { timeout: 3000 }).catch(() => null);   // the screen may leave by itself
    else break;
    await page.waitForTimeout(100);
  }
  await page.waitForSelector(`[data-screen="${land}"]`, { timeout: 20000 }).catch(async () => {
    throw new Error(`registerFull: no ${land} after the paper code; on screen: ${await page.evaluate(() => [...document.querySelectorAll("[data-screen],[data-testid]")].slice(0, 14).map((n) => n.getAttribute("data-screen") ?? n.getAttribute("data-testid")).join(",") + " | " + document.body.innerText.slice(0, 200).replace(/\s+/g, " "))}`);
  });
  if (land === "feed" && cards) await page.waitForSelector('[data-testid="cards"] [data-testid="card"]', { timeout: 20000 });   // cards: false for an empty feed (leg AD ad-empty)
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

// N* legs (newly wired screens): each reaches its screens, the watcher (SHOTS_DIR) shoots them and writes seen.tsv; the check then reads
// seen.tsv for the ids. Screens without data-nd4-n (the tour, the ad slots) are shot and written to seen.tsv by the leg itself (handSeen).
const SIZES = [[390, 844], [820, 1180], [1440, 900]];
const wide3 = async (page) => { for (const [width, height] of SIZES) { await page.setViewportSize({ width, height }); await page.waitForTimeout(1400); } await page.setViewportSize({ width: 390, height: 844 }); };
// the window has this width and has drawn it: on a busy box 800 ms alone read the phone's buttons at 820 (run of 26.12, the feed's round «write»)
const drawnAt = async (page, width) => { await page.waitForFunction((w) => innerWidth === w, width, { timeout: 15000 }).catch(() => null); await page.evaluate(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)))); await page.waitForTimeout(800); };
const nav = (page, u) => page.evaluate((x) => { history.pushState({}, "", x); dispatchEvent(new PopStateEvent("popstate", { state: {} })); }, u);
// rwLook: where the page stands and how many of its shown screens wear the redesign (rw/screen.tsx RwScreen); 0 is the old markup, or a blank page
const rwLook = (page) => page.evaluate(() => ({ screen: document.querySelector("[data-screen]")?.getAttribute("data-screen") ?? null,
  rw: [...document.querySelectorAll("main.rw-screen")].filter((e) => e.getBoundingClientRect().height > 0).length, url: location.pathname }));
const seenIds = () => {
  const f = `${process.env.SHOTS_DIR}/seen.tsv`;
  return new Set(existsSync(f) ? readFileSync(f, "utf8").split("\n").map((l) => l.split("\t")[1]).filter(Boolean) : []);
};
// handBad: the by-hand shots that could not be written (no archive table, or the id is not in it); the legs that call handSeen fail on it
const handBad = [];
const handSeen = async (page, id) => {
  if (!process.env.SHOTS_DIR) return true;   // no shots asked: nothing to write, wantSeen is ok too
  if (!ARCHIVE) { handBad.push(`${id}: no archive`); return false; }
  const n = [...ARCHIVE.ids].find(([, v]) => v === id)?.[0], width = page.viewportSize()?.width ?? 0, name = `${id}-${width}`;
  if (n === undefined) { handBad.push(`${id}: not in the archive ids`); return false; }
  if (ARCHIVE.done.has(name)) return true;
  ARCHIVE.done.add(name);
  const { screen, markers } = await pageSeen(page, ARCHIVE.ids);
  await page.screenshot({ path: `${process.env.SHOTS_DIR}/${name}.png` });
  appendFileSync(`${process.env.SHOTS_DIR}/seen.tsv`, `${n}\t${id}\t${width}\t${screen}\thand:${markers}\n`);
  return true;
};
// seenAt: seen.tsv has the id at that width (the third column)
const seenAt = (id, width) => { const f = `${process.env.SHOTS_DIR}/seen.tsv`; return !process.env.SHOTS_DIR || (existsSync(f) && readFileSync(f, "utf8").split("\n").some((l) => { const c = l.split("\t"); return c[1] === id && c[2] === String(width); })); };
// shootAt: the element must be visible and whole inside the viewport at each width; only then is the screen marked seen (handSeen); else handBad
const heightOf = (w) => (w === 390 ? 844 : w === 820 ? 1180 : 900);
const shootAt = async (page, id, sel, widths) => {
  const back = page.viewportSize();
  for (const w of widths) {
    await page.setViewportSize({ width: w, height: heightOf(w) }); await page.waitForTimeout(1300);
    const loc = page.locator(sel).first(), h = heightOf(w);
    const boxNow = async () => (await loc.isVisible().catch(() => false)) ? await loc.boundingBox() : null;
    const fits = (b) => b && b.x >= -1 && b.y >= -1 && b.x + b.width <= w + 1 && b.y + b.height <= h + 1;
    let box = await boxNow();
    for (let i = 0; i < 12 && !fits(box); i++) { await page.waitForTimeout(500); box = await boxNow(); }   // a slow box has not redrawn at the new width yet
    if (box && box.x >= -1 && box.y >= -1 && box.x + box.width <= w + 1 && box.y + box.height <= h + 1) await handSeen(page, id);
    else handBad.push(`${id}@${w}: ${sel} ${box ? `box ${Math.round(box.x)},${Math.round(box.y)} ${Math.round(box.width)}x${Math.round(box.height)} outside ${w}x${h}` : "not visible"}`);
  }
  if (back) { await page.setViewportSize(back); await page.waitForTimeout(300); }
};
// shotReady: the screen at each width in its finished form — `sel` visible, the finite animations done — shot by hand over any shot the watcher took
// on the way (T-066.4); a screen that is not there is handBad, not a shot of something else
const shotReady = async (page, id, sel, widths) => {
  const back = page.viewportSize();
  for (const w of widths) {
    await page.setViewportSize({ width: w, height: heightOf(w) }); await page.waitForTimeout(1300);
    if (!await page.waitForSelector(sel, { state: "visible", timeout: 10000 }).then(() => true).catch(() => false)) { handBad.push(`${id}@${w}: ${sel} not visible`); continue; }
    await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => null))));
    await page.waitForTimeout(300);
    ARCHIVE?.done.delete(`${id}-${w}`); await handSeen(page, id);
  }
  if (back) { await page.setViewportSize(back); await page.waitForTimeout(300); }
};
// T-090: the watcher names a screen by data-nd4-n, the archive's mark, which the redesign has not: the list is asked for only when the shots are
// compared with the archive (ND4_COMPARE=1); without it the leg stands on what it checks on the screen itself
const wantSeen = (ids) => { if (!process.env.SHOTS_DIR || !process.env.ND4_COMPARE) return { ok: true, miss: [] }; const have = seenIds(); const miss = ids.filter((i) => !have.has(i)); return { ok: miss.length === 0, miss }; };
const tableOf = (id, klass, set, state, { over = false, score = {}, playing = true, seat = 1, alone = false, winners } = {}) => ({ id, class: klass, set, seat, is_playing: playing, playing: alone ? 1 : 2, watching: 0, like_count: 0, lines: [],
  seats: [{ seat: 1, name: "Alex", role: "playing" }, ...(alone ? [] : [{ seat: 2, name: "Nikos", role: "playing" }])],
  board: state === null ? null : { seq: 5, state, turn: over ? null : 1, over, score, ...(winners ? { winners } : {}), expires_at: Math.floor(Date.now() / 1000) + 200, pending: null } });
const fakeTable = (page, view) => page.route(new RegExp(`/tables/${view.id}(/seat|/ticket)?$`), (route) => {
  if (!["fetch", "xhr"].includes(route.request().resourceType())) return route.fallback();
  const u = route.request().url();
  return route.fulfill(u.endsWith("/ticket") ? { status: 503, contentType: "application/json", body: JSON.stringify({ error: { code: "unavailable" } }) }
    : { status: 200, contentType: "application/json", body: JSON.stringify(u.endsWith("/seat") ? { seat: view.seat } : view) });
});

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
  if (only("G")) for (const [name, view, tap, expect] of G_TALK) {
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
  // G68 (T-068, owner 13.12): a real talk's game on at 820 is a page of its own beside the rail (archive 120 chat-game-board):
  // it stands to the right of the rail, the rail seen and not under it, the head «Game · <game>» and the peer on their seat (chat-game-page.test.ts);
  // «Back to talk» and the head's back close the game and leave the talk; at 390 the talk's own bar stays (no head of the game's)
  if (only("G68")) {
    const ROW = { kind: "chat", id: "chat-walk", me: "me", key_epoch: 1, rekey_requested: false,
      peer: { key_epoch: 1, identity_id: "peer", identity_public_key: "pk" }, name: "Nino", age: 27, state: "open",
      chat_expires_at: Math.floor(Date.now() / 1000) + 3600, my_span: 60 };
    const { ctx, page } = await open(browser, { base: DEV, game: G_TALK[0][1] }); await registerFull(page);
    const openTalk = async () => { await page.evaluate((row) => globalThis.xor.openChat(row), ROW); await page.waitForSelector('[data-screen="chat"]', { timeout: 15000 }); };
    const openGame = async () => { await page.click('[data-testid="quick-game"]', { timeout: 10000 }); await page.locator('[data-testid="chat-game"][data-stage="playing"]').waitFor({ timeout: 15000 }).catch(() => {}); };
    const look = () => page.evaluate(() => {
      const g = document.querySelector('[data-testid="chat-game"]'), rail = document.querySelector('[data-testid="nav-tablet"]');
      const r = rail?.getBoundingClientRect(), seen = !!(r && r.width > 0 && r.height > 0), b = g?.getBoundingClientRect();
      const top = seen ? document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) : null;
      return { beside: !!(b && seen && r.left < 40 && b.left >= r.right), named: /Nino/.test(g?.textContent ?? ""), stage: g?.getAttribute("data-stage") ?? null,
        title: document.querySelector('[data-testid="game-title"]')?.textContent ?? null, rail: seen, railOnTop: !!(top && rail.contains(top)),
        screen: document.querySelector("main[data-screen]")?.getAttribute("data-screen") ?? null };
    });
    await openTalk(); await openGame(); const narrow = await look();
    await page.click('[data-testid="game-hide"]'); await settle(page);
    await page.setViewportSize({ width: 820, height: heightOf(820) }); await page.waitForTimeout(1300);
    if ((await page.locator('[data-screen="chat"]').count()) === 0) await openTalk();
    await openGame(); const wide = await look();
    await page.click('[data-testid="game-hide"]'); await settle(page); const hidden = await look();
    await openGame(); await page.click('[data-testid="game-back"]', { timeout: 10000 }).catch(() => {}); await settle(page); const backed = await look();
    check(narrow.stage === "playing" && !narrow.rail && narrow.title === null && narrow.named && wide.stage === "playing" && wide.beside && wide.railOnTop
      && /Four in a row/.test(wide.title ?? "") && wide.named && hidden.stage === null && hidden.screen === "chat" && backed.stage === null && backed.screen === "chat",
      `G68 a talk's game at 820 is a page beside the rail, back to the talk by «Back to talk» and back; 390 keeps the talk's bar ${JSON.stringify({ narrow, wide, hidden, backed })}`);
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
    check(at === "chat" && (await page.locator('main[data-screen="chat"] h1').first().textContent({ timeout: 5000 }).catch(() => null)) === "Nino, 27", `C1c Forward onto the chat entry opens it from its row (screen ${at}, url ${new URL(page.url()).pathname}, head ${await page.locator('main[data-screen="chat"] h1').first().textContent().catch(() => null)})`);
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
    // the back is read first, on the chat opened from the feed: a chat opened again after a resize goes back to the inbox
    await page.click('[data-testid="chat-back"]'); await settle(page, "feed");
    const at = await page.locator("main[data-screen]").first().getAttribute("data-screen");
    // newdesign4 chat-ended at the three widths (missing from the shots of 14.11), the chat opened again for them
    if (process.env.SHOTS_DIR) {
      await page.evaluate((row) => globalThis.xor.openChat(row), ROW); await page.waitForSelector('[data-testid="tombstone"]', { timeout: 15000 });
      for (const width of [390, 820, 1440]) {
        await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 }); await page.waitForTimeout(1300);
        if ((await page.locator('[data-testid="tombstone"]').count()) === 0) { await page.evaluate((row) => globalThis.xor.openChat(row), ROW); await page.waitForSelector('[data-testid="tombstone"]', { timeout: 15000 }); }
        await page.screenshot({ path: `${process.env.SHOTS_DIR}/chat-ended-${width}.png` });
      }
    }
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
    const open_ = { chips: await page.locator(".rw-talks-quick").count(), lines: await page.locator('[data-testid="lines"]').count(), propose: await page.locator('[data-testid="game-propose"]').count() };
    await page.click('[data-testid="game-hide"]'); await settle(page);
    const shut = { game: await page.locator('[data-testid="chat-game"]').count(), lines: await page.locator('[data-testid="lines"]').count(), chips: await page.locator(".rw-talks-quick").count() };
    check(open_.propose === 1 && shut.game === 0 && shut.lines === 1 && shut.chips === 1,
      `G2 the game chip opens the game over the lines, «Hide the game» gives them back (open ${JSON.stringify(open_)}, hidden ${JSON.stringify(shut)})`);
    // T-066.6.1: the watcher shoots chat-game (no game yet, «pick a game») only at 390; the archive pair needs 820 and 1440.
    // Shot after the check: past 820 the chat leaves [data-screen="chat"] and a way back to 390 finds no chat (13.12 run)
    for (const w of [820, 1440]) {
      await page.setViewportSize({ width: w, height: heightOf(w) }); await page.waitForTimeout(1300);
      const screen = await page.locator("main[data-screen]").first().getAttribute("data-screen").catch(() => null);
      console.log(`G2 at ${w}: screen ${screen}, game ${await page.locator('[data-testid="game-propose"]').count()}`);
      if ((await page.locator('[data-testid="game-propose"]').count()) === 0) { await page.click('[data-testid="quick-game"]', { timeout: 10000 }); await page.waitForSelector('[data-testid="game-propose"]', { timeout: 10000 }); }
      await shotReady(page, "chat-game", '[data-testid="game-propose"]', [w]);
    }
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
    // T-070.5.3: the first Me on 390 is this leg's; the watcher's tick lands while the tiles still rise (nd4.css .rise: delay 150 + d*80 ms, 0.7 s;
    // 14.12: me-390 showed 2 of the 6), so the frame is shot by hand once the animations are done, after a check of the six tiles (Me.tsx tiles)
    await shotReady(page, "me", '[data-testid="me-restrictions"]', [390]);
    const meTiles = await page.locator('main[data-screen="me"] :is([data-testid="me-hub-visibility"], [data-testid="me-theme"], [data-testid="me-hub-security"], [data-testid="me-away"], [data-testid="me-legal"], [data-testid="me-restrictions"])')
      .evaluateAll((els) => els.filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).opacity === "1"; }).length);
    check(meTiles === 6, `4 the me-390 frame shows the six tiles of the archive sheet (125), found ${meTiles}`);
    await page.click('[data-testid="me-hub-security"]'); await page.waitForSelector('[data-testid="me-move"]');
    await page.click('[data-testid="me-move"]'); await page.waitForSelector('[data-screen="departure"]');
    // screen 138 departure-1: the archive's head and the three rows of what the move does
    // T-070.5.7: by hand (shotReady) in the start state (the head, the rows, «Enter your PIN»): a bare screenshot here left seen.tsv to the watcher,
    // which shot departure-1 later at 390 on the code (departure:start after the PIN) and at 820/1440 on «claimed» (leg N66md)
    handBad.length = 0;
    await shotReady(page, "departure-1", 'main[data-screen="departure"][data-state="start"]:has([data-testid="move-head"]):has([data-testid="move-go"])', [820, 1440, 390]);
    check(handBad.length === 0, `138 departure-1 shot by hand in its start state at 390/820/1440 (refused: ${handBad.join("; ")})`);
    const head138 = await page.locator('[data-testid="move-head"]').allTextContents();
    const rows138 = await page.locator('[data-testid^="move-row-"]').allTextContents();
    check(head138.length === 1 && head138[0].startsWith("Move sosedAlmost everything comes along.") && rows138.join(" | ") === "This deviceforgets you | New devicetalks come along | Keyssafety codes stay | Stays behindmessage history, PIN; place, theme and language stay on this device",
      `138 departure head «${head138.join()}», rows «${rows138.join(" | ")}»`);
    // T-075.4: at 390 the pad's keys are 44 px and the last row may sit below the frame; the screen scrolls to it, the keys are whole in 390×844 and clickable
    {
      await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(500);
      const key0 = page.locator('main[data-screen="departure"] [data-testid="pad-0"]'), keyBack = page.locator('main[data-screen="departure"] [data-testid="pad-back"]');
      let note = "";
      try {
        // a real wheel over the screen, as a finger would: scrollIntoView also scrolls an overflow:hidden box, the wheel does not
        await page.evaluate(() => document.querySelectorAll('main[data-screen="departure"] *').forEach((e) => { e.scrollTop = 0; }));
        const pre = await key0.boundingBox();
        await page.mouse.move(195, 420); await page.mouse.wheel(0, 800); await page.waitForTimeout(600);
        const moved = await page.evaluate(() => [...document.querySelectorAll('main[data-screen="departure"], main[data-screen="departure"] *')].filter((e) => e.scrollTop > 0).map((e) => `${e.tagName.toLowerCase()}.${String(e.className).replace(/ /g, ".")}:${Math.round(e.scrollTop)}/${e.scrollHeight - e.clientHeight} overflow-y ${getComputedStyle(e).overflowY}`).join(","));
        const b0 = await key0.boundingBox(), bb = await keyBack.boundingBox();
        const whole = (b) => !!b && b.x >= 0 && b.y >= 0 && b.x + b.width <= 390 && b.y + b.height <= 844;
        const fmt = (b) => (b ? `${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)}` : "none");
        note = `«0» ${fmt(b0)} (before the wheel ${fmt(pre)}), «⌫» ${fmt(bb)} in 390x844, scrolled: ${moved || "nothing"}`;
        let clickable = true, why = "";
        try { await key0.click({ trial: true, timeout: 3000 }); await keyBack.click({ trial: true, timeout: 3000 }); } catch (e) { clickable = false; why = String(e.message).split("\n")[0]; }
        check(whole(b0) && whole(bb) && clickable, `138 departure at 390: the pad's last row scrolls into the frame by the wheel and is clickable (${note}${clickable ? "" : `; trial click: ${why}`})`);
      } catch (e) { check(false, `138 departure at 390: the pad's last row cannot be scrolled to by the wheel (${String(e.message).split("\n")[0]})`); }
    }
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
  // L9e. The unlock gate refuses a wrong PIN (archive 7 unlock-error, Unlock.tsx). The stub node takes the first PIN
  // proof as the true one, so: the right PIN after one reload, then a second reload, a wrong PIN, the right one.
  if (only("L9e")) {
    const { ctx, page } = await open(browser, { base: DEV }); await registerFull(page);
    const gate = async () => { await page.reload(); return page.waitForSelector('[data-screen="unlock"]', { timeout: 20000 }).then(() => true).catch(() => false); };
    handBad.length = 0;
    const first = await gate();
    if (first) await shootAt(page, "unlock", 'main[data-screen="unlock"]', [820, 1440]);   // the gate at 820 and 1440 (no day shot there before)
    check(first && handBad.length === 0, `L9e the unlock gate shot whole at 820 and 1440 (refused: ${handBad.join("; ")})`);
    if (first) for (const d of PIN) await page.click(`[data-testid="pad-${d}"]`);
    await page.waitForSelector('[data-screen="unlock"]', { state: "detached", timeout: 20000 }).catch(() => null);
    const second = await gate(); if (second) for (const d of "111111") await page.click(`[data-testid="pad-${d}"]`);
    // the refusal is its own screen: Unlock.tsx draws data-screen="unlock-error" (no testid "error" in the archive's markup)
    const refused = second && await page.waitForSelector('[data-screen="unlock-error"]', { timeout: 20000 }).then(() => true).catch(() => false);
    if (refused && process.env.SHOTS_DIR) {
      for (const width of [820, 1440, 390]) {
        await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 });
        await page.waitForTimeout(1500); await page.screenshot({ path: `${process.env.SHOTS_DIR}/unlock-error-${width}.png` });
      }
    }
    // archive 8 forget-confirm: «⋯» on the gate, shot, «Cancel» back to the gate (Unlock.tsx ForgetConfirm); nothing is forgotten
    const forget = refused && await page.click('[data-testid="forget"]', { timeout: 5000 }).then(() => page.waitForSelector('[data-screen="forget-confirm"]', { timeout: 10000 })).then(() => true).catch(() => false);
    if (forget && process.env.SHOTS_DIR) for (const width of [820, 1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 }); await page.waitForTimeout(1300);
      await page.screenshot({ path: `${process.env.SHOTS_DIR}/forget-confirm-${width}.png` });
    }
    const back = forget && await page.click('[data-testid="forget-cancel"]').then(() => page.waitForSelector('[data-screen^="unlock"]', { timeout: 10000 })).then(() => true).catch(() => false);
    check(forget && back, `L9e «⋯» on the gate asks before forgetting, «Cancel» comes back (asked ${forget}, back ${back})`);
    if (refused) for (const d of PIN) await page.click(`[data-testid="pad-${d}"]`);
    const opened = refused && await page.waitForSelector('[data-screen^="unlock"]', { state: "detached", timeout: 20000 }).then(() => true).catch(() => false);
    check(first && refused && opened, `L9e the unlock gate refuses a wrong PIN and opens on the right one (gate ${first}/${second}, refused ${refused}, opened ${opened})`);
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
      const row = await page.waitForSelector('[data-screen="locked"] .rw-pin[data-bad]', { timeout: 25000 }).then(() => true).catch(() => false);
      shook = shook || row;
      said = await page.locator('[data-screen="locked"]').first().innerText().then((t) => t.replace(/\s+/g, " ").slice(0, 160)).catch(() => null);
      // kshake waits 1 s and runs .45 s: the shot lands inside it
      if (row && process.env.SHOTS_DIR) { await page.waitForTimeout(1150); const path = `${process.env.SHOTS_DIR}/locked-shake-${width}.png`; await page.screenshot({ path }); shots.push(path); }
      await page.waitForSelector('[data-screen="locked"] .rw-pin[data-bad]', { state: "detached", timeout: 5000 }).catch(() => null);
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
    const tiles = sheet ? await page.locator('[data-testid="table-menu"] button').count() : 0;
    // the way out alone wears the outline of what cannot be undone (rw/blocks.tsx Square tone)
    const tinted = sheet && await page.locator('[data-testid="table-stand"][data-tone="danger"]').count() === 1 && await page.locator('[data-testid="table-menu"] [data-tone="danger"]').count() === 1;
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
    const row = page.locator('[data-screen="reset"] .rw-list:has([data-testid="reset-code"]) > .rw-row'), inkOf = (l) => l.evaluate((e) => getComputedStyle(e).color, null, { timeout: 5000 }).catch(() => null);
    const rows = head ? await row.count() : 0;
    const inks = head ? [await inkOf(page.locator('[data-testid="reset-code"]')), await inkOf(row.first())] : [null, null];
    const tinted = inks[0] !== null && inks[1] !== null && inks[0] !== inks[1];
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
    // owner 12.11 «переходы … анимацию»: the base screen enters with a rise, on its panel (rw.css .layer-screen … > .rw-pane)
    const enter = await page.evaluate(() => { const el = document.querySelector('[data-screen="splash"] .rw-pane'); return el ? { name: getComputedStyle(el).animationName, parent: el.parentElement?.className ?? "" } : null; });
    check(enter?.name === "rw-rise", `1 the splash enters with «${enter?.name}» (parent «${enter?.parent}»)`);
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
    const seats = start ? await page.locator('[data-testid="table-start"] [data-testid^="start-seat-"]').count() : 0;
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
    const startRail = await page.locator('main[data-screen="table"] [data-testid="nav-tablet"]').first().boundingBox({ timeout: 3000 }).catch(() => null);
    await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(500);
    check(!!startRail && startRail.width > 40 && startRail.x < 40, `820 the table's start screen has the archive's rail (${startRail ? `${Math.round(startRail.x)}+${Math.round(startRail.width)}` : "none"})`);
    check(start && seats === 2 && short && full && backShort && backTable, `160 a table before its first move (${start}, seats ${seats} of 2), Rules → short (${short}) → full (${full}) → back (${backShort}) → back to the table (${backTable})`);
    await ctx.close();
  }
  // 94/102. A round over shows the archive's result card (game-over.gen.tsx), a watcher the eye pill (game-watch.gen.tsx), and
  // neither shows the other's (GOALS §7 session 2); SHOTS_DIR set: game-over-, game-watch-<width>.png
  // G12 (GOALS §7 session 6, 14.11): every game's start, short rules and full rules at 390/820/1440, so the archive's
  // <game>-start/-rules/-full-rules are shot by the watcher (SHOTS_DIR) for nd4-compare.py; without it only the walk checks
  if (only("G12")) {
    const { ctx, page } = await open(browser); await registerFull(page);
    const widths = async () => { for (const width of [390, 820, 1440]) { await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 }); await page.waitForTimeout(process.env.ND4_COMPARE === "1" ? 1300 : 250); } await page.setViewportSize({ width: 390, height: 844 }); };   // the long wait is for the watcher's shots
    const reached = [], summed = [], heads = [], overPieces = {};
    for (const game of Object.keys(G12)) {
      await page.evaluate((id) => { history.pushState({}, "", `/table/${id}`); dispatchEvent(new PopStateEvent("popstate", { state: {} })); }, `g-${game}`);
      if (!(await page.waitForSelector(`[data-nd4-game="${game}"] [data-testid="table-start"]`, { timeout: 15000 }).then(() => true).catch(() => false))) {
        const at = await page.evaluate(() => [location.pathname, [...document.querySelectorAll("[data-screen]")].map((e) => `${e.getAttribute("data-screen")}/${e.getAttribute("data-nd4-game") ?? ""}`).join(",")]);
        console.log(`  G12 ${game}: no start — at ${at[0]}, screens ${at[1]}`); continue; }
      await widths(); await page.click('[data-testid="start-rules"]');
      if (!(await page.waitForSelector('[data-testid="rules-short"]', { timeout: 10000 }).then(() => true).catch(() => false))) continue;
      await widths(); await page.click('[data-testid="rules-more"]');
      if (!(await page.waitForSelector('[data-testid="rules-full"]', { timeout: 10000 }).then(() => true).catch(() => false))) continue;
      await widths();
      await page.evaluate((id) => { history.pushState({}, "", `/table/${id}`); dispatchEvent(new PopStateEvent("popstate", { state: {} })); }, `w-${game}`);
      if (!(await page.waitForSelector(`[data-nd4-game="${game}"] [data-testid="table-waiting"], [data-nd4-game="${game}"][data-nd4-step="wait"] [data-testid="table-start"]`, { timeout: 15000 }).then(() => true).catch(() => false))) { console.log(`  G12 ${game}: no wait screen`); continue; }
      await widths();
      for (const [pre, step] of [["t", "turn"], ["o", "over"]]) {
        await page.evaluate((id) => { history.pushState({}, "", `/table/${id}`); dispatchEvent(new PopStateEvent("popstate", { state: {} })); }, `${pre}-${game}`);
        const at = await page.waitForSelector(`[data-nd4-game="${game}"][data-nd4-step="${step}"]`, { timeout: 15000 }).then(() => true).catch(() => false);
        if (!at) { console.log(`  G12 ${game}: no ${step} screen`); continue; }
        // the archive's turn sheet shows a picked piece and its aim (G12_AIM): pick, then aim once (twice would flick)
        if (step === "turn" && G12_AIM[game]) for (const id of G12_AIM[game]) await page.click(`[data-testid="pc-${id}"]`, { timeout: 8000 }).catch(() => console.log(`  G12 ${game}: no piece ${id}`));
        if (step === "turn" && G12_AIM[game]) check((await page.locator('[data-testid="aim"]').count()) === 1, `G12 ${game}-turn: the archive's aim line drawn from ${G12_AIM[game].join(" to ")}`);
        if (step === "over" && G12_OVER[game]) overPieces[game] = await page.locator('[data-testid="four"] .tg-cell[data-stand="mine"], [data-testid="four"] .tg-cell[data-stand="theirs"]').count();
        // the head: the table's name, the game small beside it (Table.tsx bar); each game says its own word, so the twelve must differ
        if (step === "turn") { const [name, word] = await page.locator("main h1 > span").first().evaluate((e) => [e.firstChild?.textContent ?? "", e.querySelector("small")?.textContent ?? ""], null, { timeout: 5000 }).catch(() => ["", ""]);
          heads.push([game, name === "table" && word !== "" && !heads.some(([, , was]) => was === word), word]); }
        await widths();
      }
      // <game>-summary: a tap on the over banner (Table.tsx over-open; SCREENS_spec.md:653, two screens at the round's end)
      await page.click(`[data-nd4-game="${game}"] [data-testid="over-open"]`, { timeout: 8000 }).catch(() => {});
      if (await page.waitForSelector(`[data-nd4-game="${game}"][data-nd4-step="summary"] [data-testid="over-rematch"]`, { state: "visible", timeout: 8000 }).then(() => true).catch(() => false)) { await page.waitForTimeout(1200); await widths(); summed.push(game); }   // the rows rise in (.rise, up to ~1.1 s)
      else console.log(`  G12 ${game}: no summary screen`);
      reached.push(game);
    }
    check(overPieces.four === 10, `G12 four-over draws sheet 240's position: ${overPieces.four ?? "no"} pieces of 10`);
    check(heads.length === Object.keys(G12).length && heads.every(([, ok]) => ok), `G12 every game's turn is headed by the table's name and its own game (${heads.map(([, , w]) => w).join(", ")}): ${heads.filter(([, ok]) => ok).length} of ${Object.keys(G12).length} (${heads.filter(([, ok]) => !ok).map(([g]) => g)})`);
    check(summed.length === reached.length, `G12 every game's summary opens from the over banner: ${summed.length} of ${reached.length} (${reached.filter((g) => !summed.includes(g))})`);
    check(reached.length === Object.keys(G12).length, `G12 every game's start, rules, full rules and wait open: ${reached.length} of ${Object.keys(G12).length} (${Object.keys(G12).filter((g) => !reached.includes(g))})`);
    await ctx.close();
  }
  // R (GOALS §7 session 6, 14.11): every app route (app/src/router.ts ROUTES) opened after the registration, at 390/820/1440,
  // so the watcher (SHOTS_DIR) shoots whichever archive screen each draws; a route that draws nothing is said, not failed on
  if (only("R")) {
    const { ctx, page } = await open(browser); await registerFull(page);
    const drawn = [], blank = [];
    for (const at of ROUTE_WALK) {
      const [path, state] = Array.isArray(at) ? at : [at, {}];
      // 73 spot-live: the sheet's spot and code (kypros-*.html screen 73: «Warehouse · Saturday», 46 of 300 in till 6:00, a new code in
      // 0:36); /spots is not in NODE_PATH, unanswered it drew «new code in NaN:NaN» (12.12). Only for this route: spot-mine and spot-pin keep theirs
      // a regex: the glob «**/spots/sp1**» caught /spots/sp1 but not /spots/sp1/live (its «**» stops at the slash: 12.12, the live code came from the preview as HTML)
      const SPOT_LIVE_URL = /\/spots\/sp1(\/live)?(\?.*)?$/;
      const live = path === "/spots/live/sp1" ? async (route) => {
        if (!["fetch", "xhr"].includes(route.request().resourceType())) return route.fallback();
        const u = new URL(route.request().url()).pathname, now = Math.floor(Date.now() / 1000), six = new Date(); six.setHours(6, 0, 0, 0); if (six.getTime() / 1000 < now) six.setDate(six.getDate() + 1);
        const body = u.endsWith("/live") ? { id: "sp1", code: "WAREHOUSE6", expires_at: now + 36 } : { id: "sp1", mine: true, pinned: null, name: "Warehouse · Saturday", inside: 46, cap: 300, ends_at: Math.floor(six.getTime() / 1000) };
        return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
      } : null;
      if (live) await page.route(SPOT_LIVE_URL, live);
      await page.evaluate(([p, s]) => { history.pushState(s, "", p); dispatchEvent(new PopStateEvent("popstate", { state: s })); }, [path, state]);
      await page.waitForTimeout(800);
      for (const width of [390, 820, 1440]) { await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 }); await page.waitForTimeout(1300); }
      // 73: the watcher shot it as it rose (QR, countdown and «Full screen» not yet in: 12.12); with the code in, again once settled
      if (live && process.env.SHOTS_DIR && ARCHIVE && await page.waitForSelector('main[data-screen="spot-live"][data-state="ready"]', { timeout: 10000 }).then(() => true).catch(() => false))
        for (const width of [390, 820, 1440]) {
          await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 }); await page.waitForTimeout(800);
          await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => null))));
          ARCHIVE.done.delete(`spot-live-${width}`); await handSeen(page, "spot-live");
        }
      await page.setViewportSize({ width: 390, height: 844 });
      const names = await page.evaluate(() => [...document.querySelectorAll("[data-screen], [data-nd4-n]")].filter((e) => e.getBoundingClientRect().height > 0).map((e) => e.getAttribute("data-screen") ?? `n${e.getAttribute("data-nd4-n")}`).join(","));
      console.log(`  R ${path} → ${names}`);
      if (live) await page.unroute(SPOT_LIVE_URL, live);
      (names ? drawn : blank).push(path);
    }
    for (const path of LINK_WALK) {
      const tab = await open(browser);
      await tab.page.goto(new URL(path, page.url()).href).catch(() => {});
      await tab.page.waitForTimeout(1500);
      for (const width of [390, 820, 1440]) { await tab.page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 }); await tab.page.waitForTimeout(1300); }
      const names = await tab.page.evaluate(() => [...document.querySelectorAll("[data-screen], [data-nd4-n]")].filter((e) => e.getBoundingClientRect().height > 0).map((e) => e.getAttribute("data-screen") ?? `n${e.getAttribute("data-nd4-n")}`).join(","));
      console.log(`  R ${path} (cold) → ${names}`);
      (names ? drawn : blank).push(path);
      // the tab closes right after 1440: the watcher's shot of arrival-1 there came only by luck (missing 12.12 03:47) — by hand, as game-chat
      if (path === "/arrival" && process.env.SHOTS_DIR && names.split(",").includes("arrival") && !seenAt("arrival-1", 1440)) { await tab.page.waitForTimeout(1500); await handSeen(tab.page, "arrival-1"); }
      await tab.ctx.close();
    }
    console.log(`  R drew a screen on ${drawn.length} of ${ROUTE_WALK.length + LINK_WALK.length} routes; none on: ${blank.join(" ")}`);
    check(drawn.length > 0, `R routes open: ${drawn.length} of ${ROUTE_WALK.length}`);
    await ctx.close();
  }
  // F (GOALS §7 session 6, 14.11): the feed's own states (docs/newdesign4 40–42) at 390/820/1440 for the watcher; Feed.tsx
  // names each by data-nd4-id, which is also what this leg waits for
  if (only("F")) for (const [feed, id] of [["empty", "feed-empty"], ["error", "feed-error"], ["slow", "feed-loading"]]) {
    // registerFull ends by waiting for the feed's cards: none come in these states, so its wait is let go
    const { ctx, page } = await open(browser, { feed }); await registerFull(page).catch(() => {});
    const seen = await page.waitForSelector(`[data-nd4-id="${id}"]`, { timeout: 15000 }).then(() => true).catch(() => false);
    if (seen) for (const width of [390, 820, 1440]) { await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 }); await page.waitForTimeout(1300); }
    check(seen, `F the feed ${feed}: ${id} stands`);
    await ctx.close();
  }
  // CM. Archive screens drawn by generated parts with no data-nd4-n, so the watcher cannot see them; shot by hand:
  // 44 empty-panel (the feed at 1440, nothing open: the right panel's empty face) and 54 card-more (the card's «…»)
  if (only("CM")) {
    const { ctx, page } = await open(browser); await registerFull(page);
    const shoot3 = async (id, widths = [820, 1440, 390]) => { if (!process.env.SHOTS_DIR) return;
      for (const width of widths) { await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 }); await page.waitForTimeout(1300);
        await page.screenshot({ path: `${process.env.SHOTS_DIR}/${id}-${width}.png` }); }
      await page.setViewportSize({ width: 390, height: 844 }); };
    const nothingOpen = await onFeed(page) && (await cardOpen(page)) === 0;
    if (nothingOpen) await shoot3("empty-panel", [1440]);
    console.log("NOT AT 390, 820: empty-panel: the empty right pane is drawn only from --bp-desktop (shell/App.tsx:154 useWide, :486-488 pane = EmptyPane; shell/EmptyPane.tsx:1)");
    await tile(page, 1).click(); await page.waitForSelector('[data-screen="card"]', { timeout: 15000 });
    await page.click('[data-testid="more-menu"]');
    const sheet = await page.waitForSelector('[data-testid="card-more"]', { timeout: 10000 }).then(() => true).catch(() => false);
    if (sheet) await shoot3("card-more");
    check(nothingOpen && sheet, `CM the feed with nothing open (${nothingOpen}) and the card's «…» (${sheet}) stand`);
    await ctx.close();
  }
  // LO. The author's own lost notice opened from the feed (lost-open), «…» asked and confirmed: it is found (lost-found)
  if (only("LO")) {
    const { ctx, page } = await open(browser, { feed: "lost" }); await registerFull(page);
    await page.evaluate(() => { history.pushState({}, "", "/feed"); dispatchEvent(new PopStateEvent("popstate", { state: {} })); });
    const seen = {};
    seen["lost-feed"] = await page.waitForSelector('[data-testid="card"][data-id="lw1"]', { timeout: 15000 }).then(() => true).catch(() => false);
    // newdesign4 64 lost-feed: the lost notice as a feed tile, before it is opened
    if (seen["lost-feed"] && process.env.SHOTS_DIR) for (const width of [820, 1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 }); await page.waitForTimeout(1300);
      await page.screenshot({ path: `${process.env.SHOTS_DIR}/lost-feed-${width}.png` }); }
    await page.locator('[data-testid="card"][data-id="lw1"] [data-testid="card-open"]').click({ timeout: 10000 }).catch(() => {});
    seen["lost-open"] = await page.waitForSelector('[data-screen="lost"]', { timeout: 10000 }).then(() => true).catch(() => false);
    const shoot = async (id) => { if (process.env.SHOTS_DIR) for (const width of [820, 1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 }); await page.waitForTimeout(1300);
      await page.screenshot({ path: `${process.env.SHOTS_DIR}/${id}-${width}.png` }); } };
    if (seen["lost-open"]) {
      // T-070.5.7: 66 lost-open is a neighbour's notice (sheet 66: «I saw him here», the message button, data-state open); the author's own (mine)
      // is the found flow below. The seen marks of lw1 are a neighbour's for the three shots (3 marks, as «seen by neighbours · 3»), then the route goes.
      const at = (when, ago, where) => ({ id: `sm-${when}`, when, created_at: Math.floor(Date.now() / 1000) - ago, where });
      const asNeighbour = (route) => ["fetch", "xhr"].includes(route.request().resourceType())
        ? route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ mine: false, items: [at("now", 60, "by the bakery"), at("15m", 900, "by the bakery"), at("1h", 3600, "near Molos")] }) })
        : route.fallback();
      const seenUrl = /\/feed\/lw1\/seen(\?.*)?$/;
      await page.route(seenUrl, asNeighbour);
      handBad.length = 0;
      // per width: size first, then open the notice (a resize dropped the card back to the feed: all three shots were the feed, 14.11)
      for (const width of [820, 1440, 390]) {
        await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 });
        await page.evaluate(() => { history.pushState({}, "", "/feed"); dispatchEvent(new PopStateEvent("popstate", { state: {} })); });
        await page.locator('[data-testid="card"][data-id="lw1"] [data-testid="card-open"]').click({ timeout: 10000 }).catch(() => {});
        const on = await page.waitForSelector('[data-screen="lost"] [data-testid="lost-text"]', { state: "visible", timeout: 10000 }).then(() => true).catch(() => false);
        await page.waitForTimeout(1300);
        // in the viewport, not only in the DOM (the shots showed the feed while the selector passed, 14.11)
        const box = await page.locator('[data-screen="lost"] [data-testid="lost-text"]').first().boundingBox().catch(() => null);
        console.log(`  LO lost-open ${width} box ${JSON.stringify(box)} url ${page.url()}`);
        seen[`lost-open-${width}`] = on && !!box && box.y >= 0 && box.y + box.height <= (width === 390 ? 844 : width === 820 ? 1180 : 900);
        if (on) await shotReady(page, "lost-open", 'main[data-screen="lost"][data-state="open"]:has([data-testid="lost-mark"]:nth-child(3))', [width]);
      }
      check(handBad.length === 0, `66 lost-open shot by hand as a neighbour's notice with its 3 marks at 820/1440/390 (refused: ${handBad.join("; ")})`);
      await page.unroute(seenUrl, asNeighbour);
      await page.evaluate(() => { history.pushState({}, "", "/feed"); dispatchEvent(new PopStateEvent("popstate", { state: {} })); });
      await page.locator('[data-testid="card"][data-id="lw1"] [data-testid="card-open"]').click({ timeout: 10000 }).catch(() => {});
      await page.waitForSelector('main[data-screen="lost"][data-state="mine"]', { timeout: 10000 }).catch(() => {});
      for (let i = 0; i < 2; i++) { await page.click('[data-testid="lost-menu"]', { timeout: 5000 }).catch(() => {}); await page.waitForTimeout(400); }
      seen["lost-found"] = await page.waitForSelector('[data-screen="lost-found"]', { timeout: 10000 }).then(() => true).catch(() => false);
      if (seen["lost-found"]) await shoot("lost-found");
    }
    if (!seen["lost-found"]) console.log(`  LO url ${page.url()} screens ${JSON.stringify(await page.$$eval("[data-screen]", (e) => e.map((x) => x.getAttribute("data-screen"))))}`);
    await ctx.close();
    check(Object.values(seen).every(Boolean) && Object.keys(seen).length === 6, `LO lost notice opened and marked found: ${JSON.stringify(seen)}`);
  }
  // LK. review-panel 15.11: 66 hides the feed with display:none; closing it gives the feed back where it was, scroll and focus
  if (only("LK")) {
    const { ctx, page } = await open(browser, { feed: "lostdeep" }); await registerFull(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => { history.pushState({}, "", "/feed"); dispatchEvent(new PopStateEvent("popstate", { state: {} })); });
    const tile = page.locator('[data-testid="card"][data-id="lw9"] [data-testid="card-open"]');
    await tile.waitFor({ timeout: 15000 }).catch(() => {});
    await tile.scrollIntoViewIfNeeded().catch(() => {}); await page.waitForTimeout(600);
    const scrolled = () => page.evaluate(() => Math.max(document.scrollingElement?.scrollTop ?? 0, ...[...document.querySelectorAll('[data-screen="feed"] *')].map((e) => e.scrollTop)));
    const before = await scrolled();
    await tile.click({ timeout: 10000 }).catch(() => {});
    const opened = await page.waitForSelector('[data-screen="lost"]', { timeout: 10000 }).then(() => true).catch(() => false);
    await page.goBack().catch(() => {});
    await page.waitForSelector('[data-screen="feed"]:visible', { timeout: 10000 }).catch(() => {});
    await page.waitForTimeout(600);
    const after = await scrolled();
    const focused = await page.evaluate(() => document.activeElement?.closest('[data-testid="card"]')?.getAttribute("data-id") ?? null);
    await ctx.close();
    check(opened && before > 200 && Math.abs(after - before) <= 4 && focused === "lw9", `LK feed back where it was after 66: opened ${opened}, scroll ${before} -> ${after}, focus on ${focused}`);
  }
  // PW. newdesign4 29 place-map-wider: the feed was widened at the saved place, then the place's map says so (place-wider)
  if (only("PW")) {
    const { ctx, page } = await open(browser, { feed: "wider" }); await registerFull(page);
    const go = (path) => page.evaluate((u) => { history.pushState({}, "", u); dispatchEvent(new PopStateEvent("popstate", { state: {} })); }, path);
    await go("/feed");
    const seen = {};
    seen["feed-widened"] = await page.waitForSelector('[data-testid="feed-widened"]', { timeout: 15000 }).then(() => true).catch(() => false);
    for (const width of [820, 1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 });
      await go("/place");
      await page.click('[data-testid="place-map-open"]', { timeout: 10000 }).catch(() => {});
      seen[`place-map-wider-${width}`] = await page.waitForSelector('[data-testid="place-wider"]', { state: "visible", timeout: 10000 }).then(() => true).catch(() => false);
      await page.waitForTimeout(1300);
      if (seen[`place-map-wider-${width}`] && process.env.SHOTS_DIR) await page.screenshot({ path: `${process.env.SHOTS_DIR}/place-map-wider-${width}.png` });
      await go("/feed"); await page.waitForTimeout(800);
    }
    if (!seen["place-map-wider-390"]) console.log(`  PW url ${page.url()} screens ${JSON.stringify(await page.$$eval("[data-screen]", (e) => e.map((x) => x.getAttribute("data-screen"))))}`);
    await ctx.close();
    check(Object.values(seen).every(Boolean) && Object.keys(seen).length === 4, `PW the widened feed's note on the place map: ${JSON.stringify(seen)}`);
  }
  // NS. newdesign4 32 nearby-scroll: a phone feed scrolled down keeps the place in reach. The archive's slim line is the feed's own head now: it stands
  // before the part that scrolls (Feed.tsx, feed-scroll.test.ts «32»), so the place is on top of the screen, says where, and a press opens the radius
  if (only("NS")) {
    const { ctx, page } = await open(browser, { feed: "long" }); await registerFull(page);
    await page.evaluate(() => { history.pushState({}, "", "/feed"); dispatchEvent(new PopStateEvent("popstate", { state: {} })); });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForSelector('[data-testid="card"][data-id="ph-24"]', { state: "attached", timeout: 15000 }).catch(() => {});
    const named = await page.locator('[data-testid="feed-where"]').innerText({ timeout: 5000 }).catch(() => "");   // the stand's place, before the scroll
    await page.mouse.move(195, 500);
    for (let i = 0; i < 6; i++) { await page.mouse.wheel(0, 200); await page.waitForTimeout(120); }
    await page.waitForTimeout(800);
    const place = await page.evaluate(() => {
      const b = document.querySelector('[data-testid="radius-open"]'), r = b?.getBoundingClientRect(), kinds = document.querySelector('[data-testid="feed-kinds"]');
      const seen = !!r && r.width > 0 && r.height > 0 && r.top >= 0 && r.bottom <= innerHeight && b.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2));
      return { scrolled: Math.round(document.querySelector(".k-feed-panel")?.scrollTop ?? 0), seen, says: document.querySelector('[data-testid="feed-where"]')?.textContent ?? "", kinds: !!kinds };
    });
    const down = place.scrolled > 200 && place.seen && named !== "" && place.says.trim() === named.trim() && !place.kinds;
    if (down && process.env.SHOTS_DIR) await page.screenshot({ path: `${process.env.SHOTS_DIR}/nearby-scroll-390.png` });
    await page.click('[data-testid="radius-open"]', { timeout: 5000 }).catch(() => {});
    const sheet = await page.waitForSelector('[data-testid="radius-sheet"]', { state: "visible", timeout: 8000 }).then(() => true).catch(() => false);
    await ctx.close();
    console.log("NOT AT 820, 1440: nearby-scroll: the archive draws it for the phone only");
    check(down && sheet, `NS a long feed scrolled down keeps the place in reach (${JSON.stringify(place)}), a press on it opens the radius (${sheet})`);
  }
  // SF. A spot from inside (75 spot-feed): /spot/<id> after the seat; /spots is not in NODE_PATH, the leg answers it
  if (only("SF")) {
    const { ctx, page } = await open(browser, {}); await registerFull(page);
    const now = Math.floor(Date.now() / 1000);
    await page.route("**/spots/**", (route) => { if (!["fetch", "xhr"].includes(route.request().resourceType())) return route.fallback();
      const u = new URL(route.request().url()).pathname;
      const body = u.endsWith("/messages") ? { items: [{ id: "sm1", text: "Two seats free by the window", created_at: now - 600, mine: false }, { id: "sm2", text: "Anyone for backgammon?", created_at: now - 120, mine: true }] }
        : { id: "sp1", name: "Kafeneio", ends_at: now + 3 * 3600, inside: 4 };
      return route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) }); });
    const seen = {};
    for (const width of [820, 1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 });
      await page.evaluate(() => { history.pushState({}, "", "/spot/sp1"); dispatchEvent(new PopStateEvent("popstate", { state: {} })); });
      const on = await page.waitForSelector('[data-screen="spot-feed"][data-state="ready"]', { state: "visible", timeout: 15000 }).then(() => true).catch(() => false);
      await page.waitForTimeout(1300);
      const box = await page.locator('[data-screen="spot-feed"]').first().boundingBox().catch(() => null);
      seen[width] = on && !!box && box.y < 200;
      if (!seen[width]) console.log(`  SF ${width} box ${JSON.stringify(box)} url ${page.url()} screens ${JSON.stringify(await page.$$eval("[data-screen]", (e) => e.map((x) => x.getAttribute("data-screen") + ":" + x.getAttribute("data-state"))))}`);
      if (seen[width] && process.env.SHOTS_DIR) await page.screenshot({ path: `${process.env.SHOTS_DIR}/spot-feed-${width}.png` });
    }
    await ctx.close();
    check(Object.values(seen).every(Boolean), `SF spot feed from inside: ${JSON.stringify(seen)}`);
  }
  // OG. A talk whose offer is gone (112 offer-gone): the inbox row carries my_consent "gone"
  if (only("OG")) {
    const { ctx, page } = await open(browser, { inbox: "gone" }); await registerFull(page);
    const seen = {};
    for (const width of [820, 1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 });
      await page.evaluate(() => { history.pushState({}, "", "/inbox"); dispatchEvent(new PopStateEvent("popstate", { state: {} })); });
      await page.locator('[data-testid="match"][data-id="m1"] [data-testid="open-match"]').first().click({ timeout: 10000 }).catch(() => {});
      // the offer that is gone (MatchWaiting.tsx data-gone="yes"): it says so, has the way to the talks, and no line to write
      const on = await page.waitForSelector('[data-gone="yes"] [data-testid="tombstone"]', { state: "visible", timeout: 15000 }).then(() => true).catch(() => false);
      await page.waitForTimeout(1300);
      const box = await page.locator('[data-gone="yes"] [data-testid="tombstone"]').first().boundingBox({ timeout: 3000 }).catch(() => null);
      const out = await page.locator('[data-gone="yes"] [data-testid="to-inbox"]').first().isVisible().catch(() => false), field = await page.locator('[data-testid="queued-line"]').count();
      seen[width] = on && !!box && box.y < 200 && out && field === 0;
      if (!seen[width]) console.log(`  OG ${width} box ${JSON.stringify(box)} to-inbox ${out} field ${field} url ${page.url()} screens ${JSON.stringify(await page.$$eval("[data-screen],[data-pane]", (e) => e.map((x) => x.getAttribute("data-screen") || x.getAttribute("data-pane"))))}`);
      if (seen[width] && process.env.SHOTS_DIR) await page.screenshot({ path: `${process.env.SHOTS_DIR}/offer-gone-${width}.png` });
    }
    await ctx.close();
    check(Object.values(seen).every(Boolean), `OG offer gone in a talk: ${JSON.stringify(seen)}`);
  }
  // FS. The feed's search with rows found (feed-search) and the tables' «no tables this hour» note (81 tables-full,
  // localStorage TABLES_FULL_KEY "xor.tables.full" = an until in ms, table-logic fullShown)
  if (only("FS")) {
    const { ctx, page } = await open(browser, {}); await registerFull(page);
    const seen = {};
    const at = async (id, path, sel, prep) => {
      for (const width of [820, 1440, 390]) {
        await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 });
        await page.evaluate((p) => { history.pushState({}, "", p); dispatchEvent(new PopStateEvent("popstate", { state: {} })); }, path);
        await prep();
        const on = await page.waitForSelector(sel, { state: "visible", timeout: 15000 }).then(() => true).catch(() => false);
        await page.waitForTimeout(1300);
        const box = await page.locator(sel).first().boundingBox().catch(() => null);
        seen[`${id}-${width}`] = on && !!box && box.y >= 0 && box.y < (width === 390 ? 844 : 900);
        if (!seen[`${id}-${width}`]) console.log(`  FS ${id} ${width} box ${JSON.stringify(box)} url ${page.url()} screens ${JSON.stringify(await page.$$eval("[data-screen]", (e) => e.map((x) => x.getAttribute("data-screen"))))}`);
        if (seen[`${id}-${width}`] && process.env.SHOTS_DIR) await page.screenshot({ path: `${process.env.SHOTS_DIR}/${id}-${width}.png` });
      }
    };
    await at("feed-search", "/feed", '[data-testid="search-close"]', async () => {
      await page.click('[data-testid="search-open"]', { timeout: 10000 }).catch(() => {});
      await page.fill('[data-testid="search"]', "walk", { timeout: 10000 }).catch(() => {}); });
    await page.evaluate(() => { try { localStorage.setItem("xor.tables.full", String(Date.now() + 3600000)); } catch {} });
    await at("tables-full", "/tables", '[data-testid="tables-full"]', async () => {});
    await ctx.close();
    check(Object.values(seen).length === 6 && Object.values(seen).every(Boolean), `FS feed search and tables full: ${JSON.stringify(seen)}`);
  }
  // TR. Me with a restriction (126 me-restrict: Me counts client.statements(), one statement lights the tile), the tables'
  // «Mine» tab (80 tables-mine: the page's mine list) and a table whose player plays alone (106 tables-row-solo: card.solo)
  if (only("TR")) {
    const { ctx, page } = await open(browser, {}); await registerFull(page);
    const now = Math.floor(Date.now() / 1000);
    await page.route("**/statements*", (route) => ["fetch", "xhr"].includes(route.request().resourceType())
      ? route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ items: [{ id: "st1", kind: "phrase_hidden", created_at: now - 3600 }], next: null }) }) : route.fallback());
    await page.route(/\/tables(\?[^/]*)?$/, (route) => ["fetch", "xhr"].includes(route.request().resourceType()) && route.request().method() === "GET"
      ? route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ next: null,
          items: [{ id: "t1", game: "grid", set: "four", playing: 2, free_seats: 0, watching: 0, like_count: 0 }, { id: "t2", game: "dots", set: "3x3", playing: 1, free_seats: 1, watching: 0, like_count: 0, solo: true }],
          mine: [{ id: "t3", game: "board", set: "chess", playing: 2, free_seats: 0, watching: 1, like_count: 0, mine: true }] }) }) : route.fallback());
    const seen = {};
    const at = async (id, path, sel, prep) => {
      for (const width of [820, 1440, 390]) {
        await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 });
        await page.evaluate((p) => { history.pushState({}, "", p); dispatchEvent(new PopStateEvent("popstate", { state: {} })); }, path);
        await prep();
        const on = await page.waitForSelector(sel, { state: "visible", timeout: 15000 }).then(() => true).catch(() => false);
        await page.waitForTimeout(1300);
        const box = await page.locator(sel).first().boundingBox().catch(() => null);
        seen[`${id}-${width}`] = on && !!box && box.y >= 0 && box.y < (width === 390 ? 844 : 900);
        if (!seen[`${id}-${width}`]) console.log(`  TR ${id} ${width} box ${JSON.stringify(box)} url ${page.url()} screens ${JSON.stringify(await page.$$eval("[data-screen]", (e) => e.map((x) => x.getAttribute("data-screen"))))}`);
        if (seen[`${id}-${width}`] && process.env.SHOTS_DIR) await page.screenshot({ path: `${process.env.SHOTS_DIR}/${id}-${width}.png` });
      }
    };
    await at("me-restrict", "/me", '[data-screen="me"] :text("1")', async () => {});
    await at("tables-row-solo", "/tables", '[data-testid="table-card"][data-id="t2"], [data-id="t2"]', async () => {});
    await at("tables-mine", "/tables", '[data-testid="tables-mine"]', async () => { await page.click('[data-testid="tables-tab-mine"]', { timeout: 10000 }).catch(() => {}); });
    await ctx.close();
    check(Object.values(seen).length === 9 && Object.values(seen).every(Boolean), `TR me restrict, tables mine and solo: ${JSON.stringify(seen)}`);
  }
  // T79. T-070.5.7: 79 tables in the archive sheet's state: the list «Open nearby» of three tables with a seat free (Durak 3 of 4, Chess 1 of 2,
  // Dominoes 1 of 2) and one table of one's own (the «Mine» chip), shot by hand over the watcher's frame (a full four-in-a-row table, 103 tables-watch)
  if (only("T79")) {
    const { ctx, page } = await open(browser, {}); await registerFull(page);
    const card = (id, game, set, playing, free, extra = {}) => ({ id, game, set, playing, free_seats: free, watching: 0, like_count: 0, ...extra });
    await page.route(/\/tables(\?[^/]*)?$/, (route) => ["fetch", "xhr"].includes(route.request().resourceType()) && route.request().method() === "GET"
      ? route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ next: null,
          items: [card("n1", "deck", "36", 3, 1), card("n2", "grid", "chess", 1, 1), card("n3", "free", "double-six", 1, 1)],
          mine: [card("m1", "dice", "backgammon", 2, 0, { mine: true })] }) }) : route.fallback());
    // the own table's view as the node gives it (depth/core/tables.ts TableView): a backgammon game against Nikos, my move (turn is my seat), 4 minutes on the clock
    await page.route(/\/tables\/m1$/, (route) => ["fetch", "xhr"].includes(route.request().resourceType()) && route.request().method() === "GET"
      ? route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ id: "m1", class: "dice", set: "backgammon", seat: 1, is_playing: true, playing: 2, watching: 0, seat_count: 2,
          seats: [{ seat: 1, name: "Me", role: "playing" }, { seat: 2, name: "Nikos", role: "playing" }],
          board: { seq: 7, state: {}, turn: 1, score: {}, expires_at: Math.floor(Date.now() / 1000) + 240, pending: null }, lines: [] }) }) : route.fallback());
    handBad.length = 0;
    await nav(page, "/tables");
    await page.waitForSelector('[data-testid="tables-live"] b:has-text("with")', { timeout: 10000 }).catch(() => {});
    await shotReady(page, "tables", '[data-screen="tables"] [data-testid="tables"] [data-testid="table-card"]:nth-child(3)', [390, 820, 1440]);
    const rows = await page.locator('[data-screen="tables"] [data-testid="tables"] [data-testid="table-card"]').count();
    const chips = await page.locator('[data-screen="tables"] [data-testid="tables-start"] button').count();
    check(handBad.length === 0 && rows === 3 && chips > 0, `79 tables shot by hand as the sheet: ${rows} tables open nearby (want 3), ${chips} games to start (refused: ${handBad.join("; ")})`);
    await ctx.close();
  }
  // NT. The new table's wizard: step 2 (84 new-table-2, the variant and the seats) and step 3 (85 new-table-3, as neighbours see it);
  // the game comes in history state (router: /tables/new with state.game)
  if (only("NT")) {
    const { ctx, page } = await open(browser, {}); await registerFull(page);
    const seen = {};
    // T-070.5.4: step 1 (83 new-table-1) by hand once the grid of games and «Next» are in (17.12 14:53: the watcher's 820
    // frame had the panel's head only, the grid not drawn yet)
    handBad.length = 0;
    await page.evaluate(() => { history.pushState({}, "", "/tables/new"); dispatchEvent(new PopStateEvent("popstate", { state: {} })); });
    await shotReady(page, "new-table-1", '[data-screen="new-table"][data-step="1"] [data-testid="new-table-next"]', [390, 820, 1440]);
    const games = await page.locator('[data-screen="new-table"][data-step="1"] [data-testid^="new-table-game-"]').count();
    check(handBad.length === 0 && games === 12, `NT new-table-1 shot with the 12 games (found ${games}) and Next at 390/820/1440 (refused: ${handBad.join("; ")})`);
    // leave the wizard: a push of /tables/new with a game onto the open step 1 keeps it without the game (17.12 18:46: steps 2 and 3 not reached)
    await page.evaluate(() => { history.pushState({}, "", "/tables"); dispatchEvent(new PopStateEvent("popstate", { state: {} })); });
    await page.waitForSelector('[data-screen="tables"]', { timeout: 15000 }).catch(() => {});
    const step = async (n) => {
      await page.evaluate(() => { history.pushState({ game: "chess" }, "", "/tables/new"); dispatchEvent(new PopStateEvent("popstate", { state: { game: "chess" } })); });
      await page.waitForSelector('[data-screen="new-table"]', { timeout: 15000 }).catch(() => {});
      if (await page.$('[data-screen="new-table"][data-step="1"]')) await page.click('[data-testid="new-table-next"]', { timeout: 5000 }).catch(() => {});
      if (n === 3) { await page.locator('[id^="new-table-set-"], [data-testid^="new-table-set-"]').first().click({ timeout: 5000 }).catch(() => {});
        await page.waitForTimeout(300); await page.click('[data-screen="new-table"][data-step="2"] [data-testid="new-table-next"]', { timeout: 5000 }).catch(() => {}); }
    };
    for (const n of [2, 3]) for (const width of [820, 1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 });
      await step(n);
      const sel = `[data-screen="new-table"][data-step="${n}"]`;
      const on = await page.waitForSelector(sel, { state: "visible", timeout: 10000 }).then(() => true).catch(() => false);
      await page.waitForTimeout(1300);
      const box = await page.locator(sel).first().boundingBox().catch(() => null);
      seen[`${n}-${width}`] = on && !!box && box.y >= 0 && box.y < 200;
      if (!seen[`${n}-${width}`]) console.log(`  NT ${n} ${width} box ${JSON.stringify(box)} url ${page.url()} screens ${JSON.stringify(await page.$$eval("[data-screen]", (e) => e.map((x) => x.getAttribute("data-screen") + ":" + x.getAttribute("data-step"))))}`);
      if (seen[`${n}-${width}`] && process.env.SHOTS_DIR) await page.screenshot({ path: `${process.env.SHOTS_DIR}/new-table-${n}-${width}.png` });
    }
    await ctx.close();
    check(Object.values(seen).length === 6 && Object.values(seen).every(Boolean), `NT new table steps 2 and 3: ${JSON.stringify(seen)}`);
  }
  // PC. «Pass» from the table's «…» asks on a screen of its own (92 table-pass-confirm, Table.tsx SureMove)
  if (only("PC")) {
    const { ctx, page } = await open(browser); await registerFull(page);
    const seen = {};
    for (const width of [820, 1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 });
      await page.evaluate(() => { history.pushState({}, "", "/table/t1"); dispatchEvent(new PopStateEvent("popstate", { state: {} })); });
      await page.waitForSelector('[data-testid="table-board"]', { timeout: 15000 }).catch(() => null); await page.waitForTimeout(800);
      await page.click('[data-testid="table-more"]', { timeout: 5000 }).catch(() => null);
      await page.click('[data-testid="pass"]', { timeout: 5000 }).catch(() => null);
      const sel = 'main[data-screen="table-pass-confirm"]';
      const on = await page.waitForSelector(sel, { state: "visible", timeout: 8000 }).then(() => true).catch(() => false);
      await page.waitForTimeout(1500);
      const box = await page.locator(sel).first().boundingBox().catch(() => null);
      seen[width] = on && !!box && box.y >= 0 && box.y < 200;
      if (!seen[width]) console.log(`  PC ${width} box ${JSON.stringify(box)} url ${page.url()} screens ${JSON.stringify(await page.$$eval("[data-screen]", (e) => e.map((x) => x.getAttribute("data-screen"))))}`);
      if (seen[width] && process.env.SHOTS_DIR) await page.screenshot({ path: `${process.env.SHOTS_DIR}/table-pass-confirm-${width}.png` });
      await page.click('#sure-cancel, [data-testid="sure-cancel"]', { timeout: 3000 }).catch(() => null);
    }
    await ctx.close();
    check(Object.values(seen).every(Boolean), `PC pass asks first: ${JSON.stringify(seen)}`);
  }
  // GS. A game's states over the board: paused (98), the other stood up (96), the last move a pass (97)
  if (only("GS")) {
    const { ctx, page } = await open(browser); await registerFull(page);
    page.on("response", async (r) => { if (/\/tables\/t1[pgt]/.test(r.url())) console.log(`  GS answer ${r.request().method()} ${new URL(r.url()).pathname} ${r.status()} ${(await r.text().catch(() => "")).slice(0, 160)}`); });
    const seen = {};
    for (const [t, id, testid] of [["t1p", "game-paused", "paused"], ["t1g", "game-left", "gone"], ["t1t", "game-timeout", "passed"], ["t1d", "game-draw", "over-banner"]]) for (const width of [820, 1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 });
      await page.evaluate((x) => { history.pushState({}, "", `/table/${x}`); dispatchEvent(new PopStateEvent("popstate", { state: {} })); }, t);
      const sel = `[data-testid="${testid}"]`;
      const on = await page.waitForSelector(sel, { state: "visible", timeout: 15000 }).then(() => true).catch(() => false);
      await page.waitForTimeout(1300);
      const box = await page.locator(sel).first().boundingBox().catch(() => null);
      seen[`${id}-${width}`] = on && !!box && box.y >= 0 && box.y + box.height <= (width === 390 ? 844 : width === 820 ? 1180 : 900);
      if (!seen[`${id}-${width}`]) console.log(`  GS ${id} ${width} box ${JSON.stringify(box)} url ${page.url()} screens ${JSON.stringify(await page.$$eval("[data-screen]", (e) => e.map((x) => x.getAttribute("data-screen"))))}`);
      if (seen[`${id}-${width}`] && process.env.SHOTS_DIR) await page.screenshot({ path: `${process.env.SHOTS_DIR}/${id}-${width}.png` });
    }
    await ctx.close();
    check(Object.values(seen).length === 12 && Object.values(seen).every(Boolean), `GS paused, left, timeout over the board: ${JSON.stringify(seen)}`);
  }
  // TH. 128 theme (owner 18.11.2026: «после того как сменил тему и нажал назад, то старая верстка»): every stone and gem
  // picked, then «back»; Me must be the redesign's markup (rwLook) at 390/820/1440 and the theme the picked one, each press shot
  if (only("TH")) {
    const { ctx, page } = await open(browser); await registerFull(page);
    const bad = [];
    for (const width of [390, 820, 1440]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 });
      for (const pickId of ["theme-amber", "theme-marble", "theme-chalk", "accent-" , "when-night", "theme-limestone", "when-day"]) {
        await nav(page, "/me");
        await page.click('[data-testid="me-theme"]', { timeout: 8000 });
        await page.waitForSelector('[data-screen="theme"]', { timeout: 8000 });
        const target = pickId === "accent-" ? page.locator('[data-testid^="accent-"]').nth(3) : page.locator(`[data-testid="${pickId}"]`);
        await target.click({ timeout: 5000 });
        await page.waitForTimeout(300);
        await page.click('[data-testid="theme-back"]', { timeout: 5000 });
        await page.waitForTimeout(800);
        const state = { ...await rwLook(page), theme: await page.evaluate(() => document.documentElement.dataset.theme) };
        const name = `th-${pickId.replace(/-$/, "-4")}-${width}`;
        if (process.env.SHOTS_DIR) await page.screenshot({ path: `${process.env.SHOTS_DIR}/${name}.png` });
        console.log(`  TH ${name} ${JSON.stringify(state)}`);
        if (state.rw === 0 || state.screen !== "me" || (pickId.startsWith("theme-") && state.theme !== pickId.slice(6))) bad.push(name);
      }
      // every press on Me that opens a page, then that page's «back»: Me again, in the redesign's markup
      for (const open of ["me-hub-profile", "me-name", "me-place", "me-hub-visibility", "me-theme", "me-hub-security", "me-away", "me-legal", "me-restrictions"]) {
        await nav(page, "/me");
        const el = page.locator(`[data-testid="${open}"]`).first();
        if (!(await el.isVisible().catch(() => false))) { console.log(`  TH ${open} ${width} not on Me`); continue; }
        await el.click({ timeout: 5000 }); await page.waitForTimeout(500);
        const inner = await rwLook(page);
        await page.locator('[data-testid$="-back"]:visible, [data-testid="back"]:visible').first().click({ timeout: 5000 }).catch(() => null);
        await page.waitForTimeout(600);
        const state = await rwLook(page);
        const name = `th-open-${open}-${width}`;
        console.log(`  TH ${name} in ${JSON.stringify(inner)} back ${JSON.stringify(state)}`);
        if (inner.rw === 0 || inner.screen === "me" || state.rw === 0 || state.screen !== "me") bad.push(name);
        if (process.env.SHOTS_DIR) await page.screenshot({ path: `${process.env.SHOTS_DIR}/${name}.png` });
      }
    }
    check(!bad.length, `TH theme → pick → back, and every page of Me → back, draw the redesign's Me at 3 widths${bad.length ? `; not so: ${bad.join(", ")}` : ""}`);
    await ctx.close();
  }

  // PS. Every reachable press (owner 18.11.2026: «проверяй ВСЕ нажатия клиента»): per route and width each visible enabled
  // button / a / role=button with a data-testid is pressed on a fresh route, then «back»; a page with [data-screen] and
  // none of the redesign's screens (rwLook) is the old layout, a click that throws is bad. PS_ROUTES=/feed,/tables,... PS_WIDTHS=390,820,1440:
  // a press takes a registration of its own, some 16 s (run of 26.12), so scripts/app-nd4-pairs/run.sh gives each route and width a process.
  // The talks are /inbox: the /chats of before is no address of the app (router.ts ROUTES), it opened the feed once more
  if (only("PS")) {
    const listOf = (given, all) => (given || all).split(",").map((x) => x.trim()).filter(Boolean);
    const routes = listOf(process.env.PS_ROUTES, "/feed,/tables,/inbox,/me"), sizes = listOf(process.env.PS_WIDTHS, "390,820,1440").map(Number);
    const SKIP = /reset|close|leave|delete|send|logout|go$/;
    const bad = [];
    const snap = rwLook;
    const isBad = (s) => s.screen !== null && s.rw === 0;
    let presses = 0;
    for (const route of routes) for (const width of sizes) {
      // the control list is read in its own fresh context too: a long-lived one is PIN-locked once the grace has run out
      const lister = await open(browser); await registerFull(lister.page);
      await lister.page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 });
      await nav(lister.page, route); await drawnAt(lister.page, width);
      const ids = await lister.page.evaluate(() => [...new Set([...document.querySelectorAll('[data-testid]')].filter((e) => {
        const r = e.getBoundingClientRect(); const st = getComputedStyle(e);
        return (e.matches("button, a") || e.getAttribute("role") === "button") && !e.disabled && e.getAttribute("aria-disabled") !== "true"
          && r.width > 0 && r.height > 0 && st.visibility !== "hidden" && st.display !== "none";
      }).map((e) => e.getAttribute("data-testid")))]);
      await lister.ctx.close();
      let n = 0;
      for (const id of ids.filter((x) => !SKIP.test(x))) {
        const name = `${route} ${id} ${width}`;
        let inner = null, back = null, threw = null;
        // a fresh context per press: a sheet or a history step left by the last press must not decide the next one
        let fresh = null;
        try {
          fresh = await open(browser); const pg = fresh.page;
          await registerFull(pg);
          await pg.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 });
          await nav(pg, route); await drawnAt(pg, width);
          await pg.locator(`[data-testid="${id}"]:visible`).first().click({ timeout: 4000 });
          await pg.waitForTimeout(600);
          inner = await snap(pg);
          const b = pg.locator('[data-testid$="-back"]:visible, [data-testid="back"]:visible').first();
          if (await b.count()) await b.click({ timeout: 4000 }); else await pg.goBack();
          await pg.waitForTimeout(600);
          back = await snap(pg);
        } catch (e) { const ls = String(e.message ?? e).split("\n"); threw = [ls[0], ...ls.filter((l) => /intercepts|not visible|not stable|outside of the viewport|waiting for/.test(l)).slice(-2).map((l) => l.trim())].join(" | "); }
        await fresh?.ctx.close().catch(() => null);
        n++; presses++;
        console.log(`  PS ${name} in ${JSON.stringify(inner)} back ${JSON.stringify(back)}${threw ? ` threw ${threw}` : ""}`);
        if (threw || (inner && isBad(inner)) || (back && isBad(back))) bad.push(`${name}${threw ? ` threw ${threw}` : ""}: in ${JSON.stringify(inner)} back ${JSON.stringify(back)}`);
      }
      console.log(`  PS ${route} ${width} pressed ${n} of ${ids.length}`);
    }
    check(presses > 0 && !bad.length, `PS ${presses} presses on ${routes.join(",")} at ${sizes.join(",")}, none lands on the old layout or throws${bad.length ? `; bad: ${bad.join(" | ")}` : ""}`);
  }

  // HM. The game's help (86 help-game: «?» on the table's bar opens the tour; it never opens itself under webdriver) and a held
  // move (90 move-confirm: «confirm moves» on, localStorage sosed.confirm-moves, a cell tapped waits under the board)
  if (only("HM")) {
    const { ctx, page } = await open(browser); await registerFull(page);
    await page.evaluate(() => { try { localStorage.setItem("sosed.confirm-moves", "on"); } catch {} });
    const seen = {};
    // help-game is shot on a checkers table (archive 86: step 2 of 4, the zoom step exists on 64-cell boards); the stand's own t1 is four in a row (3 steps)
    await fakeTable(page, tableOf("tck", "grid", "checkers", G12_OPEN.checkers));
    const at = async (id, sel, act, table = "t1", needText = null) => { for (const width of [820, 1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 });
      await page.evaluate(() => { history.pushState({}, "", "/feed"); dispatchEvent(new PopStateEvent("popstate", { state: {} })); });
      await nav(page, `/table/${table}`);
      await page.waitForSelector('[data-testid="table-board"]', { timeout: 15000 }).catch(() => null); await page.waitForTimeout(800);
      await act();
      const on = await page.waitForSelector(sel, { state: "visible", timeout: 8000 }).then(() => true).catch(() => false);
      await page.waitForTimeout(1300);
      const box = await page.locator(sel).first().boundingBox().catch(() => null);
      const h = width === 390 ? 844 : width === 820 ? 1180 : 900;
      // strict: the tour dialog must say the step count the archive shows (no catch: a missing dialog fails the leg)
      const text = needText && on ? await page.locator(sel).first().innerText() : "";
      seen[`${id}-${width}`] = on && !!box && box.y >= 0 && box.y + box.height <= h && (!needText || needText.test(text));
      if (needText && on && !needText.test(text)) console.log(`  HM ${id} ${width} dialog text ${JSON.stringify(text)} lacks ${needText}`);
      if (!seen[`${id}-${width}`]) console.log(`  HM ${id} ${width} box ${JSON.stringify(box)} url ${page.url()} testids ${JSON.stringify(await page.$$eval("[data-testid]", (e) => e.map((x) => x.getAttribute("data-testid")).filter((t) => /tour|held|cell-|sea|fleet|board/.test(t)).slice(0, 8)))}`);
      if (seen[`${id}-${width}`] && process.env.SHOTS_DIR) await page.screenshot({ path: `${process.env.SHOTS_DIR}/${id}-${width}.png` });
    } };
    await at("help-game", '[data-testid="tour"] [role="dialog"]', async () => { await page.click('[data-testid="table-help"]', { timeout: 5000 }).catch(() => null);
      // archive 086: step «2 of 4 Messages», so «Next» once; the wait is for step 1 first, then for the card to be step 2
      await page.waitForSelector('[data-testid="tour-card"][data-step="0"]', { timeout: 8000 }); await page.click('[data-testid="tour-next"]');
      await page.waitForSelector('[data-testid="tour-card"][data-step="1"]', { timeout: 8000 }); }, "tck", /2 of 4/);
    await at("move-confirm", '[data-testid="move-held"]', async () => { await page.locator('[data-testid^="four-col-"]:not([disabled]), [data-testid^="four-drop-"]:not([disabled])').first().click({ timeout: 5000 }).catch(() => null); });
    // battleship-place: t20, my fleet not yet sent
    await at("battleship-place", '[data-testid="sea"][data-phase="place"]', async () => {
      await page.evaluate(() => { history.pushState({}, "", "/table/t20"); dispatchEvent(new PopStateEvent("popstate", { state: {} })); });
    });
    // poker-bet: the raise behind «+» on t17 (poker, my move, 40 to call)
    for (const width of [820, 1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 });
      await page.evaluate(() => { history.pushState({}, "", "/feed"); dispatchEvent(new PopStateEvent("popstate", { state: {} })); });
      await page.evaluate(() => { history.pushState({}, "", "/table/t17"); dispatchEvent(new PopStateEvent("popstate", { state: {} })); });
      await page.click('[data-testid="raise-open"]', { timeout: 15000 }).catch(() => null);
      const sel = '[data-testid="raise-panel"]';
      const on = await page.waitForSelector(sel, { state: "visible", timeout: 8000 }).then(() => true).catch(() => false);
      await page.waitForTimeout(1300);
      const box = await page.locator(sel).first().boundingBox().catch(() => null);
      seen[`poker-bet-${width}`] = on && !!box && box.y >= 0 && box.y + box.height <= (width === 390 ? 844 : width === 820 ? 1180 : 900);
      if (!seen[`poker-bet-${width}`]) console.log(`  HM poker-bet ${width} box ${JSON.stringify(box)} url ${page.url()}`);
      if (seen[`poker-bet-${width}`] && process.env.SHOTS_DIR) await page.screenshot({ path: `${process.env.SHOTS_DIR}/poker-bet-${width}.png` });
    }
    await ctx.close();
    check(Object.values(seen).length === 12 && Object.values(seen).every(Boolean), `HM game help, a held move, the poker raise: ${JSON.stringify(seen)}`);
  }
  // LC. The lost notice composer (65 lost-compose): «/write/lost» from the feed's «+»
  if (only("LC")) {
    const { ctx, page } = await open(browser); await registerFull(page);
    const seen = {};
    for (const width of [820, 1440, 390]) {
      const h = width === 390 ? 844 : width === 820 ? 1180 : 900;
      await page.setViewportSize({ width, height: h });
      await page.evaluate(() => { history.pushState({}, "", "/feed"); dispatchEvent(new PopStateEvent("popstate", { state: {} })); });
      await page.evaluate(() => { history.pushState({}, "", "/write/lost"); dispatchEvent(new PopStateEvent("popstate", { state: {} })); });
      const sel = '[data-screen="composer"][data-state="lost"]';
      const on = await page.waitForSelector(sel, { state: "visible", timeout: 10000 }).then(() => true).catch(() => false);
      await page.waitForTimeout(1300);
      const box = await page.locator(sel).first().boundingBox().catch(() => null);
      seen[`lost-compose-${width}`] = on && !!box && box.y >= 0 && box.y < h / 2;
      if (!seen[`lost-compose-${width}`]) console.log(`  LC ${width} box ${JSON.stringify(box)} url ${page.url()}`);
      if (seen[`lost-compose-${width}`] && process.env.SHOTS_DIR) await page.screenshot({ path: `${process.env.SHOTS_DIR}/lost-compose-${width}.png` });
    }
    await ctx.close();
    check(Object.values(seen).every(Boolean), `LC the lost composer on screen: ${JSON.stringify(seen)}`);
  }
  // LS. Links opened with no seat: a lost notice's page /l/<id> (69 lost-scan, lost-logic lostPageOf), a live spot's code
  // /s/<code> (74 spot-scan, spot-logic: {state, name, ends_at}) and a dead one (76 spot-gone). /l and /s are not in NODE_PATH,
  // so the leg answers their fetch itself. Shot by hand at three widths
  if (only("LS")) {
    const cases = [
      ["/l/0b8e2f4a-3c1d-4e5f-9a7b-1c2d3e4f5a6b", "lost-scan", { state: "live", text: "Lost a blue scarf by the bakery", marks: 2 }],
      ["/s/ABCD12EF34", "spot-scan", { state: "live", name: "Kafeneio", ends_at: Math.floor(Date.now() / 1000) + 3 * 3600 }],
      ["/s/ZZZZ99YY88", "spot-gone", { state: "gone" }],
    ];
    const seen = {};
    for (const [path, id, body] of cases) {
      const { ctx, page } = await open(browser, { path }); const errs = []; page.on("pageerror", (e) => errs.push(String(e).slice(0, 160)));
      page.on("console", (m) => { if (m.type() === "error") errs.push(m.text().slice(0, 160)); });
      await page.route(`**${path}`, (route) => ["fetch", "xhr"].includes(route.request().resourceType())
        ? route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) })
        : route.fallback());
      // ids as the app takes them (lost-logic LOST_ID a uuid, spot-logic SPOT_CODE 10 signs): «l1» and «ABCD12» fell to the splash
      await page.reload();
      seen[id] = await page.waitForSelector(`[data-screen="${id}"]`, { timeout: 15000 }).then(() => true).catch(() => false);
      if (!seen[id]) console.log(`  LS ${path}: url ${page.url()} screens ${JSON.stringify(await page.$$eval("[data-screen]", (e) => e.map((x) => x.getAttribute("data-screen"))))} text ${JSON.stringify((await page.evaluate(() => document.body.innerText)).slice(0, 200))} errors ${JSON.stringify(errs.slice(0, 3))}`);
      if (seen[id] && process.env.SHOTS_DIR) for (const width of [820, 1440, 390]) {
        await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 }); await page.waitForTimeout(1300);
        await page.screenshot({ path: `${process.env.SHOTS_DIR}/${id}-${width}.png` });
      }
      // 67 lost-seen: «I saw him» on the lost page opens the anonymous mark's form
      if (id === "lost-scan" && seen[id]) {
        await page.setViewportSize({ width: 390, height: 844 }); await page.getByText("I saw him").first().click({ timeout: 10000 }).catch(() => {});
        seen["lost-seen"] = await page.waitForSelector('[data-screen="lost-seen"]', { timeout: 10000 }).then(() => true).catch(() => false);
        if (seen["lost-seen"] && process.env.SHOTS_DIR) for (const width of [820, 1440, 390]) {
          await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 }); await page.waitForTimeout(1300);
          await page.screenshot({ path: `${process.env.SHOTS_DIR}/lost-seen-${width}.png` });
        }
      }
      await ctx.close();
    }
    check(Object.values(seen).every(Boolean) && Object.keys(seen).length === 4, `LS links with no seat stand: ${JSON.stringify(seen)}`);
  }
  // OX. An offer's link opened (63 offer-exit, depth/core/offer_exit.ts reads /o/<code> as JSON {domain, disabled}); /o is not
  // in NODE_PATH, so this leg answers it for fetch only (the page itself stays the app). Shot by hand at three widths
  if (only("OX")) {
    const { ctx, page } = await open(browser, { path: "/o/ABCD12" });
    await page.route("**/o/ABCD12", (route) => ["fetch", "xhr"].includes(route.request().resourceType())
      ? route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ domain: "kalinda.cy", disabled: false }) }) : route.fallback());
    await page.reload();
    const seen = await page.getByText("kalinda.cy").first().waitFor({ timeout: 15000 }).then(() => true).catch(() => false);
    if (seen && process.env.SHOTS_DIR) for (const width of [820, 1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 }); await page.waitForTimeout(1300);
      await page.screenshot({ path: `${process.env.SHOTS_DIR}/offer-exit-${width}.png` });
    }
    check(seen, "OX an offer's link shows where it goes (the venue's domain)");
    await ctx.close();
  }
  // LD. The loading screen (14 loading: shown only when the boot lasts past NO_SHOW_MS 300, shell/loading.ts; ?boot= works in
  // the dev server only). The CPU is slowed 30x through CDP for each reload, so the boot outlasts 300 ms. Shot by hand
  if (only("LD")) {
    const { ctx, page } = await open(browser); await registerFull(page);
    const cdp = await ctx.newCDPSession(page); let n = 0;
    for (const width of [820, 1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 });
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 30 });
      await page.reload({ waitUntil: "commit" });
      const seen = await page.waitForSelector('[data-testid="loading"]', { timeout: 30000 }).then(() => true).catch(() => false);
      if (seen) { n++; if (process.env.SHOTS_DIR) await page.screenshot({ path: `${process.env.SHOTS_DIR}/loading-${width}.png` }); }
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
      await page.waitForSelector('[data-screen="feed"], [data-screen="unlock"]', { timeout: 30000 }).catch(() => null);
    }
    check(n === 3, `LD a slow boot shows the loading screen at ${n} of 3 widths`);
    await ctx.close();
  }
  // UP. A newer build on the server (15 update, shell/update.ts asks /version.json at start and every 10 min): the walk answers
  // a version far ahead, reloads, and the screen stands over everything. Shot by hand at three widths
  if (only("UP")) {
    const { ctx, page } = await open(browser); await registerFull(page);
    await page.route("**/version.json", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ version: "999.0.0" }) }));
    await page.reload(); await page.waitForSelector('[data-screen="feed"], [data-screen="unlock"]', { timeout: 20000 }).catch(() => null);   // the screen stands over either
    const shown = await page.waitForSelector('[data-testid="update"]', { timeout: 20000 }).then(() => true).catch(() => false);
    if (shown && process.env.SHOTS_DIR) for (const width of [820, 1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 }); await page.waitForTimeout(1300);
      await page.screenshot({ path: `${process.env.SHOTS_DIR}/update-${width}.png` });
    }
    check(shown, "UP a newer build on the server shows «A new sosed is ready»");
    await ctx.close();
  }
  // AD. newdesign4 ad-* screens with the ad flag on (back-walk.sh VITE_ADS=1; off by default, app/src/shell/ads.ts): the feed's
  // native ad after NATIVE_AT rows, the slot under liked lines, the slot on one's own faded phrase. Shot only once «Ad slot» stands.
  if (only("AD")) for (const [id, opts, go] of [
    ["ad-feed", { feed: "long" }, null],
    ["ad-liked", {}, "/likes"],
    ["ad-liked-empty", { likes: "empty" }, "/likes"],
    ["ad-empty", { feed: "empty" }, null],
    ["ad-phrase-faded", { ownEnds: 75 }, "own"],
    ["ad-search", {}, "search"],
    ["ad-chat-ended", { base: DEV }, "ended"],
  ]) {
    const { ctx, page } = await open(browser, opts); await registerFull(page, { cards: opts.feed !== "empty" });
    if (go === "own") {
      await page.locator('[data-testid="card"][data-id="ph-own"] [data-testid="card-open"]').click({ timeout: 15000 }).catch(() => {});
      await page.waitForSelector('[data-screen="phrase-faded"]', { timeout: 90000 }).catch(() => {});
    } else if (go === "search") {
      await page.click('[data-testid="search-open"]', { timeout: 10000 }).catch(() => {});
      await page.fill('[data-testid="search"]', "walk", { timeout: 10000 }).catch(() => {});
    } else if (go === "ended") {
      await page.evaluate((row) => globalThis.xor.openChat(row), { kind: "chat", id: "chat-ended", me: "me", key_epoch: 1, rekey_requested: false,
        peer: { key_epoch: 1, identity_id: "peer", identity_public_key: "pk" }, name: "Nino", age: 27, state: "ended",
        chat_expires_at: Math.floor(Date.now() / 1000), my_span: 60 }).catch(() => {});
    } else if (go) await page.evaluate((u) => { history.pushState({}, "", u); dispatchEvent(new PopStateEvent("popstate", { state: {} })); }, go);
    const slot = page.getByText("Ad slot").first();
    const seen = await slot.waitFor({ timeout: 15000 }).then(() => true).catch(() => false);
    // 390 first: narrowing from 1440 closes an open talk and leaves the inbox (as C3); a width whose slot is gone is not shot
    const lost = [];
    if (seen && process.env.SHOTS_DIR) for (const width of [390, 820, 1440]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 }); await page.waitForTimeout(1300);
      await slot.scrollIntoViewIfNeeded().catch(() => {}); await page.waitForTimeout(400);
      if (!(await slot.isVisible().catch(() => false)) || (go === "ended" && !(await page.locator('[data-testid="tombstone"]:visible').count()))) { lost.push(width); continue; }
      await page.screenshot({ path: `${process.env.SHOTS_DIR}/${id}-${width}.png` });
    }
    check(seen && !lost.length, `AD ${id}: «Ad slot» stands (url ${new URL(page.url()).pathname}; lost at ${lost.join(",") || "none"})`);
    await ctx.close();
  }
  // PF. One's own phrase ends while it is open (38 phrase-faded: MyPhrase's timer at expires_at). It ends 75 s after the walk
  // starts, past registration; shot by hand at three widths
  if (only("PF")) {
    const { ctx, page } = await open(browser, { ownEnds: 75 }); await registerFull(page);
    await page.locator('[data-testid="card"][data-id="ph-own"] [data-testid="card-open"]').click({ timeout: 15000 }).catch(() => {});
    const faded = await page.waitForSelector('[data-screen="phrase-faded"]', { timeout: 90000 }).then(() => true).catch(() => false);
    if (faded && process.env.SHOTS_DIR) for (const width of [820, 1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 }); await page.waitForTimeout(1300);
      await page.screenshot({ path: `${process.env.SHOTS_DIR}/phrase-faded-${width}.png` });
    }
    check(faded, `PF one's own phrase, left open, turns to «faded» at its end (url ${new URL(page.url()).pathname})`);
    await ctx.close();
  }
  // NR. A refusal the composer keeps open (70 composer-refused: a 429) and a report sent from the card's «…» (58 notice-sent:
  // spam, the good-faith tick, send; the stub's POST /report answers 202). Shot by hand at three widths
  if (only("NR")) {
    const shots = async (page, id) => { if (process.env.SHOTS_DIR) for (const width of [820, 1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 }); await page.waitForTimeout(1300);
      await page.screenshot({ path: `${process.env.SHOTS_DIR}/${id}-${width}.png` }); } };
    let refused = false, noticed = false;
    { const { ctx, page } = await open(browser, { saying: "rapid" }); await registerFull(page);
      await page.evaluate(() => { history.pushState({}, "", "/write"); dispatchEvent(new PopStateEvent("popstate", { state: {} })); });
      await page.fill('[data-testid="text"]', "Who lends a drill for an hour?", { timeout: 15000 }); await page.click('[data-testid="send"]');
      refused = await page.waitForSelector('[data-testid="refused"]', { timeout: 15000 }).then(() => true).catch(() => false);
      if (refused) await shots(page, "composer-refused"); await ctx.close(); }
    { const { ctx, page } = await open(browser); await registerFull(page);
      await tile(page, 1).click({ timeout: 10000 }); await page.waitForSelector('[data-screen="card"]', { timeout: 15000 });
      await page.click('[data-testid="more-menu"]'); await page.click('[data-testid="notice"]');
      await page.click('[data-testid="notice-spam"]'); await page.click('[data-testid="notice-bona"]');
      await page.click('[data-panel="notice"] button[type="submit"]').catch(() => {});
      noticed = await page.waitForSelector('[data-testid="noticed"]', { timeout: 15000 }).then(() => true).catch(() => false);
      // in the DOM is not on the screen: the 14.11 shots showed a blank veil, so the box and the viewport are printed and checked
      const box = noticed ? await page.locator('[data-testid="noticed"]').first().boundingBox() : null;
      console.log(`  NR noticed box ${JSON.stringify(box)} viewport ${JSON.stringify(page.viewportSize())}`);
      // the heading is one 28px line (about 34px tall): on screen means its whole box inside the viewport
      noticed = noticed && !!box && box.height > 20 && box.y >= 0 && box.y + box.height <= page.viewportSize().height;
      if (noticed) await shots(page, "notice-sent"); await ctx.close(); }
    check(refused && noticed, `NR a 429 keeps the composer with its refusal (${refused}); a report ends on «sent» (${noticed})`);
  }
  // MP. One's own phrase opened (37 my-phrase: the «sent» tile) and a phrase the moderation refuses (39 phrase-rejected,
  // a 422 moderation_refused as depth/web-platform/phrase.test.ts). Shot by hand at three widths
  if (only("MP")) {
    const shots = async (page, id) => { if (process.env.SHOTS_DIR) for (const width of [820, 1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 }); await page.waitForTimeout(1300);
      await page.screenshot({ path: `${process.env.SHOTS_DIR}/${id}-${width}.png` }); } };
    const write = async (page) => { await page.evaluate(() => { history.pushState({}, "", "/write"); dispatchEvent(new PopStateEvent("popstate", { state: {} })); });
      await page.fill('[data-testid="text"]', "Who lends a drill for an hour?", { timeout: 15000 }); await page.click('[data-testid="send"]'); };
    let mine = false, rejected = false;
    { const { ctx, page } = await open(browser); await registerFull(page); await write(page);
      await page.click('[data-testid="sent"]', { timeout: 15000 }).catch(() => {});
      mine = await page.waitForSelector('[data-testid="takedown"]', { timeout: 15000 }).then(() => true).catch(() => false);
      if (mine) await shots(page, "my-phrase"); await ctx.close(); }
    { const { ctx, page } = await open(browser, { saying: "refused" }); await registerFull(page); await write(page);
      rejected = await page.waitForSelector('[data-screen="phrase-rejected"]', { timeout: 15000 }).then(() => true).catch(() => false);
      if (rejected) await shots(page, "phrase-rejected"); await ctx.close(); }
    check(mine && rejected, `MP one's own phrase opens (${mine}); a refused phrase shows the rejection (${rejected})`);
  }
  // OC. A venue's offer opened from the feed (62 offer-card): generated parts with no data-nd4-n, shot by hand
  if (only("OC")) {
    const { ctx, page } = await open(browser, { feed: "offer" }); await registerFull(page);
    await page.evaluate(() => { history.pushState({}, "", "/feed"); dispatchEvent(new PopStateEvent("popstate", { state: {} })); });
    await page.waitForSelector('[data-testid="cards"] [data-testid="card"]', { timeout: 15000 }).catch(() => {});
    // the offer's tile has id o1 (tile() reaches ph-<n> only); seen = the card screen open, not the tile's name (a false pass 14.11)
    await page.locator('[data-testid="card"][data-id="o1"] [data-testid="card-open"]').click({ timeout: 10000 }).catch(() => {});
    const seen = await page.waitForSelector('[data-screen="card"]', { timeout: 15000 }).then(() => true).catch(() => false);
    if (seen && process.env.SHOTS_DIR) for (const width of [820, 1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 }); await page.waitForTimeout(1300);
      await page.screenshot({ path: `${process.env.SHOTS_DIR}/offer-card-${width}.png` });
    }
    check(seen, `OC a venue's offer opens from the feed (url ${new URL(page.url()).pathname})`);
    await ctx.close();
  }
  // CS. The card's states, generated parts with no data-nd4-n, shot by hand: 51 card-in (liked), 52 card-both (matched),
  // 53 card-need (the hand pressed with no phrase of one's own alive: the stub's profile has none)
  if (only("CS")) {
    const { ctx, page } = await open(browser, { feed: "states" }); await registerFull(page);
    const size = (width) => page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 });
    const seen = {};
    for (const [k, id, ready] of [[2, "card-in", null], [3, "card-both", null], [1, "card-need", '[data-testid="card-need"]']]) {
      await size(390); await page.waitForTimeout(800);
      await page.evaluate(() => { history.pushState({}, "", "/feed"); dispatchEvent(new PopStateEvent("popstate", { state: {} })); });
      await page.waitForSelector('[data-testid="cards"] [data-testid="card"]', { timeout: 15000 }).catch(() => {});
      await tile(page, k).click({ timeout: 10000 }); await page.waitForSelector('[data-screen="card"]', { timeout: 15000 });
      if (ready) await page.click('[data-testid="like"]');
      seen[id] = await page.waitForSelector(ready ?? '[data-screen="card"]', { timeout: 10000 }).then(() => true).catch(() => false);
      if (seen[id] && process.env.SHOTS_DIR) for (const width of [820, 1440, 390]) {
        await size(width); await page.waitForTimeout(1300); await page.screenshot({ path: `${process.env.SHOTS_DIR}/${id}-${width}.png` });
      }
      await page.keyboard.press("Escape").catch(() => {});
    }
    check(Object.values(seen).every(Boolean) && Object.keys(seen).length === 3, `CS card states stand: ${JSON.stringify(seen)}`);
    await ctx.close();
  }
  // FO. One's own phrase while it is checked, first in the feed (36 feed-own, feed-card.tsx OwnTile, testid «sent»): written on
  // /write, sent (the stub's POST /feed), back on the feed. No data-nd4-n, so shot by hand
  if (only("FO")) {
    const { ctx, page } = await open(browser); await registerFull(page);
    await page.evaluate(() => { history.pushState({}, "", "/write"); dispatchEvent(new PopStateEvent("popstate", { state: {} })); });
    await page.fill('[data-testid="text"]', "Who lends a drill for an hour?", { timeout: 15000 });
    await page.click('[data-testid="send"]');
    const own = await page.waitForSelector('[data-testid="sent"]', { timeout: 15000 }).then(() => true).catch(() => false);
    if (own && process.env.SHOTS_DIR) for (const width of [820, 1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 }); await page.waitForTimeout(1300);
      await page.screenshot({ path: `${process.env.SHOTS_DIR}/feed-own-${width}.png` });
    }
    check(own, `FO one's own phrase stands first in the feed while checked (url ${new URL(page.url()).pathname})`);
    await ctx.close();
  }
  // FH. The card's «…»: hide (46 feed-hidden, a 5 s undo strip, so one hide per width) and block the author (55 block-confirm,
  // then 47 feed-blocked). Generated parts with no data-nd4-n: found by testid or text, shot by hand
  if (only("FH")) {
    const { ctx, page } = await open(browser, { feed: "blocked" }); await registerFull(page);
    check(BLOCKED_FEED.length === 16 && BLOCKED_FEED[0].text === "Swim at 7? Bring goggles.", `FH the feed is sheet 47's phrases: ${BLOCKED_FEED.length} of 16 (${BLOCKED_FEED.map((x) => x.text).join(" | ")})`);
    const size = (width) => page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 });
    const shot = (id, width) => process.env.SHOTS_DIR ? page.screenshot({ path: `${process.env.SHOTS_DIR}/${id}-${width}.png` }) : null;
    const menu = async (k) => { await tile(page, k).click({ timeout: 10000 }); await page.waitForSelector('[data-screen="card"]', { timeout: 15000 });
      await page.click('[data-testid="more-menu"]'); await page.waitForSelector('[data-testid="card-more"]', { timeout: 10000 }); };
    let hidden = 0, confirm = 0, blocked = false;
    for (const [k, width] of [[1, 820], [2, 1440], [3, 390]]) {
      await size(width); await page.waitForTimeout(800);
      await menu(k); await page.click('[data-testid="hide"]');
      if (await page.getByText("Phrase hidden").first().waitFor({ timeout: 4000 }).then(() => true).catch(() => false)) {
        // the menu fades out under the undo strip: wait for every running animation to end, so the shot is the same each run
        await page.evaluate(() => Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => null))));
        hidden++; await shot("feed-hidden", width); }
      await page.waitForTimeout(5500);
    }
    await size(390); await page.waitForTimeout(800); await menu(1); await page.click('[data-testid="block"]');
    if (await page.waitForSelector('[data-testid="block-yes"]', { timeout: 10000 }).then(() => true).catch(() => false)) {
      for (const width of [820, 1440, 390]) { await size(width); await page.waitForTimeout(1300); if (await page.isVisible('[data-testid="block-yes"]')) { confirm++; await shot("block-confirm", width); } }
      await page.click('[data-testid="block-yes"]');
      blocked = await page.getByText("Blocked.").first().waitFor({ timeout: 10000 }).then(() => true).catch(() => false);
      if (blocked) for (const width of [820, 1440, 390]) { await size(width); await page.waitForTimeout(1300); await shot("feed-blocked", width); }
    }
    check(hidden === 3 && confirm === 3 && blocked, `FH hide shows its strip at ${hidden} of 3 widths, the block asks at ${confirm} of 3, then the feed says blocked (${blocked})`);
    await ctx.close();
  }
  // MK. My marks (49) and none yet (50) on /likes: generated parts with no data-nd4-n, found by their head and shot by hand
  if (only("MK")) for (const [likes, id, text] of [[null, "my-marks", "Liked"], ["empty", "my-marks-empty", "Nothing liked yet"]]) {
    const { ctx, page } = await open(browser, { likes }); await registerFull(page);
    await page.evaluate(() => { history.pushState({}, "", "/likes"); dispatchEvent(new PopStateEvent("popstate", { state: {} })); });
    const seen = await page.getByText(text).first().waitFor({ timeout: 15000 }).then(() => true).catch(() => false);
    if (seen && process.env.SHOTS_DIR) for (const width of [820, 1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 }); await page.waitForTimeout(1300);
      await page.screenshot({ path: `${process.env.SHOTS_DIR}/${id}-${width}.png` });
    }
    check(seen, `MK ${id} stands («${text}», url ${new URL(page.url()).pathname})`);
    await ctx.close();
  }
  // IE. No talk yet: the talks tab draws the archive's empty middle (109 inbox-empty, Inbox.tsx TalksEmpty); no data-nd4-n
  // in the generated file, so it is found by its line (i18n app.talks.empty_line) and shot by hand
  if (only("IE")) {
    const { ctx, page } = await open(browser, { inbox: "empty" }); await registerFull(page);
    await page.evaluate(() => { history.pushState({}, "", "/inbox"); dispatchEvent(new PopStateEvent("popstate", { state: {} })); });
    const seen = await page.getByText("A talk opens when you both like a phrase.").first().waitFor({ timeout: 15000 }).then(() => true).catch(() => false);
    if (seen && process.env.SHOTS_DIR) for (const width of [820, 1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 }); await page.waitForTimeout(1300);
      await page.screenshot({ path: `${process.env.SHOTS_DIR}/inbox-empty-${width}.png` });
    }
    check(seen, `IE no talk yet: inbox-empty stands (url ${new URL(page.url()).pathname})`);
    await ctx.close();
  }
  // TE. No table near: the tables tab draws the archive's empty middle (82 tables-empty, Tables.tsx), at 390/820/1440 for the watcher
  if (only("TE")) {
    const { ctx, page } = await open(browser, { tables: "empty" }); await registerFull(page);
    await page.goto(new URL("/tables", page.url()).href);
    // the generated middle carries no data-nd4-n, so the watcher cannot see it: found by its title (i18n app.tables.empty_title), shot by hand
    const seen = await page.getByText("No open tables").first().waitFor({ timeout: 15000 }).then(() => true).catch(() => false);
    if (seen && process.env.SHOTS_DIR) for (const width of [820, 1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 }); await page.waitForTimeout(1300);
      await page.screenshot({ path: `${process.env.SHOTS_DIR}/tables-empty-${width}.png` });
    }
    check(seen, `TE no table near: tables-empty stands (url ${new URL(page.url()).pathname})`);
    await ctx.close();
  }
  // ME (GOALS §7 session 6, 14.11): every button of Me (/me) and of what it opens, one level down, each at 390/820/1440 for the
  // watcher; between taps the walk goes back to /me by the address. The node is the walk's stand, so reset and reissue are safe
  // ME, CH (GOALS §7 session 6, 14.11): every button of a screen and of what it opens, one level down, each at 390/820/1440 for
  // the watcher; before each tap the walk enters the screen again. The node is the walk's stand, so reset and reissue are safe.
  // ME starts at Me (/me), CH in an open talk (as leg G opens one)
  const CHAT_ROW = { kind: "chat", id: "chat-walk", me: "me", key_epoch: 1, rekey_requested: false,
    peer: { key_epoch: 1, identity_id: "peer", identity_public_key: "pk" }, name: "Nino", age: 27, state: "open",
    chat_expires_at: Math.floor(Date.now() / 1000) + 3600, my_span: 60 };
  // WALK_SLICE=<k>/<n>: every n-th button from the k-th (1…n) alone, so a long walk (CA, CH) goes in n processes that together press them all
  const [sliceAt, sliceOf] = (process.env.WALK_SLICE || "1/1").split("/").map(Number);
  const buttonWalk = async (leg, enter, home, opts = {}) => {
    let { ctx, page } = await open(browser, opts); await registerFull(page);
    // a tap that locks or leaves (lock, forget, reset) ends the session: the walk shoots it, starts a fresh one, skips that tap after
    const gone = /(^|,)(locked|unlock|splash|register|restore)(,|$)/, skip = new Set();
    const fresh = async () => { await ctx.close(); ({ ctx, page } = await open(browser, opts)); await registerFull(page); };
    const go = async () => { await enter(page); await page.waitForTimeout(700); };
    const widths = async () => { for (const width of [390, 820, 1440]) { await page.setViewportSize({ width, height: width === 390 ? 844 : width === 820 ? 1180 : 900 }); await page.waitForTimeout(1200); } await page.setViewportSize({ width: 390, height: 844 }); };
    const buttons = () => page.locator(`[data-screen] :is(button, a[href], [role="button"], [role="link"]):visible`);
    const screens = () => page.evaluate(() => [...document.querySelectorAll("[data-screen]")].map((e) => e.getAttribute("data-screen")).join(","));
    const opened = new Set();
    let ends = 0;   // taps that ended the session, top-level and inner (skip holds top-level only)
    await go(); await widths();
    const entered = await screens();   // what stands right after entering (a talk stands over the feed: «feed,chat»)
    const top = await buttons().count();
    for (let i = 0; i < top; i++) {
      if (i % sliceOf !== sliceAt - 1) continue;
      await go();
      if (skip.has(i)) continue;
      const b = buttons().nth(i);
      if (!(await b.count())) continue;
      // said before the press: a process stopped by the time limit shows how far it came
      console.log(`  ${leg} ${i + 1} of ${top}: ${await b.evaluate((e) => e.getAttribute("data-testid") ?? e.getAttribute("aria-label") ?? e.textContent?.slice(0, 30) ?? "", null, { timeout: 3000 }).catch(() => "?")}, ${Math.round(performance.now() / 1000)} s`);
      await b.click({ timeout: 3000 }).catch(() => {});
      await page.waitForTimeout(700);
      const at = await screens();
      if (gone.test(at)) { await widths(); skip.add(i); ends++; opened.add(at); await fresh(); continue; }
      if (at === entered) { await widths(); continue; }   // a sheet or a menu over the same screen: shot as it stands
      if (!opened.has(at)) { opened.add(at); await widths(); }
      const inner = await buttons().count();
      for (let j = 0; j < Math.min(inner, 6); j++) {   // 6: twelve ran the talk past its run (rc 137, 14.11)
        await go(); await buttons().nth(i).click({ timeout: 3000 }).catch(() => {}); await page.waitForTimeout(600);
        const c = buttons().nth(j);
        if (!(await c.count())) continue;
        await c.click({ timeout: 3000 }).catch(() => {});
        await page.waitForTimeout(600);
        const at2 = await screens();
        if (gone.test(at2)) { await widths(); ends++; opened.add(at2); await fresh(); break; }
        if (at2 === at || at2 === entered) await widths(); else if (!opened.has(at2)) { opened.add(at2); await widths(); }
      }
    }
    console.log(`  ${leg} from ${home}: ${top} buttons (${ends} taps end the session, ${skip.size} of them top-level), opened ${opened.size}: ${[...opened].join(" ")}`);
    check(top > 0, `${leg} the buttons of ${home} are walked: ${top}${sliceOf > 1 ? ` (part ${sliceAt} of ${sliceOf})` : ""}, screens opened ${opened.size}`);
    // a screen that ends the session was opened → it is counted (14.11: CH opened locked, the old count said 0)
    const endsSeen = [...opened].filter((s) => gone.test(s)).length;
    check(endsSeen === 0 || ends >= endsSeen, `${leg} every session-ending screen opened is counted: ${ends} taps for ${endsSeen} such screens`);
    await ctx.close();
  };
  if (only("ME")) await buttonWalk("ME", async (page) => { await page.evaluate(() => { history.pushState({}, "", "/me"); dispatchEvent(new PopStateEvent("popstate", { state: {} })); }); }, "me");
  if (only("TB")) await buttonWalk("TB", async (page) => { await page.evaluate(() => { history.pushState({}, "", "/tables"); dispatchEvent(new PopStateEvent("popstate", { state: {} })); }); }, "tables");
  if (only("CH")) await buttonWalk("CH", async (page) => {
    await page.evaluate(() => { history.pushState({}, "", "/feed"); dispatchEvent(new PopStateEvent("popstate", { state: {} })); }); await page.waitForTimeout(300);
    await page.evaluate((row) => globalThis.xor.openChat(row), CHAT_ROW); await page.waitForSelector('[data-screen="chat"]', { timeout: 15000 }).catch(() => {});
  }, "chat", { base: DEV });
  // CA: every button of the feed's open card and what it opens (54 card-more, 56 block-confirm, 58 notice-sent …; missing 14.11)
  if (only("CA")) await buttonWalk("CA", async (page) => {
    await page.evaluate(() => { history.pushState({}, "", "/feed"); dispatchEvent(new PopStateEvent("popstate", { state: {} })); });
    await page.waitForSelector('[data-testid="cards"] [data-testid="card"]', { timeout: 15000 }).catch(() => {});
    await tile(page, 1).click({ timeout: 10000 }).catch(() => {}); await page.waitForSelector('[data-screen="card"]', { timeout: 15000 }).catch(() => {});
  }, "card");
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
    // a wait of its own: the line of 574 below floats for 6 s (FLOAT_MS), and a rail not found took the default 30 s from it (run of 26.12)
    const railBox = await page.locator('main[data-screen="table"] [data-testid="nav-tablet"]').first().boundingBox({ timeout: 1500 }).catch(() => null);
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
    // the give-up confirm is shot whole at 390 and 1440 too (no day shot there before), then the 820 rail check below
    handBad.length = 0;
    for (const w of [390, 1440]) {
      await page.setViewportSize({ width: w, height: heightOf(w) }); await page.waitForTimeout(800);
      await page.click('[data-testid="table-more"]', { timeout: 5000 }).catch(() => null);
      await page.click('[data-testid="resign"]', { timeout: 5000 }).catch(() => null);
      await page.waitForSelector('main[data-screen="table-giveup-confirm"]', { timeout: 5000 }).catch(() => null);
      await shootAt(page, "table-giveup-confirm", 'main[data-screen="table-giveup-confirm"]', [w]);
      await page.click('#sure-cancel, [data-testid="sure-cancel"]', { timeout: 3000 }).catch(() => null); await page.waitForTimeout(500);
    }
    check(handBad.length === 0, `give-up confirm shot whole at 390 and 1440 (refused: ${handBad.join("; ")})`);
    await page.setViewportSize({ width: 820, height: 1180 }); await page.waitForTimeout(500);
    await page.click('[data-testid="table-more"]').catch(() => null);
    await page.click('[data-testid="resign"]', { timeout: 5000 }).catch(() => null);
    // measured once the screen settled: a box taken mid-transition read 44+74 (13.11)
    const sureRail = await page.waitForSelector('main[data-screen="table-giveup-confirm"] [data-testid="nav-tablet"]', { timeout: 5000 })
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
    const sheetUp = await page.waitForSelector('[data-testid="stickers-sheet"]', { timeout: 5000 }).then(() => 1).catch(() => 0);
    if (sheetUp) await shots("game-stickers");
    const first = await page.locator('[data-testid="stickers-sheet"] [data-testid^="sticker-"]').first().getAttribute("data-testid").catch(() => null);
    if (first) await page.click(`[data-testid="stickers-sheet"] [data-testid="${first}"]`);
    await page.waitForTimeout(800);
    const sheetGone = await page.locator('[data-testid="stickers-sheet"]').count() === 0;
    check(sheetUp === 1 && !!first && said.some((l) => l.kind === "sticker" && `sticker-${l.sticker}` === first) && sheetGone,
      `101 the sticker sheet opens, sends «${first}» (${JSON.stringify(said)}), closes (${sheetGone})`);
    // screen 88: below desk «Open talk» on the board opens the archive's talk sheet; a line typed there reaches the node
    // (POST /tables/t1/lines in said), «back to the game» closes it; at 1440 the talk is the right column and the button stays (redesign tables.html)
    await page.click('[data-testid="talk-open"]');
    const talkUp = await page.waitForSelector('[data-testid="talk-sheet"]', { timeout: 5000 }).then(() => 1).catch(() => 0);
    if (talkUp) { await page.fill('[data-testid="talk-input"]', "Coffee later?"); await page.click('[data-testid="talk-send"]'); await page.waitForTimeout(800); }
    const talkSaid = said.some((l) => l.kind === "line" && l.text === "Coffee later?");
    if (talkUp && process.env.SHOTS_DIR) for (const width of [390, 820]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 1180 }); await page.waitForTimeout(1500);
      await page.screenshot({ path: `${process.env.SHOTS_DIR}/game-chat-${width}.png` });   // inventory 88 game-chat
    }
    await page.setViewportSize({ width: 390, height: 844 });
    if (talkUp) await page.click('[data-testid="talk-close"]');
    const talkGone = await page.locator('[data-testid="talk-sheet"]').count() === 0;
    await page.setViewportSize({ width: 1440, height: 900 }); await page.waitForTimeout(1000);
    const openAtDesk = await page.locator('[data-testid="talk-open"]').count();
    // at 1440 the talk is the right column: game-chat-1440 by hand (the watcher caught it only by luck: 18:26 had it, 21:22 not)
    if (process.env.SHOTS_DIR && !seenAt("game-chat", 1440)) { await page.waitForTimeout(1500); await handSeen(page, "game-chat"); }
    await page.setViewportSize({ width: 390, height: 844 });
    check(talkUp === 1 && talkSaid && talkGone && openAtDesk === 1,
      `88 the talk sheet opens (${talkUp}), a line reaches the node (${talkSaid}), «back to the game» closes it (${talkGone}), the button stays at 1440 (${openAtDesk})`);
    // screen 172: on my table alone the other chip is «free seat» and the row says «Waiting for a neighbour» with the game;
    // a table with two players (t1, just walked) has neither
    const freeT1 = await page.locator('[data-testid="seat-free"]').count(), waitT1 = await page.locator('[data-testid="table-waiting"]').count();
    await go("t6");
    const free = await page.locator('[data-testid="seat-free"]').count();
    const seen172 = free ? "" : ` — on screen: «${(await page.locator("main").first().innerText().catch(() => "")).replace(/\s+/g, " ").slice(0, 160)}»`;
    const waitRow = await page.locator("main").first().innerText().then((t) => t.replace(/\s+/g, " ")).catch(() => null);
    // «Ready» stands in the foot, under the part that scrolls; it is off by aria-disabled and stays reachable (rw/buttons.tsx Button off)
    const readyOff = await page.locator('main[data-screen="table"] [data-testid="start-game"][aria-disabled="true"]').count();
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
    // the summary opens by a tap on the over banner (Table.tsx over-open, SCREENS_spec.md:653), the three rows stand only there
    await page.click('[data-testid="over-open"]', { timeout: 8000 }).catch(() => {});
    await page.waitForSelector('[data-testid="over-rematch"]', { timeout: 8000 }).catch(() => {});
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
    check(sheet && circles === 4 && closed && lit === "true", `48 the radius sheet opens (${sheet}) with 4 circles (${circles}), a pick closes it (${closed}) and is lit next time (${lit})`);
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
    // T-070.5.7: 108 inbox by hand at 3 widths: the watcher's 1440 frame was a talk's panel (chat:1) left open by an earlier leg
    handBad.length = 0;
    await shotReady(page, "inbox", 'main[data-screen="inbox"] [data-testid="chat"]', [390, 820, 1440]);
    check(handBad.length === 0, `108 inbox shot by hand at 390/820/1440 (refused: ${handBad.join("; ")})`);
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
    await wide3(page);   // T-070.5.1: 110 offer (Match.tsx) seen at 390/820/1440 by the observer, ahead of the Back below
    // at 1440 the match stands in the inbox's pane at /inbox, and a window turned narrow gives it its screen and its entry again (App.tsx, the effect
    // on `wide` and `besideMatch`): a Back sent before that is drawn is spent on the entry under it, and the match opens over it afterwards (run of 26.12)
    // the pane wears data-screen="match" too, so the address says the entry is there, not the screen
    await page.waitForFunction(() => location.pathname === "/match", null, { timeout: 10000 }).catch(() => null); await settle(page, "match");
    await page.goBack(); await page.waitForFunction(() => location.pathname === "/inbox", null, { timeout: 10000 }).catch(() => null); await settle(page, "inbox");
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
    globalThis.swipeSeen = true;   // the intro's swipe has its shots in every other leg; here they would eat the short away
    const { ctx, page } = await open(browser, { awayIn: 25 }); await registerFull(page, { land: "away" });
    const leftAt = Date.now();
    await page.waitForSelector('[data-screen="feed"]', { timeout: 40000 }).catch(() => null);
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
  // SET. The 12 «<game>-settings» screens: a table on my move per game → «…» → «Settings» (Table.tsx menu-settings) → the page
  if (only("SET")) {
    const { ctx, page } = await open(browser); await registerFull(page);
    const got = [], lost = [];
    for (const game of Object.keys(G12)) {
      await nav(page, `/table/t-${game}`);
      const more = await page.waitForSelector('[data-testid="table-more"]', { state: "visible", timeout: 15000 }).then(() => true).catch(() => false);
      if (more) await page.click('[data-testid="table-more"]');
      const tile = more && await page.waitForSelector('[data-testid="menu-settings"]', { timeout: 8000 }).then(() => true).catch(() => false);
      if (tile) await page.click('[data-testid="menu-settings"]');
      const on = tile && await page.waitForSelector(`[data-testid="table-settings"][data-nd4-game="${game}"]`, { timeout: 8000 }).then(() => true).catch(() => false);
      if (on) { await wide3(page); got.push(game); await page.click('[data-testid="settings-back"]').catch(() => {}); } else { lost.push(game); console.log(`  SET ${game}: more ${more}, tile ${tile}, url ${page.url()}`); }
    }
    const want = ["dots", "checkers", "chess", "durak", "hangman", "tavli", "domino", "chapayev", "reversi", "four", "battleship", "poker"].map((g) => `${g}-settings`);
    const seen = wantSeen(want);
    check(got.length === 12 && seen.ok, `SET the settings page opens for ${got.length} of 12 games (not: ${lost}); seen.tsv misses ${seen.miss}`);
    await ctx.close();
  }
  // FL. 249 battleship-fleet: my sea shooting (t16), the fleet pill turns the panel to my own sea
  if (only("FL")) {
    const { ctx, page } = await open(browser); await registerFull(page);
    await nav(page, "/table/t16");
    const pill = await page.waitForSelector('[data-testid="fleet-pill"]', { state: "visible", timeout: 15000 }).then(() => true).catch(() => false);
    // the pill sits over the sea's cells: a pointer click can land on a cell (measured 17.11: shot-i9 intercepts), so the press is dispatched to the pill itself
    const covered = pill && await page.evaluate(() => { const r = document.querySelector('[data-testid="fleet-pill"]').getBoundingClientRect(); return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)?.closest('[data-testid="fleet-pill"]') === null; });
    check(!covered, "FL the fleet pill is the topmost element at its centre (a pointer press reaches it)");
    if (pill && !covered) await page.locator('[data-testid="fleet-pill"]').click();
    const mine = pill && await page.waitForSelector('[data-fleet="mine"]', { timeout: 8000 }).then(() => true).catch(() => false);
    if (mine) await wide3(page); else console.log(`  FL url ${page.url()} screens ${JSON.stringify(await page.$$eval("[data-screen]", (e) => e.map((x) => x.getAttribute("data-screen"))))}`);
    const seen = wantSeen(["battleship-fleet"]);
    check(pill && mine && seen.ok, `FL the fleet pill (${pill}) shows my own sea (${mine}); seen.tsv misses ${seen.miss}`);
    await ctx.close();
  }
  // HF. 34/35 help-feed-1/2: the feed's «?» opens the tour, «next» goes to the second step (no data-nd4-n: shot by hand)
  if (only("HF")) {
    const { ctx, page } = await open(browser, { feed: "archive" }); await registerFull(page);
    check(ARCHIVE_FEED.length >= 6 && ARCHIVE_FEED[0].text === "Swim at 7? Bring goggles." && ARCHIVE_FEED.map((x) => x.like_count).join() === "2,3,0,6,0,1,4,0" && !ARCHIVE_FEED.some((x) => /^(All|Neighbours|Activities|Things|A phrase)$|Distance on top|\d of \d/.test(x.text)), `HF the feed under the tour is sheet 35's phrases: ${ARCHIVE_FEED.length} (${ARCHIVE_FEED.map((x) => x.text).join(" | ")})`);
    await page.waitForSelector('[data-screen="feed"]');
    await page.click('[data-testid="feed-help"]');
    const one = await page.waitForSelector('[data-testid="tour-card"][data-step="0"]', { timeout: 10000 }).then(() => true).catch(() => false);
    handBad.length = 0;
    // a screen is marked seen only when the tour card with that step is really visible at that width
    const tourAt = (n) => page.locator(`[data-testid="tour-card"][data-step="${n}"]`).isVisible().catch(() => false);
    const shootTour = async (n, id) => { if (await tourAt(n)) await handSeen(page, id); else handBad.push(`${id}@${page.viewportSize()?.width}: card step ${n} not visible`); };
    if (one) { await page.waitForTimeout(1000); await wide3(page); await page.setViewportSize({ width: 390, height: 844 }); await shootTour(0, "help-feed-1"); }
    // widths: the tour card stays on one step; each width is shot under the same name only at 390 first, then the others
    if (one) for (const [w, h] of SIZES.slice(1)) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(1200); await shootTour(0, "help-feed-1"); }
    await page.setViewportSize({ width: 390, height: 844 });
    if (one) await page.click('[data-testid="tour-next"]');
    const two = one && await page.waitForSelector('[data-testid="tour-card"][data-step="1"]', { timeout: 8000 }).then(() => true).catch(() => false);
    if (two) for (const [w, h] of SIZES) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(1200); await shootTour(1, "help-feed-2"); }
    // 55 help-phrase: the phrase card's «?» opens its tour (card-help); shot whole at all three widths, step 1
    await page.setViewportSize({ width: 390, height: 844 });
    await page.click('[data-testid="tour-skip"]').catch(() => null); await page.waitForSelector('[data-testid="tour-card"]', { state: "detached", timeout: 5000 }).catch(() => null);
    await tile(page, 1).click(); await page.waitForSelector('[data-screen="card"]', { timeout: 15000 });
    await page.click('[data-testid="card-help"]');
    const phraseTour = await page.waitForSelector('[data-testid="tour-card"][data-step="0"]', { timeout: 8000 }).then(() => true).catch(() => false);
    if (phraseTour) await shootAt(page, "help-phrase", '[data-testid="tour-card"][data-step="0"]', [390, 820, 1440]);
    const seen = wantSeen(["help-feed-1", "help-feed-2", "help-phrase"]);
    check(phraseTour, `HF the phrase card's «?» opens its tour (${phraseTour})`);
    check(one && two && seen.ok && handBad.length === 0, `HF the feed's «?» opens tour step 1 (${one}) and step 2 (${two}); seen.tsv misses ${seen.miss}; hand shots refused: ${handBad}`);
    await ctx.close();
  }
  // NF. 132 notif-ask after the first talk both agreed to (the browser has not decided: Notification.permission is "default"), 133 notif-settings at /me/notifications
  if (only("NF")) {
    const { ctx, page } = await open(browser);
    await ctx.addInitScript(() => { try { Object.defineProperty(Notification, "permission", { get: () => "default", configurable: true }); } catch {} });
    await page.goto(PREVIEW + "/", { waitUntil: "load" });
    await registerFull(page);
    await page.route("**/matches/m1/consent", (route) => ["fetch", "xhr"].includes(route.request().resourceType())
      ? route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ state: "agreed", chat_id: "chat-ag" }) }) : route.fallback());
    await page.click('[data-testid="tab-chats"]'); await page.waitForSelector('[data-screen="inbox"]');
    await page.locator('[data-testid="open-match"]').first().click(); await page.waitForSelector('[data-screen="match"]');
    await page.click('[data-testid="talk"]');
    const ask = await page.waitForSelector('[data-screen="notif-ask"]', { timeout: 15000 }).then(() => true).catch(() => false);
    if (ask) await wide3(page); else console.log(`  NF url ${page.url()} screens ${JSON.stringify(await page.$$eval("[data-screen]", (e) => e.map((x) => x.getAttribute("data-screen"))))}`);
    await ctx.close();
    const b = await open(browser); await registerFull(b.page);
    await nav(b.page, "/me/notifications");
    // the page itself: its four switches and the quiet hours (Notifications.tsx)
    const set = await b.page.waitForSelector('main[data-screen="notifications"] [data-testid="notif-quiet-0"]', { state: "visible", timeout: 15000 }).then(() => true).catch(() => false)
      && await b.page.locator('main[data-screen="notifications"] [data-testid^="notif-row-"][role="switch"]').count() === 4 && new URL(b.page.url()).pathname === "/me/notifications";
    if (set) await wide3(b.page); else console.log(`  NF settings url ${b.page.url()} screens ${JSON.stringify(await b.page.$$eval("[data-screen]", (e) => e.map((x) => x.getAttribute("data-screen"))))}`);
    await b.ctx.close();
    const seen = wantSeen(["notif-ask", "notif-settings"]);
    check(ask && set && seen.ok, `NF notif-ask after the first agreed talk (${ask}), notif-settings at /me/notifications (${set}); seen.tsv misses ${seen.miss}`);
  }
  // AP. 146 appeal: Me → restrictions (a statement on the node) → «What next: you can appeal»
  if (only("AP")) {
    const { ctx, page } = await open(browser); await registerFull(page);
    const now = Math.floor(Date.now() / 1000);
    await page.route("**/statements*", (route) => ["fetch", "xhr"].includes(route.request().resourceType())
      ? route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ items: [{ id: "st1", restriction: "hidden", facts: "A phrase was hidden", ground_kind: "contractual", ground_text: "Terms 4.2", automated_used: false, created_at: now - 3600 }], next: null }) }) : route.fallback());
    await page.click('[data-testid="tab-me"]'); await page.waitForSelector('[data-screen="me"]');
    await page.click('[data-testid="me-restrictions"]').catch(() => {});
    const list = await page.waitForSelector('[data-screen="statements"]', { timeout: 10000 }).then(() => true).catch(() => false);
    if (list) await page.getByText(/What next/i).first().click().catch(() => {});
    const ap = list && await page.waitForSelector('[data-screen="appeal"]', { timeout: 10000 }).then(() => true).catch(() => false);
    if (ap) await wide3(page); else console.log(`  AP url ${page.url()} screens ${JSON.stringify(await page.$$eval("[data-screen]", (e) => e.map((x) => x.getAttribute("data-screen"))))}`);
    const seen = wantSeen(["appeal"]);
    check(list && ap && seen.ok, `AP Me → restrictions (${list}) → what next → appeal (${ap}); seen.tsv misses ${seen.miss}`);
    await ctx.close();
  }
  // ST. 45 link-gone (/l/<unknown id>: the node answers 404)
  if (only("ST")) {
    const { ctx, page } = await open(browser);
    await ctx.route("**/l/*", (route) => ["fetch", "xhr"].includes(route.request().resourceType()) ? route.fulfill({ status: 404, contentType: "application/json", body: "{}" }) : route.fallback());
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(PREVIEW + "/l/00000000-0000-4000-8000-000000000000", { waitUntil: "load" });
    const gone = await page.waitForSelector('[data-screen="link-gone"]', { timeout: 15000 }).then(() => true).catch(() => false);
    if (gone) await wide3(page); else console.log(`  ST url ${page.url()} screens ${JSON.stringify(await page.$$eval("[data-screen]", (e) => e.map((x) => x.getAttribute("data-screen"))))}`);
    const seen = wantSeen(["link-gone"]);
    check(gone && seen.ok, `ST /l/<unknown> (${gone}); seen.tsv misses ${seen.miss}`);
    await ctx.close();
  }
  // TW. 103 tables-watch: the list's full table row (every seat taken, «watch»)
  if (only("TW")) {
    const { ctx, page } = await open(browser); await registerFull(page);
    await nav(page, "/tables");
    // the stub's t1 has both seats taken: its card says «Watch», not «Sit down» (table-row.tsx TableTile), and opens the table
    const card = page.locator('[data-testid="table-card"][data-id="t1"]');
    const row = await card.waitFor({ state: "visible", timeout: 15000 }).then(() => true).catch(() => false);
    const act = row ? await card.locator(".rw-tables-act").textContent({ timeout: 3000 }).catch(() => null) : null;
    if (row) { await wide3(page); await card.locator('[data-testid="table-open"]').click({ timeout: 5000 }).catch(() => {}); await settle(page, "table"); }
    const at = new URL(page.url()).pathname, seen = wantSeen(["tables-watch"]);
    check(row && /^watch$/i.test(act ?? "") && at === "/table/t1" && seen.ok, `TW a full table's row on the list (${row}) says «${act}» and opens it (${at}); seen.tsv misses ${seen.miss}`);
    await ctx.close();
  }
  // BZ. 91 board-zoom (the magnifier on a big board: reversi t10), 208 tavli-whole (backgammon «Whole board»)
  if (only("BZ")) {
    const { ctx, page } = await open(browser); await registerFull(page);
    await nav(page, "/table/t10");   // reversi on my move: a zoomable grid
    const plus = await page.waitForSelector('[data-testid="zoom-in"]', { state: "visible", timeout: 15000 }).then(() => true).catch(() => false);
    if (plus) await page.click('[data-testid="zoom-in"]');
    const zoomed = plus && await page.waitForSelector('[data-testid="zoom-on"]', { timeout: 8000 }).then(() => true).catch(() => false);
    if (zoomed) await wide3(page); else console.log(`  BZ url ${page.url()} screens ${JSON.stringify(await page.$$eval("[data-screen]", (e) => e.map((x) => x.getAttribute("data-screen"))))}`);
    // backgammon rolled 5 · 3, NOT my move (turn is seat 2): the app draws the whole-board hint only when !canPick (boards.tsx), as archive 208 does
    const bgView = tableOf("tbz", "dice", "backgammon", { dice: { rolled: [5, 3], claim: null, board: { points: [-2, 0, 0, 0, 0, 5, 0, 3, 0, 0, 0, -5, 5, 0, 0, 0, -3, 0, -5, 0, 0, 0, 0, 2], bar: [0, 0], off: [0, 0] } } });
    bgView.board.turn = 2;
    await fakeTable(page, bgView); await nav(page, "/table/tbz");
    const sw = await page.waitForSelector('[data-testid="bg-seg"]', { state: "visible", timeout: 15000 }).then(() => true).catch(() => false);
    if (sw) await page.getByText(/Whole board/i).first().click();   // no catch: a click that cannot land is a failed leg
    await page.waitForTimeout(800);
    // the whole board is really open: the hint line (data-testid bg-hint, shown only on the whole board) is visible and says «zoom»
    const hint = sw && await page.locator('[data-testid="bg-hint"]').isVisible().catch(() => false) && await page.getByText(/zoom/i).first().isVisible().catch(() => false);
    // the watcher shoots the table at first sight (Your half, before the click above) under tavli-whole-390: re-shoot it now, the whole board open
    if (hint && process.env.SHOTS_DIR && ARCHIVE) { ARCHIVE.done.delete("tavli-whole-390"); await handSeen(page, "tavli-whole"); }
    if (sw) await wide3(page); else console.log(`  BZ tavli url ${page.url()}`);
    const seen = wantSeen(["board-zoom", "tavli-whole"]);
    check(zoomed && sw && hint && seen.ok, `BZ the zoom on a big board (${zoomed}), the whole backgammon board (${sw}, hint ${hint}); seen.tsv misses ${seen.miss}`);
    await ctx.close();
  }
  // CST. 114 chat-stickers: a talk's «stickers» chip opens the sheet (the stand's openChat, as C1)
  if (only("CST")) {
    // the real talk has no keys in the walk (the chip is disabled: keysState is not «open»), so the stand's own chat pane (/stand/chat,
    // screens/chat-stand.tsx, keys «open») carries the chip
    const { ctx, page } = await open(browser, { base: DEV, path: "/stand/chat" }); await page.waitForSelector('[data-screen="chat"]', { timeout: 15000 });
    // the talk alone at each width first: the watcher shoots a screen once per width, named by data-screen, so with the sheet already open at 820
    // its «chat» frame would carry only the sheet's marks (101,114) and fail R1 (the tablet's talk has no marker of its own)
    await wide3(page);
    const chip = await page.waitForSelector('[data-testid="quick-stickers"]', { state: "visible", timeout: 10000 }).then(() => true).catch(() => false);
    const enabled = chip && await page.locator('[data-testid="quick-stickers"]').isEnabled();
    if (enabled) await page.click('[data-testid="quick-stickers"]');
    const sheet = enabled && await page.waitForSelector('[data-testid="chat-stickers"]', { timeout: 8000 }).then(() => true).catch(() => false);
    handBad.length = 0;
    if (sheet) {
      await wide3(page);
      // from 1440 the stand draws the talk inside the shell (T-074): the pane mounts anew and the sheet closes, so it is opened again there
      await page.setViewportSize({ width: 1440, height: heightOf(1440) }); await page.waitForTimeout(1300);
      if (!(await page.locator('[data-testid="chat-stickers"]').first().isVisible().catch(() => false))) {
        await page.click('[data-testid="quick-stickers"]', { timeout: 10000 }).catch(() => {});
        await page.waitForSelector('[data-testid="chat-stickers"]', { state: "visible", timeout: 8000 }).catch(() => {});
      }
      // shotReady waits the card's pop-in (.wpop, finite animation) and reshoots over the watcher's earlier frame
      await shotReady(page, "chat-stickers", '[data-testid="chat-stickers"]', [1440]);
    } else console.log(`  CST chip ${chip} enabled ${enabled} url ${page.url()}`);
    const seen = wantSeen(["chat-stickers"]);
    check(sheet && seen.ok && handBad.length === 0, `CST the stickers chip (${chip}, enabled ${enabled}) opens the sheet (${sheet}); seen.tsv misses ${seen.miss}; refused: ${handBad.join("; ")}`);
    await ctx.close();
  }
  // NU. 33 nearby-scroll-up (phone): scroll down past the head, then a move up brings the veil back
  if (only("NU")) {
    const { ctx, page } = await open(browser, { feed: "long" }); await registerFull(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForSelector('[data-testid="card"][data-id="ph-24"]', { state: "attached", timeout: 15000 }).catch(() => {});
    await page.mouse.move(195, 500);
    for (let i = 0; i < 8; i++) { await page.mouse.wheel(0, 200); await page.waitForTimeout(120); }
    await page.waitForTimeout(500);
    const kinds = page.locator('[data-testid="feed-kinds"]'), before = await kinds.count();   // going down: none
    for (let i = 0; i < 3; i++) { await page.mouse.wheel(0, -120); await page.waitForTimeout(150); }
    // the kinds over the list, «All» lit, and the place still in the head over them
    const up = await kinds.waitFor({ state: "visible", timeout: 8000 }).then(() => true).catch(() => false);
    await page.waitForTimeout(800);
    const all = up && await page.locator('[data-testid="kind-all"][aria-pressed="true"]').count() === 1, chips = await kinds.locator("button").count();
    const place = await page.locator('[data-testid="radius-open"]').boundingBox({ timeout: 3000 }).catch(() => null), placed = !!place && place.y >= 0 && place.y < 120;
    if (!up) console.log(`  NU url ${page.url()} scrolled ${await page.evaluate(() => document.querySelector(".k-feed-panel")?.scrollTop ?? null)}`);
    console.log("NOT AT 820, 1440: nearby-scroll-up: the kinds come back on the phone only (screens/Feed.tsx `drawing === \"phone\" && up`)");
    const seen = wantSeen(["nearby-scroll-up"]);
    check(before === 0 && up && all && chips > 1 && placed && seen.ok, `NU a move up after the scroll down (kinds ${before}) brings the kinds back (${up}, ${chips} chips, «All» lit ${all}), the place in the head (${placed}); seen.tsv misses ${seen.miss}`);
    await ctx.close();
  }
  // N66. T-066.4: the pairs of screens a walk had not shot at some width, each in its finished form (animations done), by hand (shotReady).
  // N66a arrival-1 at 390 (a cold tab, as R's LINK_WALK /arrival, which gets 820/1440 only)
  if (only("N66a")) {
    const { ctx, page } = await open(browser, { path: "/arrival" }); handBad.length = 0;
    await page.waitForSelector('main[data-screen="arrival"][data-state="code"]', { timeout: 15000 }).catch(() => {});
    await shotReady(page, "arrival-1", 'main[data-screen="arrival"][data-state="code"]', [390]);
    check(handBad.length === 0 && seenAt("arrival-1", 390), `N66a arrival-1 at 390 shot (refused: ${handBad.join("; ")})`);
    await ctx.close();
  }
  // N66r register-1, register-2, register-2b at 820 and 1440 (390 comes with the watcher): on each step resized, back to 390 to type
  if (only("N66r")) {
    const { ctx, page } = await open(browser); handBad.length = 0;
    await page.click('[data-testid="start"]'); await page.waitForSelector('[data-screen="register-1"]');
    await shotReady(page, "register-1", '[data-screen="register-1"]', [820, 1440]);
    await page.fill('[data-testid="name"]', "Alex"); await page.fill('[data-testid="age"]', "32"); await page.check('[data-testid="consent"]');
    await page.click('[data-testid="next"]'); await page.waitForSelector('[data-screen="register-2"]');
    await shotReady(page, "register-2", '[data-screen="register-2"]', [820, 1440]);
    await page.fill('[data-testid="pin"]', PIN); await page.waitForSelector('[data-screen="register-2b"]');
    await shotReady(page, "register-2b", '[data-screen="register-2b"]', [820, 1440]);
    const miss = ["register-1", "register-2", "register-2b"].flatMap((id) => [820, 1440].filter((w) => !seenAt(id, w)).map((w) => `${id}-${w}`));
    check(handBad.length === 0 && miss.length === 0, `N66r register-1/2/2b at 820 and 1440 shot (missing ${miss}; refused: ${handBad.join("; ")})`);
    await ctx.close();
  }
  // N66s the stand's panes (VITE_STAND=1, no node): chat-fade, chat-end-confirm (the «…» sheet's span and end), chat-game-board, chat-offline
  // (the device offline: the context's setOffline), departure-done (/stand/departure-done: the real DepartureDone; the node's approval is not in a walk)
  if (only("N66s")) {
    handBad.length = 0;
    const wide = [390, 820, 1440];
    const stand = async (path, steps) => {
      const { ctx, page } = await open(browser, { base: DEV, path });
      await steps(page, ctx); await ctx.close();
    };
    // chat-390/820/1440: the stand's live talk with keys «open» (chat-stand.tsx:35) and four lines; ready = a bubble of my own in the lines list (Chat.tsx:154, :161)
    await stand("/stand/chat", async (page) => { await shotReady(page, "chat", 'main[data-screen="chat"] [data-testid="lines"] [data-testid="mine"]', wide); });
    // each width opens the sheet's page anew: from 1440 the stand draws the talk in the talks' shell (chat-stand.tsx ChatShell), so the sheet starts from its first page
    for (const w of wide) for (const [id, press, sel] of [["chat-fade", "span", '[data-testid="chat-actions"][data-step="span"] [data-testid="span-60"][aria-pressed="true"]'],
      ["chat-end-confirm", "end", '[data-screen="chat-end-confirm"] [data-testid="end-confirm"]']])
      await stand("/stand/chat-more", async (page) => { await page.setViewportSize({ width: w, height: heightOf(w) }); await page.waitForTimeout(500);
        await page.click(`[data-testid="${press}"]`, { timeout: 15000 }).catch(() => {}); await shotReady(page, id, sel, [w]); });
    await stand("/stand/chat-game", async (page) => { await shotReady(page, "chat-game-board", '[data-testid="chat-game"]', wide); });
    await stand("/stand/chat", async (page, ctx) => { await page.waitForSelector('[data-screen="chat"]', { timeout: 15000 }).catch(() => {}); await ctx.setOffline(true); await shotReady(page, "chat-offline", '[data-testid="chat-offline"]', wide); });
    await stand("/stand/departure-done", async (page) => { await shotReady(page, "departure-done", 'main[data-screen="departure"][data-state="approved"]', wide); });
    const miss = ["chat-fade", "chat-end-confirm", "chat-game-board", "chat-offline", "departure-done"].flatMap((id) => wide.filter((w) => !seenAt(id, w)).map((w) => `${id}-${w}`));
    check(handBad.length === 0 && miss.length === 0, `N66s stand panes shot at 390/820/1440 (missing ${miss}; refused: ${handBad.join("; ")})`);
  }
  // N66p place-map-3, -10, -sea, -nocity, -noland. The land tiles come from open() (GEO_WALK: Natural Earth's own cells of these places); noland
  // is the node's tile cell 35_33 failing (geoFail), the rest is the app's own.
  if (only("N66p")) {
    const { ctx, page } = await open(browser, { geoFail: ["35_33"] }); await registerFull(page); handBad.length = 0;
    const go = (path) => page.evaluate((u) => { history.pushState({}, "", u); dispatchEvent(new PopStateEvent("popstate", { state: {} })); }, path);
    // T-070.5.5: 22 place by hand once «Done» is in (17.12 14:53: the watcher's 820 frame had «Recent» and the note only)
    await go("/place");
    await shotReady(page, "place", '[data-screen="place"] [data-testid="place-here"]', [390, 820, 1440]);
    await go("/feed"); await page.waitForTimeout(800);
    for (const [id, lat, lon, name, radius] of [["place-map-3", 34.68, 33.04, "Limassol", 2], ["place-map-10", 34.68, 33.04, "Limassol", 3], ["place-map-sea", 34.77, 32.42, "Paphos", 2],
      ["place-map-nocity", 24, 12, "Desert", 2], ["place-map-noland", 35.17, 33.36, "Nicosia", 3]]) {
      await page.evaluate(([p]) => localStorage.setItem("place.v1", JSON.stringify(p)), [{ lat, lon, name }]);
      await go("/place");
      await page.click('[data-testid="place-map-open"]', { timeout: 10000 }).catch(() => {});
      await page.waitForSelector('[data-testid="place-map"]', { timeout: 10000 }).catch(() => {});
      await page.locator('input[type="range"]').first().fill(String(radius)).catch((e) => handBad.push(`${id}: radius ${e.message.split("\n")[0]}`));
      await page.waitForSelector('[data-testid="place-map"]:not([data-map-state="loading"])', { timeout: 10000 }).catch(() => {});
      const told = await page.evaluate(() => `${document.querySelector('[data-testid="place-map"]')?.getAttribute("data-map-state")} | ${document.querySelector('[data-testid="place-near"]')?.textContent}`);
      console.log(`  N66p ${id}: map-state | near = ${told}`);
      await shotReady(page, id, '[data-testid="place-map"]:not([data-map-state="loading"])', [390, 820, 1440]);
      await go("/feed"); await page.waitForTimeout(800);
    }
    const miss = ["place-map-3", "place-map-10", "place-map-sea", "place-map-nocity", "place-map-noland"].flatMap((id) => [390, 820, 1440].filter((w) => !seenAt(id, w)).map((w) => `${id}-${w}`));
    check(handBad.length === 0 && miss.length === 0, `N66p place maps shot at 390/820/1440 (missing ${miss}; refused: ${handBad.join("; ")})`);
    await ctx.close();
  }
  // N66c. T-066.5.1: the advertiser's cabinet (/adv, its own page: main.tsx isCabinet), 36 pairs: cab-sign-in, -sent, -expired, -venues, -add-venue,
  // -verify, -place-qr, -offers, -new-offer, -offer-stats, -offer-stopped, -account. No node in the container: the app's calls to /adv/* are answered
  // here by page.route (cabOpen; a regex, as SPOT_LIVE_URL, unroute after the leg). Data follow the archive's sheets 151, 156, 157 (Kalinda Café
  // proved, Lemoni bar waiting for the letter; «−15% for two» live, one expired, one hidden by complaints) and the shape of depth/core/cabinet.ts.
  const CAB_URL = /^https?:\/\/[^/]+\/adv(\/[^?#]*)?(\?.*)?$/;
  const CAB_WIDE = [390, 820, 1440];
  const cabOpen = async (signed) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: "en-US" });
    if (process.env.SHOTS_DIR) await ctx.addInitScript(() => { try { localStorage.setItem("theme-when:sosed", "day"); } catch {} });
    await ctx.addInitScript(() => { try { localStorage.setItem("lang-asked", "1"); } catch {} });
    const iso = (days) => new Date(Date.now() + days * 86400000).toISOString();
    const venues = [
      { id: "v1", name: "Kalinda Café", address: "12 Anexartisias St, Limassol", verification_status: "verified", verified_at: iso(-20), envelope_expires_at: null, place: { lat: 34.6786, lon: 33.0413, area_radius: 1000 } },
      { id: "v2", name: "Lemoni bar", address: "4 Agiou Andreou St, Limassol", verification_status: "unverified", verified_at: null, envelope_expires_at: iso(9), place: { lat: 34.6842, lon: 33.0457, area_radius: 300 } },
    ];
    const offer = (id, text, discount, status, hits, complaints, ago, conditions) => ({ id, venue_id: "v1", offer_text: text, discount_value: discount, conditions, promo_code: null, external_url: null,
      redirect_hits: hits, discount_until: iso(status === "active" ? 5 : -2), status, published_at: iso(-ago), expires_at: iso(status === "active" ? 5 : -2), link: `https://xor.ad/o/${id}`, link_disabled: status === "hidden", complaints });
    const offers = [offer("o1", "for two", "−15%", "active", 34, 0, 3, "for two"), offer("o2", "second lemonade", "−100%", "expired", 12, 0, 20, null), offer("o3", "Happy hour 2 for 1", "−50%", "hidden", 5, 4, 9, null)];
    const handler = async (route) => {
      const req = route.request();
      if (!["fetch", "xhr"].includes(req.resourceType())) return route.fallback();
      const key = `${req.method()} ${new URL(req.url()).pathname}`;
      const json = (status, body) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
      if (key === "GET /adv/me") return signed ? json(200, { email: "lena@kalinda.example", email_confirmed: true, brand: "sosed" }) : json(401, { error: { code: "unauthorized" } });
      if (key === "POST /adv/signup" || key === "POST /adv/sign-in" || key === "POST /adv/sign-out") return route.fulfill({ status: 204 });
      if (key === "GET /adv/venues") return json(200, { items: venues });
      if (key === "GET /adv/offers") return json(200, { items: offers });
      return json(404, { error: { code: "not_found" } });
    };
    await ctx.route(CAB_URL, handler);
    const page = await ctx.newPage();
    return { page, done: async () => { await ctx.unroute(CAB_URL, handler); await ctx.close(); } };
  };
  const cabMiss = (ids) => ids.flatMap((id) => CAB_WIDE.filter((w) => !seenAt(id, w)).map((w) => `${id}-${w}`));
  const cabErr = (what) => (e) => handBad.push(`${what}: ${e.message.split("\n")[0]}`);
  // N66ca cab-sign-in, cab-sent (after «Get the link»), cab-expired (/adv/expired)
  if (only("N66ca")) {
    const { page, done } = await cabOpen(false); handBad.length = 0;
    await page.goto(`${PREVIEW}/adv`, { waitUntil: "load" });
    await page.fill('input[data-testid="adv-email"]', "lena@kalinda.example").catch(cabErr("cab-sign-in email"));
    await page.fill('input[data-testid="adv-contact"]', "Lena, +357 99 111111").catch(cabErr("cab-sign-in contact"));
    await shotReady(page, "cab-sign-in", 'main[data-screen="cabinet-sign-in"]', CAB_WIDE);
    await page.click('[data-testid="adv-send"]').catch(cabErr("cab-sent send"));
    await page.waitForSelector('main[data-screen="cabinet-sent"]', { timeout: 10000 }).catch(() => {});
    await shotReady(page, "cab-sent", 'main[data-screen="cabinet-sent"]', CAB_WIDE);
    await page.goto(`${PREVIEW}/adv/expired`, { waitUntil: "load" });
    await shotReady(page, "cab-expired", 'main[data-screen="cabinet-expired"]', CAB_WIDE);
    const miss = cabMiss(["cab-sign-in", "cab-sent", "cab-expired"]);
    check(handBad.length === 0 && miss.length === 0, `N66ca cab-sign-in/sent/expired shot at 390/820/1440 (missing ${miss}; refused: ${handBad.join("; ")})`);
    await done();
  }
  // N66cv cab-venues, cab-add-venue (typed), cab-verify (Lemoni bar, waiting for the letter), cab-place-qr (Kalinda Café, proved)
  if (only("N66cv")) {
    const { page, done } = await cabOpen(true); handBad.length = 0;
    const tiles = async () => { await page.goto(`${PREVIEW}/adv/venues`, { waitUntil: "load" }); await page.waitForSelector('[data-testid="venue-tile"]', { timeout: 15000 }).catch(() => {}); };
    await tiles();
    await shotReady(page, "cab-venues", 'main[data-screen="cabinet-venues"]:has([data-testid="venue-tile"][data-status="verified"]):has([data-testid="venue-tile"][data-status="unverified"])', CAB_WIDE);
    await page.click('[data-testid="venue-add-open"]').catch(cabErr("cab-add-venue open"));
    await page.waitForSelector('main[data-screen="cabinet-add-venue"]', { timeout: 10000 }).catch(() => {});
    await page.fill('[data-testid="venue-name-input"] input, input[data-testid="venue-name-input"]', "Fotis Taverna").catch(cabErr("cab-add-venue name"));
    await page.fill('[data-testid="venue-address"] input, input[data-testid="venue-address"]', "7 Anexartisias St, Limassol").catch(cabErr("cab-add-venue address"));
    await page.fill('[data-testid="venue-point"] input, input[data-testid="venue-point"]', "34.67860, 33.04130").catch(cabErr("cab-add-venue point"));
    await page.click('[data-testid="venue-radius-1000"]').catch(() => {});
    await shotReady(page, "cab-add-venue", 'main[data-screen="cabinet-add-venue"]', CAB_WIDE);
    await tiles();
    await page.click('[data-testid="venue-tile"][data-status="unverified"]').catch(cabErr("cab-verify tile"));
    await shotReady(page, "cab-verify", 'main[data-screen="cabinet-verify"]', CAB_WIDE);
    await tiles();
    await page.click('[data-testid="venue-tile"][data-status="verified"]').catch(cabErr("cab-place-qr tile"));
    await shotReady(page, "cab-place-qr", 'main[data-screen="cabinet-place-qr"]', CAB_WIDE);
    const miss = cabMiss(["cab-venues", "cab-add-venue", "cab-verify", "cab-place-qr"]);
    check(handBad.length === 0 && miss.length === 0, `N66cv cab-venues/add-venue/verify/place-qr shot at 390/820/1440 (missing ${miss}; refused: ${handBad.join("; ")})`);
    await done();
  }
  // N66co cab-offers, cab-offer-stats (the live tile), cab-offer-stopped (the hidden tile), cab-new-offer (typed)
  if (only("N66co")) {
    const { page, done } = await cabOpen(true); handBad.length = 0;
    const tiles = async () => { await page.goto(`${PREVIEW}/adv/offers`, { waitUntil: "load" }); await page.waitForSelector('[data-testid="offer-tile"]', { timeout: 15000 }).catch(() => {}); };
    await tiles();
    await shotReady(page, "cab-offers", 'main[data-screen="cabinet-offers"]:has([data-testid="offer-tile"][data-status="active"]):has([data-testid="offer-tile"][data-status="hidden"])', CAB_WIDE);
    await page.click('[data-testid="offer-tile"][data-status="active"]').catch(cabErr("cab-offer-stats tile"));
    await page.waitForFunction(() => document.querySelector('main[data-screen="cabinet-offer-stats"]')?.textContent?.includes("Kalinda"), null, { timeout: 10000 }).catch(() => {});
    await shotReady(page, "cab-offer-stats", 'main[data-screen="cabinet-offer-stats"]', CAB_WIDE);
    await tiles();
    await page.click('[data-testid="offer-tile"][data-status="hidden"]').catch(cabErr("cab-offer-stopped tile"));
    await shotReady(page, "cab-offer-stopped", 'main[data-screen="cabinet-offer-stopped"]', CAB_WIDE);
    await page.goto(`${PREVIEW}/adv/new-offer`, { waitUntil: "load" });
    await page.waitForFunction(() => document.querySelector('main[data-screen="cabinet-new-offer"]')?.textContent?.includes("Kalinda"), null, { timeout: 15000 }).catch(() => {});
    await page.fill('[data-testid="offer-text"] input, [data-testid="offer-text"] textarea, input[data-testid="offer-text"], textarea[data-testid="offer-text"]', "Second coffee free for two").catch(cabErr("cab-new-offer text"));
    await page.click('[data-testid="offer-kind-minus20"]').catch(() => {});
    await page.click('[data-testid="offer-for-two"]').catch(() => {});
    await shotReady(page, "cab-new-offer", 'main[data-screen="cabinet-new-offer"]', CAB_WIDE);
    const miss = cabMiss(["cab-offers", "cab-offer-stats", "cab-offer-stopped", "cab-new-offer"]);
    check(handBad.length === 0 && miss.length === 0, `N66co cab-offers/offer-stats/offer-stopped/new-offer shot at 390/820/1440 (missing ${miss}; refused: ${handBad.join("; ")})`);
    await done();
  }
  // N66cm cab-account (the address /adv/account: the phone has no way in, as the archive)
  if (only("N66cm")) {
    const { page, done } = await cabOpen(true); handBad.length = 0;
    await page.goto(`${PREVIEW}/adv/account`, { waitUntil: "load" });
    await page.waitForFunction(() => /@/.test(document.querySelector('[data-testid="account-email"]')?.textContent ?? ""), null, { timeout: 15000 }).catch(() => {});
    await shotReady(page, "cab-account", 'main[data-screen="cabinet-account"]', CAB_WIDE);
    const miss = cabMiss(["cab-account"]);
    check(handBad.length === 0 && miss.length === 0, `N66cm cab-account shot at 390/820/1440 (missing ${miss}; refused: ${handBad.join("; ")})`);
    await done();
  }
  // N66r3. T-066.5.2: register-3 (the paper code) at 820 and 1440; at 390 the watcher shoots it in registerFull
  if (only("N66r3")) {
    const { ctx, page } = await open(browser); handBad.length = 0;
    await page.click('[data-testid="start"]'); await page.waitForSelector('[data-screen="register-1"]');
    await page.fill('[data-testid="name"]', "Alex"); await page.fill('[data-testid="age"]', "32"); await page.check('[data-testid="consent"]');
    await page.click('[data-testid="next"]'); await page.waitForSelector('[data-screen="register-2"]');
    await page.fill('[data-testid="pin"]', PIN); await page.waitForSelector('[data-screen="register-2b"]');
    await page.fill('[data-testid="pin-again"]', PIN); await page.waitForSelector('[data-screen="register-3"]', { timeout: 90000 });
    await shotReady(page, "register-3", '[data-screen="register-3"]', [820, 1440]);
    const miss = [820, 1440].filter((w) => !seenAt("register-3", w));
    check(handBad.length === 0 && miss.length === 0, `N66r3 register-3 at 820 and 1440 shot (missing ${miss}; refused: ${handBad.join("; ")})`);
    await ctx.close();
  }
  // N66n. T-066.5.2: nearby (31), the feed with the sheet's own phrases (the stub's feed: "nearby" reads them off the sheet); the feed has no
  // data-nd4-id for its plain state, so the leg names and shoots it by hand
  if (only("N66n")) {
    const { ctx, page } = await open(browser, { feed: "nearby" }); await registerFull(page); handBad.length = 0;
    await shotReady(page, "nearby", '[data-screen="feed"]:has([data-testid="card"])', [390, 820, 1440]);
    const miss = [390, 820, 1440].filter((w) => !seenAt("nearby", w));
    check(handBad.length === 0 && miss.length === 0, `N66n nearby shot at 390/820/1440 (missing ${miss}; refused: ${handBad.join("; ")})`);
    await ctx.close();
  }
  // N66o. T-066.5.2: composer-offer (61): the node refuses a link or a phone with offer: true (the stub's saying: "offer", the 422 as
  // phrase.test.ts has it); the composer keeps the text and says the refusal
  if (only("N66o")) {
    const { ctx, page } = await open(browser, { saying: "offer" }); await registerFull(page); handBad.length = 0;
    await nav(page, "/write");
    await page.fill('[data-testid="text"]', "Coffee at Kalinda this afternoon? I have an hour.", { timeout: 15000 }).catch((e) => handBad.push(`composer-offer text: ${e.message.split("\n")[0]}`));
    await page.click('[data-testid="send"]').catch((e) => handBad.push(`composer-offer send: ${e.message.split("\n")[0]}`));
    await page.waitForSelector('main[data-screen="composer"][data-state="refused"]', { timeout: 15000 }).catch(() => {});
    await shotReady(page, "composer-offer", 'main[data-screen="composer"][data-state="refused"]', [390, 820, 1440]);
    const miss = [390, 820, 1440].filter((w) => !seenAt("composer-offer", w));
    check(handBad.length === 0 && miss.length === 0, `N66o composer-offer shot at 390/820/1440 (missing ${miss}; refused: ${handBad.join("; ")})`);
    await ctx.close();
  }
  // N66t. T-066.5.2: the stand's panes of a talk (VITE_STAND=1, no node): chat-keys (the peer asks for new keys), chat-safety (the code's
  // screen), chat-game-offer (Nino offers chess), each the real ChatPane / ChatGamePane (screens/chat-stand.tsx)
  if (only("N66t")) {
    handBad.length = 0;
    const wide = [390, 820, 1440];
    const stand = async (path, steps) => { const { ctx, page } = await open(browser, { base: DEV, path }); await steps(page); await ctx.close(); };
    await stand("/stand/chat-keys", (page) => shotReady(page, "chat-keys", '[data-testid="rekey-asked"]', wide));
    await stand("/stand/chat-safety", (page) => shotReady(page, "chat-safety", '[data-screen="chat-safety"]', wide));
    await stand("/stand/chat-game-offer", (page) => shotReady(page, "chat-game-offer", '[data-testid="chat-game"][data-stage="offered"]', wide));
    const miss = ["chat-keys", "chat-safety", "chat-game-offer"].flatMap((id) => wide.filter((w) => !seenAt(id, w)).map((w) => `${id}-${w}`));
    check(handBad.length === 0 && miss.length === 0, `N66t stand panes of a talk shot at 390/820/1440 (missing ${miss}; refused: ${handBad.join("; ")})`);
  }
  // N66g. T-066.5.2: game-reconnect (99): a table's room that was live and dropped. The ticket is answered 200 once and the socket (page.routeWebSocket,
  // no node behind it) opens and is closed 1011 soon after; the next tickets are 503, so the room keeps retrying (table_room.ts) and the table says
  // «Reconnecting…» (Table.tsx `reconnecting`: only a room that was live)
  if (only("N66g")) {
    let tickets = 0, opened = 0;
    const { ctx, page } = await open(browser, { wsRoute: { url: /\/chat(\?.*)?$/, handler: (ws) => { opened++; setTimeout(() => ws.close({ code: 1011, reason: "walk: the line dropped" }), 1500); } } });
    await registerFull(page); handBad.length = 0;
    await page.route(/\/tables\/t-checkers\/ticket$/, (route) => {
      if (!["fetch", "xhr"].includes(route.request().resourceType())) return route.fallback();
      return ++tickets === 1 ? route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ticket: "walk" }) })
        : route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: { code: "unavailable" } }) });
    });
    await nav(page, "/table/t-checkers");
    const dropped = await page.waitForSelector('[data-testid="reconnecting"]', { timeout: 30000 }).then(() => true).catch(() => false);
    console.log(`  N66g tickets ${tickets}, sockets ${opened}, reconnecting ${dropped}`);
    await shotReady(page, "game-reconnect", '[data-testid="reconnecting"]', [390, 820, 1440]);
    const miss = [390, 820, 1440].filter((w) => !seenAt("game-reconnect", w));
    check(dropped && opened >= 1 && handBad.length === 0 && miss.length === 0, `N66g game-reconnect shot at 390/820/1440 (sockets ${opened}, missing ${miss}; refused: ${handBad.join("; ")})`);
    await ctx.close();
  }
  // N66m. T-066.5.2: the two sides of a move, arrival-2/3 and departure-2/3. The node's transfer routes (/sessions/*) are answered here by page.route
  // (SESS_URL, as CAB_URL); the keys, the envelopes and the check signs are the app's own (the browser derives the code, seals and opens), and
  // THIS WALK is the other device: it derives the same keys from the code in node (argon2id of hash-wasm, the parameters of depth/core/pin.ts
  // and transfer.ts) and seals/opens the same envelopes with node's webcrypto, as depth/core/transfer.ts does. If the two sides disagreed, the
  // app would show «garbled» or no screen at all, and the leg fails. depth/core/transfer.ts stays the one spec: change it, change this.
  const SESS_URL = /^https?:\/\/[^/]+\/sessions(\/[^?#]*)?(\?.*)?$/;
  const T_DOMAIN = "xor.ad/device-link/v1";
  const t8 = (x) => new TextEncoder().encode(x);
  const b64u = (u8) => Buffer.from(u8).toString("base64url");
  const unb64u = (x) => new Uint8Array(Buffer.from(x, "base64url"));
  const tcat = (...p) => { const o = new Uint8Array(p.reduce((n, x) => n + x.length, 0)); let at = 0; for (const x of p) { o.set(x, at); at += x.length; } return o; };
  const sub = globalThis.crypto.subtle;
  const transferKeys = async (code) => {
    const { createRequire } = await import("node:module");
    let argon2id = null;
    for (const dir of [process.env.HASH_WASM_DIR, "/tmp/w/depth", new URL("../../depth", import.meta.url).pathname]) {
      if (!dir) continue;
      try { argon2id = createRequire(`${dir}/package.json`)("hash-wasm").argon2id; break; } catch {}
    }
    if (!argon2id) throw new Error("hash-wasm not found (the container's /tmp/w/depth/node_modules, depth/node_modules, or HASH_WASM_DIR)");
    const m = await argon2id({ password: t8(code), salt: t8(T_DOMAIN), parallelism: 1, iterations: 3, memorySize: 64 * 1024, hashLength: 64, outputType: "binary" });
    return { lookupId: b64u(m.slice(0, 32)), secret: m.slice(32, 64) };
  };
  const claimAD = (keys) => t8(`${T_DOMAIN}\nclaim\n${keys.lookupId}`);
  const gcmKey = (secret, use) => sub.importKey("raw", secret, { name: "AES-GCM", length: 256 }, false, use);
  const openClaimN = async (keys, envelope) => {
    const b = unb64u(envelope);
    return JSON.parse(new TextDecoder().decode(await sub.decrypt({ name: "AES-GCM", iv: b.slice(0, 12), additionalData: claimAD(keys) }, await gcmKey(keys.secret, ["decrypt"]), b.slice(12))));
  };
  const sealClaimN = async (keys, claimant) => {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    return b64u(tcat(iv, new Uint8Array(await sub.encrypt({ name: "AES-GCM", iv, additionalData: claimAD(keys) }, await gcmKey(keys.secret, ["encrypt"]), t8(JSON.stringify(claimant))))));
  };
  const spkiOf = async (k) => b64u(new Uint8Array(await sub.exportKey("spki", k)));
  const newClaimant = async (label) => {
    const sign = await sub.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    const wrap = await sub.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
    return { sign_pub: await spkiOf(sign.publicKey), wrap_pub: await spkiOf(wrap.publicKey), label };
  };
  const sealReplyN = async (keys, claimant) => {
    const long = await sub.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    const eph = await sub.generateKey({ name: "ECDH", namedCurve: "P-256" }, false, ["deriveBits"]);
    const theirs = await sub.importKey("spki", unb64u(claimant.wrap_pub), { name: "ECDH", namedCurve: "P-256" }, false, []);
    const shared = new Uint8Array(await sub.deriveBits({ name: "ECDH", public: theirs }, eph.privateKey, 256));
    const header = t8(JSON.stringify({ identity_id: "id-walk-old", long_pub: await spkiOf(long.publicKey), eph_pub: await spkiOf(eph.publicKey) }));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ikm = await sub.importKey("raw", tcat(shared, keys.secret), "HKDF", false, ["deriveKey"]);
    const wrapKey = await sub.deriveKey({ name: "HKDF", hash: "SHA-256", salt: new Uint8Array(), info: t8(`${T_DOMAIN}\nreply`) }, ikm, { name: "AES-GCM", length: 256 }, false, ["wrapKey", "unwrapKey"]);
    const pairHash = new Uint8Array(await sub.digest("SHA-256", tcat(unb64u(claimant.sign_pub), unb64u(claimant.wrap_pub))));
    const additionalData = tcat(t8(`${T_DOMAIN}\nreply\n${keys.lookupId}\n`), pairHash, header);
    const sealed = new Uint8Array(await sub.wrapKey("pkcs8", long.privateKey, wrapKey, { name: "AES-GCM", iv, additionalData }));
    return b64u(tcat(new Uint8Array([header.length >> 8, header.length & 255]), header, iv, sealed));
  };
  // the node's side of /sessions/*: `st.mode` says what GET /sessions/:lookup answers (waiting; claimed, with `claimEnvelope` when the walk is the
  // claimant; approved, with `reply`)
  const sessionsOn = async (page) => {
    const st = { mode: "claimed", claimBody: null, invite: null, claimEnvelope: null, reply: null, asked: 0 };
    await page.route(SESS_URL, async (route) => {
      const req = route.request();
      if (!["fetch", "xhr"].includes(req.resourceType())) return route.fallback();
      const key = `${req.method()} ${new URL(req.url()).pathname}`;
      const json = (status, body) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
      if (key === "POST /sessions/claim") { st.claimBody = JSON.parse(req.postData() ?? "{}"); return json(200, {}); }
      if (key === "POST /sessions/invite") { st.invite = JSON.parse(req.postData() ?? "{}"); return json(200, { expires_in: 120 }); }
      if (/^GET \/sessions\/[^/]+$/.test(key)) {
        st.asked++;
        if (st.mode === "approved") return json(200, { state: "approved", reply_envelope: st.reply, session_id: "sess-walk-new" });
        if (st.mode === "claimed" && st.claimEnvelope) return json(200, { state: "claimed", claim_envelope: st.claimEnvelope });
        return json(200, { state: st.mode });
      }
      if (/^POST \/sessions\/[^/]+\/ack$/.test(key)) return json(200, {});
      return json(404, { error: { code: "not_found" } });
    });
    return st;
  };
  const MOVE_WIDE = [390, 820, 1440];
  const moveMiss = (ids) => ids.flatMap((id) => MOVE_WIDE.filter((w) => !seenAt(id, w)).map((w) => `${id}-${w}`));
  // N66ma arrival-2 (the check signs, waiting for the old device) and arrival-3 (the old device said «it is me»: the new PIN)
  if (only("N66ma")) {
    const { ctx, page } = await open(browser, { path: "/arrival" }); handBad.length = 0;
    const st = await sessionsOn(page);
    const CODE = "K7QM2XWDP";
    await page.waitForSelector('main[data-screen="arrival"][data-state="code"]', { timeout: 15000 }).catch(() => {});
    await page.fill('[data-testid="arrive-code"]', CODE).catch((e) => handBad.push(`arrival code: ${e.message.split("\n")[0]}`));
    await page.waitForSelector('main[data-screen="arrival"][data-state="claimed"]:has([data-testid="arrive-check"])', { timeout: 60000 }).catch(() => {});
    await shotReady(page, "arrival-2", 'main[data-screen="arrival"][data-state="claimed"]:has([data-testid="arrive-check"])', MOVE_WIDE);
    // the old device: the same keys from the same code; the claim must open with them, or the app's envelope is not the protocol's
    let opened = false;
    try {
      const keys = await transferKeys(CODE);
      const claimant = await openClaimN(keys, st.claimBody.envelope);
      opened = keys.lookupId === st.claimBody.lookup_id && typeof claimant.sign_pub === "string";
      st.reply = await sealReplyN(keys, claimant); st.mode = "approved";
    } catch (e) { handBad.push(`arrival: the walk could not open the app's claim: ${e.message.split("\n")[0]}`); }
    await page.waitForSelector('main[data-screen="arrival"][data-state="approved"]', { timeout: 40000 }).catch(() => {});
    await shotReady(page, "arrival-3", 'main[data-screen="arrival"][data-state="approved"]', MOVE_WIDE);
    const miss = moveMiss(["arrival-2", "arrival-3"]);
    check(opened && handBad.length === 0 && miss.length === 0, `N66ma arrival-2/3 shot at 390/820/1440 (claim opened with the code's keys: ${opened}; missing ${miss}; refused: ${handBad.join("; ")})`);
    await ctx.close();
  }
  // N66md departure-2 (the code, its minutes) and departure-3 (somebody typed it: who and the check signs): Me → Security → Move, the PIN, «Get the code»
  if (only("N66md")) {
    const { ctx, page } = await open(browser); await registerFull(page); handBad.length = 0;
    const st = await sessionsOn(page);
    st.mode = "waiting";
    await page.click('[data-testid="tab-me"]'); await page.waitForSelector('[data-screen="me"]');
    await page.click('[data-testid="me-hub-security"]'); await page.waitForSelector('[data-testid="me-move"]');
    await page.click('[data-testid="me-move"]'); await page.waitForSelector('[data-screen="departure"]');
    await page.fill('[data-testid="move-pin"]', PIN).catch((e) => handBad.push(`departure pin: ${e.message.split("\n")[0]}`));
    await page.click('[data-testid="move-go"]').catch((e) => handBad.push(`departure go: ${e.message.split("\n")[0]}`));
    await page.waitForSelector('[data-testid="move-code"]', { timeout: 30000 }).catch(() => {});
    await shotReady(page, "departure-2", 'main[data-screen="departure"][data-state="waiting"]:has([data-testid="move-code"])', MOVE_WIDE);
    // the new device: the code is read off the screen, the keys derived from it must give the lookup the app invited with
    let same = false;
    try {
      const code = ((await page.getAttribute('[data-testid="move-code"]', "aria-label")) ?? "").replace(/[^0-9A-Z]/g, "");
      const keys = await transferKeys(code);
      same = keys.lookupId === st.invite?.lookup_id;
      st.claimEnvelope = await sealClaimN(keys, await newClaimant("Pixel 8 · Chrome")); st.mode = "claimed";
    } catch (e) { handBad.push(`departure: the walk could not take the code: ${e.message.split("\n")[0]}`); }
    await page.waitForSelector('[data-testid="move-check"]', { timeout: 40000 }).catch(() => {});
    await shotReady(page, "departure-3", 'main[data-screen="departure"][data-state="claimed"]:has([data-testid="move-check"])', MOVE_WIDE);
    const miss = moveMiss(["departure-2", "departure-3"]);
    check(same && handBad.length === 0 && miss.length === 0, `N66md departure-2/3 shot at 390/820/1440 (the code's keys give the app's lookup: ${same}; missing ${miss}; refused: ${handBad.join("; ")})`);
    await ctx.close();
  }
  if (only("AD2")) {
    console.log("NOT AT 390, 820: ad-panel: the empty-panel slot lives in the desktop's empty right pane (shell/EmptyPane.tsx:11, rendered at --bp-desktop only: shell/App.tsx:154, :486-488)");
    console.log("NOT AT 390, 820: ad-sidebar: the sidebar slot is under the laptop rail only (shell/TabBar.tsx:56 inside `if (desk)`; the tablet's 80 px rail has no room, comment at :55)");
  }
  // AD2. the 16 ad slots not in AD (VITE_ADS=1 build): each is reached, found by data-ad (the slot's place), shot by hand and written to seen.tsv
  if (only("AD2")) for (const [id, place, opts, how] of [
    ["ad-tables", "tables list", {}, async (p) => nav(p, "/tables")],
    // my own dots table alone (t7), the puzzle not opened: the waiting table's slot (the early «before» screen of a four-in-a-row table t6 has none)
    ["ad-wait", "while you wait", {}, async (p) => nav(p, "/table/t7")],
    ["ad-summary", "after a game", {}, async (p) => { await nav(p, "/table/t3"); await p.click('[data-testid="over-open"]', { timeout: 15000 }).catch(() => {}); }],
    ["ad-game-lost", "game lost", {}, async (p) => { await fakeTable(p, tableOf("tl", "dots", "3x3", { dots: { n: 3, edges: [], boxes: {} } }, { over: true, score: { 1: 1, 2: 3 }, winners: [2] })); await nav(p, "/table/tl"); }],
    ["ad-puzzle-solved", "puzzle solved", {}, async (p) => { await nav(p, "/table/t8"); await p.locator('[data-testid="solo-open"]').first().click({ timeout: 15000 }).catch(() => {});
      for (let i = 0; i < 36; i++) { if (await p.locator('[data-testid="solo"][data-over]').count()) break; await p.locator(`[data-testid="solo-cell-${i}"]`).click().catch(() => {}); } }],
    ["ad-watch", "watching", {}, async (p) => nav(p, "/table/t4")],
    ["ad-full-rules", "rules, between sections", {}, async (p) => { await nav(p, "/table/g-four"); await p.click('[data-testid="start-rules"]', { timeout: 15000 }).catch(() => {}); await p.click('[data-testid="rules-more"]', { timeout: 8000 }).catch(() => {}); }],
    ["ad-tables-empty", "no tables", { tables: "empty" }, async (p) => nav(p, "/tables")],
    ["ad-inbox-empty", "no talks", { inbox: "empty" }, async (p) => nav(p, "/inbox")],
    ["ad-offer-gone", "talk missed", { inbox: "gone" }, async (p) => { await nav(p, "/inbox"); await p.locator('[data-testid="match"][data-id="m1"] [role="button"]').first().click({ timeout: 10000 }).catch(() => {}); }],
    ["ad-offer-waiting", "waiting for a reply", {}, async (p) => { await p.click('[data-testid="tab-chats"]'); await p.locator('[data-testid="open-match"]').first().click({ timeout: 10000 }); await p.click('[data-testid="talk"]'); }],
    ["ad-link-gone", "dead link", {}, "link"],
    ["ad-composer-limit", "hour limit", { saying: "rapid" }, async (p) => { await nav(p, "/write"); await p.fill('[data-testid="text"]', "Who lends a drill for an hour?", { timeout: 15000 }); await p.click('[data-testid="send"]'); }],
    ["ad-me", "me, bottom", {}, async (p) => nav(p, "/me")],
    ["ad-panel", "empty panel (wide)", {}, async (p) => { await p.setViewportSize({ width: 1440, height: 900 }); await nav(p, "/tables");
      if (!(await p.locator('[data-ad="empty panel (wide)"]:visible').first().waitFor({ timeout: 6000 }).then(() => true).catch(() => false))) await nav(p, "/inbox"); }],
    ["ad-sidebar", "sidebar (laptop)", {}, async (p) => { await p.setViewportSize({ width: 1440, height: 900 }); await nav(p, "/feed"); }],
  ]) {
    const { ctx, page } = await open(browser, opts); 
    let seen = false;
    if (how === "link") {
      await ctx.route("**/l/*", (route) => ["fetch", "xhr"].includes(route.request().resourceType()) ? route.fulfill({ status: 404, contentType: "application/json", body: "{}" }) : route.fallback());
      await page.goto(PREVIEW + "/l/00000000-0000-4000-8000-000000000000", { waitUntil: "load" });
    } else { await registerFull(page); await how(page); }
    const slot = page.locator(`[data-ad="${place}"]:visible`).first();
    seen = await slot.waitFor({ state: "attached", timeout: 15000 }).then(() => true).catch(() => false);
    const at = []; handBad.length = 0;
    if (seen) for (const [width, height] of (id === "ad-panel" || id === "ad-sidebar" ? [[1440, 900]] : SIZES)) {
      await page.setViewportSize({ width, height }); await page.waitForTimeout(1300);
      await slot.scrollIntoViewIfNeeded().catch(() => {}); await page.waitForTimeout(400);
      // T-070.5.7: ad-tables-empty is this leg's shot over the watcher's (the feed's empty-ad frame took the id at 1440 first)
      if (await slot.isVisible().catch(() => false)) { at.push(width); if (id === "ad-tables-empty") ARCHIVE?.done.delete(`${id}-${width}`); await handSeen(page, id); }
    }
    else console.log(`  AD2 ${id}: url ${page.url()} screens ${JSON.stringify(await page.$$eval("[data-screen]", (e) => e.map((x) => x.getAttribute("data-screen"))))}`);
    const miss = at.filter((w) => !seenAt(id, w));   // every width the leg reports is in seen.tsv for this slot
    check(seen && at.length > 0 && miss.length === 0 && handBad.length === 0, `AD2 ${id}: the slot «${place}» stands (url ${new URL(page.url()).pathname}; visible at ${at.join(",") || "none"}; seen.tsv misses widths ${miss}; hand shots refused: ${handBad})`);
    await ctx.close();
  }
} finally {
  console.log(`geo tiles: served ${geoLog.served.size} [${[...geoLog.served].sort()}], 404 ${geoLog.missing.size} [${[...geoLog.missing].sort()}], 500 ${geoLog.failed.size} [${[...geoLog.failed].sort()}]`);
  await browser.close();
}
const bad = results.filter((r) => !r.ok).length;
console.log(`${results.length - bad}/${results.length} passed`);
process.exit(bad ? 1 : 0);
