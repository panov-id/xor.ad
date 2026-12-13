// Shots of archive screens for scripts/design/nd4-compare.py (GOALS §7 session 6, 14.11.2026, quorum: variant C).
// A walk calls watchArchive(page, dir, ids) on each page it opens: every archive screen that shows (data-nd4-n, put on
// each generated screen's root by nd4-extract.py) is shot once per width as <inventory id>-<width>.png, and seen.tsv
// lists what the walk reached. It only reads and shoots: no click, no resize, so a walk's legs run as without it.
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";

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

// the app's data-screen names that differ from the inventory id of the same archive screen (14.11, read off app/src)
export const screenAlias = (s) => ({ "me-hub-security": "me-security", "me-hub-visibility": "me-visibility" })[s] ?? s.replace(/^cabinet-/, "cab-");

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

// one pass: shoot the screens on the page not shot yet at this width; returns the names shot
export async function shootVisible(page, dir, ids, done) {
  // a field in focus means a leg is typing: a shot then can cost it the input (14.11, reissue-confirm stayed disabled)
  let ns = await page.evaluate(() => document.activeElement?.matches?.("input, textarea, [contenteditable]") ? [] :
    [...document.querySelectorAll("[data-nd4-n]")]
    .filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; }).map((e) => e.dataset.nd4N + "|" + (e.closest("[data-nd4-game]")?.getAttribute("data-nd4-game") ?? ""))
    // a table's steps drawn by families with no archive number of their own (table-start, rules): the testid names the step
    .concat([...document.querySelectorAll('[data-nd4-game] :is([data-testid="table-start"], [data-testid="rules-short"], [data-testid="rules-full"])')]
      .filter((e) => e.getBoundingClientRect().height > 0)
      .map((e) => `step:${e.closest("[data-nd4-step]")?.getAttribute("data-nd4-step") ?? ({ "table-start": "start", "rules-short": "rules", "rules-full": "full-rules" })[e.getAttribute("data-testid")]}|${e.closest("[data-nd4-game]").getAttribute("data-nd4-game")}`))
    // a table root that names its archive step itself (Table.tsx data-nd4-step: wait, start, turn, over)
    .concat([...document.querySelectorAll("[data-nd4-game][data-nd4-step]")].filter((e) => e.getBoundingClientRect().height > 0)
      .map((e) => `step:${e.getAttribute("data-nd4-step")}|${e.getAttribute("data-nd4-game")}`))
    // a screen that names its archive state itself (Feed.tsx data-nd4-id: feed-loading, feed-error, feed-empty, …)
    .concat([...document.querySelectorAll("[data-nd4-id]")].filter((e) => e.getBoundingClientRect().height > 0).map((e) => "id:" + e.getAttribute("data-nd4-id")))
    // a hand-built screen names itself by data-screen; when that name is an inventory id it is that archive screen too
    .concat([...document.querySelectorAll("[data-screen]")].filter((e) => e.getBoundingClientRect().height > 0).map((e) => "id:" + e.dataset.screen)));
  const byId = new Map([...ids].map(([n, id]) => [id, n]));
  ns = ns.map((x) => (x.startsWith("id:") ? byId.get(screenAlias(x.slice(3))) : gameScreen(x, ids, byId))).filter(Boolean);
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
    appendFileSync(`${dir}/seen.tsv`, `${n}\t${ids.get(String(n)) ?? ""}\t${width}\n`);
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
