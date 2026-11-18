// node --test scripts/design/shoot-nd4.test.mjs — the archive shot watcher, with a stub page (no browser).
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { archiveIds, readArchiveIds, gameScreen, screenAlias, shootVisible, shotName } from "./shoot-nd4.mjs";

test("the inventory gives 283 live archive screens, each number once", () => {
  const ids = readArchiveIds();
  assert.equal(ids.size, 283, `live rows ${ids.size}, want 283`);
  assert.equal(new Set(ids.values()).size, 283, "an inventory id repeats");
});

test("moved and dropped rows are not shot names", () => {
  const ids = archiveIds('n,id,title,zone,status\n1,splash,S,z,keep\n2,old,O,z,drop\n3,fresh,"F, with a comma",z,new\n');
  assert.deepEqual([...ids], [["1", "splash"], ["3", "fresh"]], "a quoted comma moved the status column");
  assert.equal(shotName(ids, 1, 390), "splash-390");
  assert.equal(shotName(ids, 2, 820), "n2-820", "a number off the inventory keeps its number");
});

test("each visible screen is shot once per width and listed in seen.tsv", async () => {
  const dir = mkdtempSync(join(tmpdir(), "shoot-nd4-"));
  const shots = [];
  let width = 390;
  const page = { evaluate: async () => ["12", "12", "id:feed", "id:not-in-inventory"], viewportSize: () => ({ width }), screenshot: async ({ path }) => { shots.push(path); } };
  const ids = new Map([["12", "arrival-check"], ["40", "feed"]]), done = new Set();
  assert.deepEqual(await shootVisible(page, dir, ids, done), ["arrival-check-390", "feed-390"]);
  assert.deepEqual(await shootVisible(page, dir, ids, done), [], "a screen already shot at this width is shot again");
  width = 820;
  assert.deepEqual(await shootVisible(page, dir, ids, done), ["arrival-check-820", "feed-820"]);
  assert.equal(shots.length, 4);
  assert.equal(readFileSync(join(dir, "seen.tsv"), "utf8").trim().split("\n").length, 4);
});

