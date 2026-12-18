// Shots of archive screens for scripts/design/nd4-compare.py (GOALS §7 session 6, 14.11.2026, quorum: variant C).
// A walk calls watchArchive(page, dir, ids) on each page it opens: every archive screen that shows (data-nd4-n, put on
// each generated screen's root by nd4-extract.py) is shot once per width as <inventory id>-<width>.png, and seen.tsv
// lists what the walk reached. It only reads and shoots: no click, no resize, so a walk's legs run as without it.
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";

// inventory.csv → Map(archive number → inventory id), live rows only (status keep/new)
// RFC 4180 rows: a quoted cell may hold commas, newlines and doubled quotes (titles such as «Рядом, блок»)
export function csvRows(text) {
  const rows = []; let row = [], cell = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === ",") { row.push(cell); cell = ""; }
    else if (c === "\n") { row.push(cell); rows.push(row); row = []; cell = ""; }
    else if (c !== "\r") cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

export function archiveIds(csv) {
  const rows = csvRows(csv.trim());
  const head = rows.shift();
  const [n, id, status] = ["n", "id", "status"].map((k) => head.indexOf(k));
  return new Map(rows.filter((c) => ["keep", "new"].includes(c[status])).map((c) => [c[n], c[id]]));
}

export const readArchiveIds = (path = new URL("../../docs/newdesign4/inventory.csv", import.meta.url)) => archiveIds(readFileSync(path, "utf8"));

// the app's data-screen names that differ from the inventory id of the same archive screen (14.11, read off app/src); T-070.5.1: data-screen "offer" is Offer.tsx = 63 offer-exit, not 110 offer (that is Match.tsx)
export const screenAlias = (s) => ({ "me-hub-security": "me-security", "me-hub-visibility": "me-visibility", offer: "offer-exit" })[s] ?? s.replace(/^cabinet-/, "cab-");

// one generated family serves every game (game-wait is drawn once, from checkers' 172): on a table the shot is the
// table's game at the same step, «checkers-wait» on a dots table is dots-wait (164); the app's game ids → the archive's
const GAME_ALIAS = { backgammon: "tavli", dominoes: "domino" };
export function gameScreen(mark, ids, byId) {
  const [n, game] = mark.split("|");
  if (!game) return n;
  if (n.startsWith("step:")) return byId.get(`${GAME_ALIAS[game] ?? game}-${n.slice(5)}`);
  const step = (ids.get(n) ?? "").match(/^(dots|checkers|chess|durak|hangman|tavli|domino|chapayev|reversi|four|battleship|poker)-(.+)$/)?.[2];
  return (step && byId.get(`${GAME_ALIAS[game] ?? game}-${step}`)) || n;
}

export const shotName = (ids, n, width) => `${ids.get(String(n)) ?? `n${n}`}-${width}`;

// T-070.5.2: names (<id>-<width>) already in dir/seen.tsv (columns n, id, width), so a second walk process writing into the same dir does not reshoot them
export function seenDone(dir) {
  const f = `${dir}/seen.tsv`;
  const done = new Set();
  if (!existsSync(f)) return done;
  for (const line of readFileSync(f, "utf8").split("\n")) {
    const [n, id, width] = line.split("\t");
    if (n && width) done.add(`${id || `n${n}`}-${width}`);
  }
  return done;
}

// T-070.6.1: the screen column of seen.tsv, read in the page (passed to page.evaluate, so it uses nothing from this module).
// The open pane wins: at 820/1440 a talk, a match or the composer stands beside a list, and the list's <main> comes first
// in the page (17.12 14:53: composer, offer, chat-game at 1440 were signed «feed»/«inbox»). Pane = the last visible
// section.k-ch-pane (Match.tsx TalkFrame data-pane, Chat.tsx data-testid="chat-pane" → "chat"); else the LAST visible
// <main> (an overlay or a side screen is drawn after its base). Plus ":" + data-over or data-state when set; none → "-".
export const screenOfPage = () => {
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const pane = [...document.querySelectorAll("section.k-ch-pane")].filter(vis).pop();
  const m = [...document.querySelectorAll("main")].filter(vis).pop();
  const name = pane ? (pane.getAttribute("data-pane") || (pane.getAttribute("data-testid") === "chat-pane" ? "chat" : "")) : m?.dataset.screen;
  const el = pane || m;
  const st = el && (el.getAttribute("data-over") || el.getAttribute("data-state"));
  return name ? name + (st ? ":" + st : "") : "-";
};