test("every data-screen in app/src that names an archive screen maps to its inventory id", async () => {
  const { execFileSync } = await import("node:child_process");
  const ids = new Set(readArchiveIds().values());
  const names = [...new Set(execFileSync("grep", ["-rhoE", 'data-screen="[a-z0-9-]+"', new URL("../../app/src", import.meta.url).pathname]).toString().match(/"[^"]+"/g).map((s) => s.slice(1, -1)))];
  const hit = names.filter((s) => ids.has(screenAlias(s)));
  assert.ok(screenAlias("cabinet-offers") === "cab-offers" && ids.has("cab-offers"), "the cabinet prefix is not the inventory's");
  assert.ok(hit.length >= 47, `data-screen names on the inventory: ${hit.length} of ${names.length}`);
});

test("a shared game family is shot as the table's own game at the same step", () => {
  const ids = readArchiveIds(), byId = new Map([...ids].map(([n, id]) => [id, n]));
  assert.equal(ids.get(gameScreen("172|dots", ids, byId)), "dots-wait");
  assert.equal(ids.get(gameScreen("172|backgammon", ids, byId)), "tavli-wait");
  assert.equal(ids.get(gameScreen("172|dominoes", ids, byId)), "domino-wait");
  assert.equal(gameScreen("172|", ids, byId), "172", "off a table the mark stays");
  for (const step of ["start", "rules", "full-rules"]) assert.equal(ids.get(gameScreen(`step:${step}|dominoes`, ids, byId)), `domino-${step}`, `the ${step} step of a table`);
  // every app game (depth/core/new_table.ts GAMES) has its wait screen in the archive
  const games = [...readFileSync(new URL("../../depth/core/new_table.ts", import.meta.url), "utf8").matchAll(/\{ id: "([a-z]+)", klass/g)].map((m) => m[1]);
  const lost = games.filter((g) => !/-wait$/.test(ids.get(gameScreen(`172|${g}`, ids, byId)) ?? "") || (g !== "checkers" && gameScreen(`172|${g}`, ids, byId) === "172"));
  assert.deepEqual(lost, [], `games without their own wait screen: ${lost} (${games.length - lost.length} of ${games.length})`);
});

test("back-walk's G12 leg opens every app game, with that game's class and first set", () => {
  const core = readFileSync(new URL("../../depth/core/new_table.ts", import.meta.url), "utf8");
  const walk = readFileSync(new URL("./back-walk.mjs", import.meta.url), "utf8");
  const games = [...core.matchAll(/\{ id: "([a-z]+)", klass: "([a-z]+)", sets: (\[[^\]]*\]|WORD_SETS)/g)].map((m) => [m[1], m[2], m[3] === "WORD_SETS" ? "ru" : m[3].match(/"([^"]+)"/)[1]]);
  const g12 = walk.match(/const G12 = (\{[\s\S]*?\});/)[1];
  const lost = games.filter(([id, klass, set]) => !g12.includes(`${id}: ["${klass}", "${set}"]`));
  assert.equal(games.length, 12, `GAMES ${games.length}`);
  assert.deepEqual(lost.map((g) => g[0]), [], `G12 misses: ${lost.map((g) => g[0])} (${games.length - lost.length} of ${games.length})`);
});

test("every data-nd4-id the app sets names a live archive screen", async () => {
  const { readdirSync } = await import("node:fs");
  const ids = new Set(readArchiveIds().values());
  const root = new URL("../../app/src/", import.meta.url);
  const files = readdirSync(root, { recursive: true }).filter((f) => f.endsWith(".tsx") && !f.includes(".gen."));
  // the attribute's expression up to the next attribute (it may span lines): every string in it is an archive id
  const named = [...new Set(files.flatMap((f) => [...readFileSync(new URL(f, root), "utf8").matchAll(/data-nd4-id=\{([\s\S]*?)\}\s+[a-zA-Z-]+=/g)]
    .flatMap((m) => [...m[1].matchAll(/"([a-z0-9-]+)"/g)].map((s) => s[1]))))].filter((s) => !["blocked", "hidden", "loading", "failed"].includes(s));
  const lost = named.filter((s) => !ids.has(s));
  assert.ok(named.length >= 6, `data-nd4-id names found: ${named.length} (${named})`);
  assert.deepEqual(lost, [], `data-nd4-id off the inventory: ${lost} (${named.length - lost.length} of ${named.length})`);
});

// The walk's hand-made shots (back-walk.mjs `${SHOTS_DIR}/<id>-${width}.png`) count toward the 283 only under a live
// archive id: a name off the inventory is a shot nobody counts. The set is read from the walk itself.
test("every hand-made shot of the back walk is named by a live archive id", () => {
  const walk = readFileSync(new URL("./back-walk.mjs", import.meta.url), "utf8");
  const live = new Set(readArchiveIds().values());
  const named = [...new Set([...walk.matchAll(/SHOTS_DIR\}\/([a-z0-9-]+)-\$\{width\}\.png/g)].map((m) => m[1]))];
  // a state of a live screen, shot on purpose next to it: locked-shake is screen 9 (locked) inside the PIN shake
  const STATES = new Set(["locked-shake"]);
  const off = named.filter((id) => !live.has(id) && !STATES.has(id));
  assert.ok(named.includes("chat-ended"), "the ended chat (C3) is not shot by hand");
  assert.deepEqual(off, [], `hand shots off the inventory: ${off.join(", ")} (${named.length - off.length} of ${named.length} live)`);
});

// Screen 29 place-map-wider: the stub feed reports a wider radius, and the PW leg shoots the place map only with its note.
test("back-walk's PW leg: the node widens the feed, the place map is shot with place-wider", () => {
  const walk = readFileSync(new URL("./back-walk.mjs", import.meta.url), "utf8");
  assert.match(walk, /feed === "wider"\) return json\(200, \{[^}]*radius_used: 25000 \}\)/, "the stub feed never widens, so 29 has no note");
  assert.match(walk, /seen\[`place-map-wider-\$\{width\}`\] = await page\.waitForSelector\('\[data-testid="place-wider"\]'[\s\S]{0,200}if \(seen\[`place-map-wider-\$\{width\}`\] && process\.env\.SHOTS_DIR\)/, "29 is shot without its widening note");
});

// Screen 64 lost-feed: the LO leg shoots the feed with the lost tile before it opens the notice.
test("back-walk's LO leg shoots lost-feed before opening the notice", () => {
  const walk = readFileSync(new URL("./back-walk.mjs", import.meta.url), "utf8");
  assert.match(walk, /seen\["lost-feed"\] = await page\.waitForSelector\('\[data-testid="card"\]\[data-id="lw1"\]'[\s\S]{0,700}lost-feed-\$\{width\}\.png[\s\S]{0,300}card-open/, "lost-feed is not shot before the notice opens");
});

// Screen 138 departure-1: leg 4 shoots the move screen at three widths once it stands.
test("back-walk's leg 4 shoots departure-1", () => {
  const walk = readFileSync(new URL("./back-walk.mjs", import.meta.url), "utf8");
  assert.match(walk, /waitForSelector\('\[data-screen="departure"\]'\);\n[^\n]*departure-1[\s\S]{0,400}departure-1-\$\{width\}\.png/, "departure-1 is not shot on the move screen");
});

// Screen 32 nearby-scroll: leg NS shoots only once the slim place line stands after the scroll.
test("back-walk's NS leg shoots nearby-scroll on the scrolled feed", () => {
  const walk = readFileSync(new URL("./back-walk.mjs", import.meta.url), "utf8");
  assert.match(walk, /const down = await page\.locator\('\[data-testid="feed-scroll-head"\]'\)[\s\S]{0,200}if \(down && process\.env\.SHOTS_DIR\)[^\n]*nearby-scroll-390\.png/, "32 is shot without the scrolled line");
});

// review-panel 15.11: 66 hides the feed with display:none; leg LK asks that the feed comes back scrolled and focused where it was.
test("back-walk's LK leg checks the feed's scroll and focus after 66", () => {
  const walk = readFileSync(new URL("./back-walk.mjs", import.meta.url), "utf8");
  assert.match(walk, /check\(opened && before > 200 && Math\.abs\(after - before\) <= 4 && focused === "lw9"/, "LK: the feed's scroll or focus after 66 is not checked");
  assert.match(walk, /feed === "lostdeep"\) return json\(200, \{ items: \[\.\.\.Array\.from\(\{ length: 20 \}/, "LK: the lost notice is not deep in the feed");
});

// newdesign4 ad-* screens: leg AD shoots only once the slot stands, on a build with VITE_ADS passed through by back-walk.sh.
test("back-walk's AD leg shoots the ad screens only with the slot standing, on a VITE_ADS build", () => {
  const walk = readFileSync(new URL("./back-walk.mjs", import.meta.url), "utf8");
  const sh = readFileSync(new URL("../back-walk.sh", import.meta.url), "utf8");
  for (const id of ["ad-feed", "ad-liked", "ad-liked-empty", "ad-empty", "ad-phrase-faded", "ad-search", "ad-chat-ended"]) assert.match(walk, new RegExp(`\\["${id}", `), `AD: ${id} is not walked`);
  assert.match(walk, /const seen = await slot\.waitFor\([^\n]*\n(?:\s*\/\/[^\n]*\n)?\s*const lost = \[\];\n\s*if \(seen && process\.env\.SHOTS_DIR\)[\s\S]{0,500}if \(!\(await slot\.isVisible\(\)[\s\S]{0,300}\$\{id\}-\$\{width\}\.png/, "AD: an ad screen is shot without its slot");
  assert.match(walk, /if \(land === "feed" && cards\) await page\.waitForSelector/, "registerFull: an empty feed still waits for cards");
  assert.match(walk, /registerFull\(page, \{ cards: opts\.feed !== "empty" \}\)/, "AD: ad-empty waits for cards it never gets");
  assert.match(walk, /go === "ended" && !\(await page\.locator\('\[data-testid="tombstone"\]:visible'\)\.count\(\)\)\)\) \{ lost\.push\(width\); continue; \}/, "AD: ad-chat-ended is shot without its ended talk");
  assert.match(sh, /-e VITE_ADS="\$\{VITE_ADS:-\}"/, "back-walk.sh: VITE_ADS never reaches the build");
});

// Newly wired screens (17.11): the legs SET FL HF NF AP ST TW BZ CST NU AD2 reach them, and seen.tsv is read back after each.
test("back-walk's new legs name only live archive ids, and AD2 walks the 16 ad slots AD does not", () => {
  const walk = readFileSync(new URL("./back-walk.mjs", import.meta.url), "utf8");
  const live = new Set(readArchiveIds().values());
  const wanted = [...walk.matchAll(/(?:wantSeen\(\[|handSeen\(page, )("[^\]]*?")(?:\]|\))/g)].flatMap((m) => [...m[1].matchAll(/"([a-z0-9-]+)"/g)].map((x) => x[1]));
  const off = wanted.filter((id) => !live.has(id));
  assert.deepEqual(off, [], `ids not in the inventory: ${off}`);
  for (const id of ["battleship-fleet", "help-feed-1", "help-feed-2", "notif-ask", "notif-settings", "appeal", "site", "link-gone", "tables-watch", "board-zoom", "tavli-whole", "chat-stickers", "nearby-scroll-up"])
    assert.ok(wanted.includes(id), `${id} is not looked for in seen.tsv`);
  const settings = [...live].filter((id) => /-settings$/.test(id) && !/^(notif|me)-/.test(id));
  assert.equal(settings.length, 12, `the inventory holds ${settings.length} game settings screens, the SET leg wants 12`);
  const setList = walk.match(/const want = \[([^\]]*)\]\.map\(\(g\) => `\$\{g\}-settings`\)/)?.[1] ?? "";
  const setLeg = [...setList.matchAll(/"([a-z]+)"/g)].map((m) => `${m[1]}-settings`);
  assert.deepEqual([...setLeg].sort(), [...settings].sort(), "the SET leg's list is not the inventory's 12 settings screens");
  const ads = [...live].filter((id) => id.startsWith("ad-") && id !== "ad-box");
  const inAD = ["ad-feed", "ad-liked", "ad-liked-empty", "ad-empty", "ad-phrase-faded", "ad-search", "ad-chat-ended"];
  const ad2 = [...walk.matchAll(/^    \["(ad-[a-z-]+)", "/gm)].map((m) => m[1]);
  assert.equal(ad2.length, 16, `AD2 walks ${ad2.length} slots, want 16`);
  assert.deepEqual(ads.filter((id) => !inAD.includes(id)).sort(), [...ad2].sort(), "AD2 and AD together are not every ad-* screen");
});

test("back-walk.mjs: the new legs are wired (names, the dev leg, the seen.tsv read-back)", () => {
  const walk = readFileSync(new URL("./back-walk.mjs", import.meta.url), "utf8");
  for (const leg of ["SET", "FL", "HF", "NF", "AP", "ST", "TW", "BZ", "CST", "NU", "AD2"]) assert.match(walk, new RegExp(`if \\(only\\("${leg}"\\)\\)`), `leg ${leg} is missing`);
  assert.match(walk, /DEV_LEGS = \[[^\]]*"CST"\]/, "CST opens on DEV but is not in DEV_LEGS");
  assert.match(walk, /const wantSeen = /, "no read-back of seen.tsv");
});