// T-070.6.1: the marks the watcher names a screen by, read in the page: every visible data-nd4-n with its table's game
// («172|four»), a table's step («step:wait|four»), a screen's own state name («id:feed-empty»). data-screen is left out on
// purpose: it is the weak name (offer's exit page was data-screen="offer", T-070.5.1) that R1 checks against these marks.
export const marksOfPage = () => {
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  return [...document.querySelectorAll("[data-nd4-n]")].filter(vis).map((e) => e.dataset.nd4N + "|" + (e.closest("[data-nd4-game]")?.getAttribute("data-nd4-game") ?? ""))
    // a table's steps drawn by families with no archive number of their own (table-start, rules): the testid names the step
    .concat([...document.querySelectorAll('[data-nd4-game] :is([data-testid="table-start"], [data-testid="rules-short"], [data-testid="rules-full"])')]
      .filter((e) => e.getBoundingClientRect().height > 0)
      .map((e) => `step:${e.closest("[data-nd4-step]")?.getAttribute("data-nd4-step") ?? ({ "table-start": "start", "rules-short": "rules", "rules-full": "full-rules" })[e.getAttribute("data-testid")]}|${e.closest("[data-nd4-game]").getAttribute("data-nd4-game")}`))
    // a table root that names its archive step itself (Table.tsx data-nd4-step: wait, start, turn, over)
    .concat([...document.querySelectorAll("[data-nd4-game][data-nd4-step]")].filter((e) => e.getBoundingClientRect().height > 0)
      .map((e) => `step:${e.getAttribute("data-nd4-step")}|${e.getAttribute("data-nd4-game")}`))
    // a screen that names its archive state itself (Feed.tsx data-nd4-id: feed-loading, feed-error, feed-empty, …)
    .concat([...document.querySelectorAll("[data-nd4-id]")].filter((e) => e.getBoundingClientRect().height > 0).map((e) => "id:" + e.getAttribute("data-nd4-id")));
};

// a mark → the archive number it names (null when none): «id:x» by the inventory id, the rest through gameScreen
export const markScreen = (x, ids, byId) => (x.startsWith("id:") ? byId.get(screenAlias(x.slice(3))) : gameScreen(x, ids, byId)) ?? null;

// T-070.6.1: seen.tsv column 5 = the archive numbers the marks name, unique, sorted, comma-joined (none → "-"). A game's
// shared family marker (172 checkers-wait on four's wait) names four-wait here, as it does for the shot's name.
export const markersOf = (marks, ids, byId) => [...new Set(marks.map((x) => markScreen(x, ids, byId)).filter(Boolean).map(String))].sort().join(",") || "-";

// T-070.1.1: what the page shows now, for seen.tsv columns 4-5 (shootVisible and back-walk's handSeen write the same format)
export const pageSeen = async (page, ids = readArchiveIds()) => {
  // a string expression (not eval inside the page: the app's CSP may refuse it); both helpers are self-contained
  const { screen, marks } = await page.evaluate(`({ screen: (${screenOfPage})(), marks: (${marksOfPage})() })`);
  return { screen, markers: markersOf(marks, ids, new Map([...ids].map(([n, id]) => [id, n]))) };
};

// one pass: shoot the screens on the page not shot yet at this width; returns the names shot
export async function shootVisible(page, dir, ids, done) {
  // a field in focus means a leg is typing: a shot then can cost it the input (14.11, reissue-confirm stayed disabled)
  // T-070.1: seen.tsv also records what the page really showed at the frame: screen (screenOfPage) and markers (markersOf).
  // T-070.5.6: everything is read in ONE evaluate (no gap for the page to change between reads). No wait for rest here:
  // waiting made the watcher slower than the legs (33 rows, not 47).
  // T-070.6.1: the marks come from marksOfPage; the shot's names add every visible data-screen («id:<name>»: a hand-built
  // screen whose name is an inventory id is that archive screen too), the seen markers do not (R1 holds the name against them)
  const read = await page.evaluate(`({ screen: (${screenOfPage})(), marks: (${marksOfPage})(),
    typing: !!document.activeElement?.matches?.("input, textarea, [contenteditable]"),
    named: [...document.querySelectorAll("[data-screen]")].filter((e) => e.getBoundingClientRect().height > 0).map((e) => "id:" + e.dataset.screen) })`);
  const { screen, marks } = read;
  const byId = new Map([...ids].map(([n, id]) => [id, n]));
  const markers = markersOf(marks, ids, byId);
  const ns = read.typing ? [] : marks.concat(read.named).map((x) => markScreen(x, ids, byId)).filter(Boolean);
  const width = page.viewportSize()?.width ?? 0, shot = [];
  for (const n of new Set(ns)) {
    const name = shotName(ids, n, width);
    if (done.has(name)) continue;
    done.add(name);
    // T-066.8.1: a leg may change the width between the read above and the shot (20261213-185555: feed-loading-1440 came
    // out 390x844, a frame mismatch); the PNG's own width (IHDR, bytes 16-19) must be the name's, else the shot is dropped
    // and left to the next tick
    const png = await page.screenshot();
    if (png.readUInt32BE(16) !== width) { done.delete(name); continue; }
    writeFileSync(`${dir}/${name}.png`, png);
    appendFileSync(`${dir}/seen.tsv`, `${n}\t${ids.get(String(n)) ?? ""}\t${width}\t${screen}\t${markers}\n`);
    shot.push(name);
  }
  return shot;
}

export function watchArchive(page, dir, ids, done = new Set(), everyMs = 500) {
  const tick = async () => {
    if (page.isClosed()) return;
    try { await shootVisible(page, dir, ids, done); } catch {}
    if (!page.isClosed()) setTimeout(tick, everyMs);
  };
  setTimeout(tick, everyMs);
  return done;
}
