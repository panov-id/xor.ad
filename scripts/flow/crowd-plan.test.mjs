// The crowd's plan against the code (docs/reviews/CROWD_INTERACTION_PLAN_RU.md §2, §3.3): the games are read from
// depth/core/new_table.ts GAMES, the rounds and ages from crowd.mjs, so a new game or a reshuffled round fails here.
//   node --test scripts/flow/crowd-plan.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";

const here = new URL(".", import.meta.url);
const crowd = readFileSync(new URL("crowd.mjs", here), "utf8");
const games = [...readFileSync(new URL("../../depth/core/new_table.ts", here), "utf8").matchAll(/\{ id: "([a-z]+)", klass:/g)].map((m) => m[1]);
const pick = (name) => Function(`return ${new RegExp(`const ${name} = (\\[[\\s\\S]*?\\]);\\n`).exec(crowd)[1]}`)();
const AGES = pick("AGES"), ROUNDS = pick("ROUNDS");
const TOWNS = pick("TOWNS").map((t) => t[1]);
const band = (a) => (a <= 20 ? [Math.max(13, a - 2), a + 2] : [Math.min(21, a - 2), Infinity]);
const inBand = (a, b) => b >= band(a)[0] && b <= band(a)[1];

test("every game of GAMES is played in some round", () => {
  const played = new Set(ROUNDS.flat().map((g) => g[0]));
  const missing = games.filter((g) => !played.has(g));
  assert.equal(games.length, 12, `GAMES has ${games.length}, the plan says 12`);
  assert.deepEqual(missing, [], `not played: ${missing.join(", ")} (${games.length - missing.length} of ${games.length})`);
});

test("no one sits at two tables in one round", () => {
  for (const [k, round] of ROUNDS.entries()) {
    const who = round.flatMap(([, m, guests]) => [m, ...guests]);
    assert.equal(new Set(who).size, who.length, `round ${k + 1} seats someone twice: ${who}`);
  }
});

test("the players of a table may meet: one town, each in the other's band", () => {
  for (const [game, m, guests] of ROUNDS.flat()) for (const g of guests) {
    assert.equal(TOWNS[m], TOWNS[g], `${game}: ${m} and ${g} live in different towns`);
    assert.ok(inBand(AGES[m], AGES[g]) && inBand(AGES[g], AGES[m]), `${game}: ages ${AGES[m]} and ${AGES[g]} cannot meet`);
  }
});

test("the venue path walks all seven steps of plan §3.5.2, а to ж", () => {
  const plan = readFileSync(new URL("../../docs/reviews/CROWD_INTERACTION_PLAN_RU.md", here), "utf8");
  const letters = [...plan.matchAll(/^- ([а-ж])\) /gm)].map((m) => m[1]);
  const walked = new Set([...crowd.matchAll(/vstep\("([а-ж])(?:–([а-ж]))? /g)].flatMap((m) => [m[1], m[2]]).filter(Boolean));
  const missing = letters.filter((l) => !walked.has(l));
  assert.equal(letters.length, 7, `the plan lists ${letters.length} venue steps`);
  assert.deepEqual(missing, [], `not walked: ${missing.join(", ")} (${letters.length - missing.length} of ${letters.length})`);
});

test("six people under 21, nobody under the floor of 13", () => {
  assert.equal(AGES.filter((a) => a < 21).length, 6);
  assert.ok(AGES.every((a) => a >= 13));
});

// Run flow-1025-182252: Giorgos (17) and Hana (45), alone in Nicosia, could never meet, so neither had a chat.
test("everyone has someone in town to meet", () => {
  const alone = AGES.map((_, i) => i).filter((i) => !AGES.some((_, j) => j !== i && TOWNS[i] === TOWNS[j] && inBand(AGES[i], AGES[j]) && inBand(AGES[j], AGES[i])));
  assert.deepEqual(alone, [], `nobody to meet: ${alone.join(", ")} (${AGES.length - alone.length} of ${AGES.length} have someone)`);
});

// Chat spec §6.2 (owner 25.10: «пусть видят … вместе будут играть»): every game the app plays alone (SOLO_GAMES in
// app/src/screens/tables/solo-logic.ts) is in the crowd's SOLO set and is played at a table with a guest to see the mark.
test("every solo game of the app is walked: mark, the guest sees it, the application folds the puzzle", () => {
  const app = readFileSync(new URL("../../app/src/screens/tables/solo-logic.ts", here), "utf8");
  const solo = Object.keys(Function(`return ${/export const SOLO_GAMES[^=]*= (\{[^}]*\});/.exec(app)[1]}`)());
  const walked = new Set(/const SOLO = new Set\((\[[^\]]*\])\)/.exec(crowd) ? Function(`return ${/const SOLO = new Set\((\[[^\]]*\])\)/.exec(crowd)[1]}`)() : []);
  assert.ok(solo.length >= 2, `SOLO_GAMES has ${solo.length}`);
  for (const g of solo) {
    assert.ok(walked.has(g), `${g} plays alone in the app and the crowd does not walk it`);
    assert.ok(ROUNDS.flat().some(([game, , guests]) => game === g && guests.length > 0), `${g} has no table with a guest`);
  }
  for (const step of ["soloOpen", "soloSeen", "soloGuest"]) assert.match(crowd, new RegExp(`async function ${step}\\(`), `${step} is gone`);
});

test("a guest presses the watcher's application, else no game ever starts (run flow-1025-210340: 0 of 12)", () => {
  assert.match(crowd, /data-testid="apply"\]:visible/, "ready() does not press «apply»");
  const table = readFileSync(new URL("../../app/src/screens/tables/Table.tsx", here), "utf8");
  assert.match(table, /data-testid="apply"/, "the table screen has no «apply» for a watcher");
});

// Run flow-1025-222238: «stand up» was looked for before the sheet rose, 24 of 25 seats stayed, and the next rounds' sits
// got 409 already_seated (the node seats one table at a time) yet passed. Every round ends standing, and a refusal fails.
test("a round ends with everyone standing up, and a refused seat fails the step", () => {
  const stand = /async function standUp[\s\S]*?\n}\n/.exec(crowd)?.[0] ?? "";
  assert.match(stand, /table-stand"\]'\);\s*await st\.waitFor\(/, "standUp() does not wait for «stand up» in the sheet");
  assert.doesNotMatch(stand, /return "no «stand up»"/, "standUp() passes without standing up");
  const sit = /async function sitAt[\s\S]*?\n}\n/.exec(crowd)?.[0] ?? "";
  assert.match(sit, /r\.status\(\) >= 300\) throw/, "sitAt() passes a refused seat");
  assert.match(crowd, /game-\$\{g\.game\}-stand`, \(\) => standUp/, "a round does not stand its players up");
});

// Run flow-1026-070519: 7 of 7 «not in the list» came straight from a stand-up — the list loaded once, on mount. Now the
// open list looks again (Tables.tsx useEvery), so the guest waits on the screen and does not step away.
test("a guest waits on the open list for the new table, longer than the list's look, and never steps away", () => {
  const sit = /async function sitAt[\s\S]*?\n}\n/.exec(crowd)?.[0] ?? "";
  assert.doesNotMatch(sit, /tab\(p, "feed", "feed"\)/, "sitAt() still steps away and back: the app's look is not tested");
  const wait = Number(/row\.waitFor\(\{ timeout: (\d+) \}\)/.exec(sit)?.[1]);
  const look = Number(/TABLES_LOOK_MS = ([\d_]+)/.exec(readFileSync(new URL("../../app/src/screens/tables/tables-logic.ts", here), "utf8"))?.[1].replace(/_/g, ""));
  assert.ok(wait > look, `sitAt() waits ${wait} ms, the list looks every ${look} ms`);
});

// The same run: clicks on a visible tab hung 10 s and the journal had only the error's first line.
test("a failed step keeps Playwright's whole message in the journal", () => {
  const step = /async function step[\s\S]*?\n}\n/.exec(crowd)?.[0] ?? "";
  assert.match(step, /error = String\(e\?\.message \?\? e\)\.slice\(0, 4000\)/, "step() keeps only the first line of the error");
  assert.match(step, /shot, error \}\)/, "step() does not write the error to the journal");
});

// Run flow-1026-081126: all players moved in 9 of 12 games. Poker's raise form is a .tg-set, so the hangman's word went
// into it and word-go was waited for 30 s; battleship never placed a fleet (12 of 12 «no move»); durak stopped at the
// first 409 (a card that does not beat).
test("a move try fits the board: the word only by word-go, a fleet first, another card after a refusal", () => {
  const move = /async function tryMove[\s\S]*?\n}\n/.exec(crowd)?.[0] ?? "";
  assert.match(move, /form\.tg-set:has\(\[data-testid="word-go"\]\) input/, "tryMove() fills any .tg-set input with the word");
  assert.match(move, /locator\('\[data-testid="sea-fleet-go"\]:enabled'\)[\s\S]*?await fleet\.click\(\)/, "tryMove() does not send the dealt battleship fleet");
  assert.match(move, /answer !== 200 && !\(await sqs\.count\(\)\); k\+\+/, "tryMove() stops at the first refused move");
  // checkers and chess (crowd 17.11): one of my men, then a square at most two away, jumps first, until the node takes one
  assert.match(move, /\[data-testid="squares"\] button\[data-testid\^="sq-"\]:enabled/, "tryMove() has no squares-board branch: a random pair is 409 illegal_move");
  assert.match(move, /tries\.sort\(\(x, y\) => jump\(x\) - jump\(y\)\)/, "tryMove() does not try a capture first: checkers stalls on a forced take");
  assert.match(move, /tg-pc\[data-stand="mine"\][\s\S]*?tg-pc\[data-reach\][\s\S]*?cell\.click[^;]*;[\s\S]{0,200}?flick-go[\s\S]{0,200}?go\.first\(\)\.click\(/, "tryMove() does not tap chapayev's piece, its aim and then the foot's flick tile");
  const phys = readFileSync(new URL("../../app/src/screens/tables/boards-physics.tsx", here), "utf8");
  assert.match(phys, /if \(aim !== id\) return setAim\(id\);\s*onMove\(\{ flick \}\)/, "chapayev no longer flicks on the second tap at the aim: look again how the crowd moves");
  assert.match(move, /\.tg-actions button:enabled/, "tryMove() presses only the board, not the buttons under it (poker's bets, durak's take)");
  const table = readFileSync(new URL("../../app/src/screens/tables/Table.tsx", here), "utf8");
  // the held block grew to 617 chars with heldWords (T-011); 800 leaves room, the order is what is checked
  assert.match(table, /<\/section>\}[\s\S]{0,1200}?data-testid="move-held"[\s\S]{0,800}?<BoardUnder/, "Table.tsx moved BoardUnder: look again where the crowd finds the bets");
  // a held move (owner 12.11.2026 «Все доски», on by default on phones) reaches the node only by «Confirm move»
  assert.match(table, /data-testid="move-confirm"/, "Table.tsx lost «Confirm move»: look again how the crowd sends a held move");
  assert.equal((move.match(/await confirm\(\)/g) ?? []).length, 4, "tryMove() does not confirm after each way of moving (chapayev, squares, drag, buttons)");
  assert.match(move, /why = j\?\.error\?\.code/, "a refused move is journalled without the node's reason");
  assert.match(move, /moves \$\{answer\} \$\{why\}/, "the reason is read but not written to the journal");
  const sea = readFileSync(new URL("../../app/src/screens/tables/boards-sea.tsx", here), "utf8");
  assert.match(sea, /placingStore\(randomFleet\)[\s\S]*onMove\?\.\(\{ fleet \}\)\} data-testid="sea-fleet-go"/, "boards-sea.tsx no longer deals the fleet that «Fleet ready» sends: the crowd's press would send nothing");
});

// Review 26.10 (security lens): /tables, /feed and /likes share one read bucket on the node; a look every 15 s took 240 of 300.
test("the open tables list looks again at most a quarter of the node's shared read bucket an hour", () => {
  const limits = readFileSync(new URL("../../relay/node/src/lib/rate_limit.ts", here), "utf8");
  const max = Number(/name: "feed-read", max: (\d+), windowMs: HOUR/.exec(limits)?.[1]);
  assert.ok(max > 0, "rate_limit.ts no longer has the feed-read bucket: look again what the list's look costs");
  const shared = ["tables.ts", "feed.ts", "likes.ts"].filter((f) => /checkAll\(FEED_READ_LIMITS/.test(readFileSync(new URL(`../../relay/node/src/routes/${f}`, here), "utf8")));
  assert.equal(shared.length, 3, `the bucket is shared by ${shared.join(", ")}: look again`);
  const look = Number(/TABLES_LOOK_MS = ([\d_]+)/.exec(readFileSync(new URL("../../app/src/screens/tables/tables-logic.ts", here), "utf8"))?.[1].replace(/_/g, ""));
  assert.ok(3_600_000 / look <= max / 4, `the list looks ${3_600_000 / look} times an hour of ${max}: the feed and likes get 429`);
});

// Run flow-1026-081126: on a phone the phrase covers the tab bar by design; 5 of 5 presses on «me» hit the like button.
test("a person leaves the phrase by its Back before pressing a tab", () => {
  const tab = /async function tab\([\s\S]*?\n}\n/.exec(crowd)?.[0] ?? "";
  const back = tab.indexOf('[data-screen="card"] [data-testid="back"]'), press = tab.indexOf("pg.locator(sel).first().click");
  assert.ok(back > 0 && back < press, "tab() presses a tab under the full-screen phrase");
  const card = readFileSync(new URL("../../app/src/screens/feed-card.tsx", here), "utf8");
  const gen = readFileSync(new URL("../../app/src/nd4/screens/card-in.gen.tsx", here), "utf8");
  assert.ok(/data-screen="card"[\s\S]*?<Frame>|<Frame>[\s\S]*?data-screen="card"/.test(card) && /<CardHead [^>]*onBack=\{onBack\}/.test(card) && /data-testid="back"/.test(gen), "the phrase screen lost its Back: look again how a person leaves it");
});

// Run flow-1026-110213: 5 of 5 phrase menus (notice, hide, block) waited for a testid the app does not have, and a guest
// already on the tables list waited 15 s for a GET the list makes once a minute.
test("the phrase menu is pressed by the app's testid, and the solo check waits longer than the list's look", () => {
  const card = readFileSync(new URL("../../app/src/screens/feed-card.tsx", here), "utf8");
  const menu = /async function cardMenu[\s\S]*?\n}\n/.exec(crowd)?.[0] ?? "";
  const id = /\[data-testid="([a-z-]+)"\]'\)\.first\(\)\.click/.exec(menu)?.[1];
  const gen = readFileSync(new URL("../../app/src/nd4/screens/card-in.gen.tsx", here), "utf8");
  assert.ok(id && new RegExp(`data-testid="${id}"`).test(gen) && /<CardHead [^>]*onMore=\{openMore\}/.test(card) && /const openMore = \(\) => open\("card-more"/.test(card), `cardMenu() presses «${id}», not the button that opens the card's menu in feed-card.tsx`);
  const seen = /async function soloSeen[\s\S]*?\n}\n/.exec(crowd)?.[0] ?? "";
  const wait = Number(/pathname === "\/tables", \{ timeout: (\d+) \}/.exec(seen)?.[1]);
  const look = Number(/TABLES_LOOK_MS = ([\d_]+)/.exec(readFileSync(new URL("../../app/src/screens/tables/tables-logic.ts", here), "utf8"))?.[1].replace(/_/g, ""));
  assert.ok(wait > look, `soloSeen() waits ${wait} ms for GET /tables, the list looks every ${look} ms`);
});

// Run flow-1026-125809: the notice's «accepted» sheet stayed open and Back on the phrase was under it.
test("a person closes a sheet left open by tapping the dim before leaving the phrase", () => {
  const tab = /async function tab\([\s\S]*?\n}\n/.exec(crowd)?.[0] ?? "";
  const dim = tab.indexOf(`.dim[data-on="true"]`), back = tab.indexOf('[data-screen="card"] [data-testid="back"]');
  assert.ok(dim > 0 && dim < back, "tab() presses Back on the phrase under an open sheet");
  const layers = readFileSync(new URL("../../app/src/shell/layers.tsx", here), "utf8");
  assert.match(layers, /className="dim" data-on=\{sheet \? "true" : "false"\} onClick=\{close\}/, "layers.tsx no longer closes a sheet on the dim: look again how the crowd closes it");
});

// Run flow-1026-131941: at 1920 the phrase keeps the rail, and Back on it timed out for Nino.
test("Back from the phrase only where the phrase hides the tabs, below the rail's width", () => {
  const tab = /async function tab\([\s\S]*?\n}\n/.exec(crowd)?.[0] ?? "";
  const below = Number(/viewportSize\(\)\.width < (\d+) && \(await card\.count\(\)\)/.exec(tab)?.[1]);
  const wide = readFileSync(new URL("../../app/tokens/wide.css", here), "utf8");
  const rail = [...wide.matchAll(/@media \(min-width: (\d+)px\) \{[\s\S]*?(?=@media|$)/g)].find((m) => /\.tabbar\[data-rail-only\] \{ display: flex; \}/.test(m[0]))?.[1];
  assert.ok(rail, "wide.css no longer shows the rail on the phrase: look again where Back is needed");
  assert.equal(below, Number(rail), `tab() presses Back below ${below}px, the phrase keeps the rail from ${rail}px`);
});

// Runs 8-11: one person a run stood on «Chats» and the chat opened later never came; the list now hears the node's
// channel (owner 2026-10-26). The crowd waits out three tries of a dropped room, not a minute's poll.
test("a person on «Chats» waits for a chat longer than three tries of the list's room", () => {
  const conv = /async function converse[\s\S]*?\n}\n/.exec(crowd)?.[0] ?? "";
  const wait = Number(/\[data-testid="chat"\]'\)\.first\(\)\.waitFor\(\{ timeout: (\d+) \}\)/.exec(conv)?.[1]);
  const logic = readFileSync(new URL("../../app/src/screens/talks/talks-logic.ts", here), "utf8");
  const backoff = /INBOX_BACKOFF_MS = \[([\d_, ]+)\]/.exec(logic)?.[1].split(",").map((n) => Number(n.trim().replace(/_/g, ""))) ?? [];
  assert.ok(backoff.length >= 3, "talks-logic.ts lost INBOX_BACKOFF_MS: look again how the list comes back");
  const three = backoff[0] + backoff[1] + backoff[2];
  assert.ok(wait > three, `converse() waits ${wait} ms for a chat, three tries of the list's room take ${three} ms`);
});

// Run flow-1026-163934: editMe clicked '[data-testid="me-name-age"], [data-testid="me-name"]'; the first is the h1
// (Me.tsx), which opens nothing, so the name form never came. Every testid the crowd presses must be pressable.
test("every testid the crowd presses sits on a pressable element in the app", () => {
  const files = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(new URL(`${e.name}/`, dir)) : e.name.endsWith(".tsx") ? [readFileSync(new URL(e.name, dir), "utf8")] : []);
  const app = files(new URL("../../app/src/", here)).join("\n");
  // every line that presses: pg.click('…'), locator('…').click(), locator(`…`).click() — the literal testids on it, each
  // alternative of a comma list on its own (the first match is what gets pressed); a testid built from ${…} is not literal
  // in «[data-testid="chat"] [data-testid="open-chat"]» the pressed one is the last; the first is its container
  // only the selector of .click('…') itself, or of a locator('…') whose statement goes on to .click( (not a waitFor beside it)
  const selectors = [...crowd.matchAll(/(\.click|locator)\((['`])((?:(?!\2).)*)\2([^;\n]*)/g)]
    .filter((m) => m[1] === ".click" || /^\)(\.\w+\([^()]*\))*\.click\(/.test(m[4])).map((m) => m[3]);
  const pressed = [...new Set(selectors.flatMap((s) => s.split(",").map((alt) => [...alt.matchAll(/data-testid="([a-z0-9-]+)"/g)].at(-1)?.[1]).filter(Boolean)))];
  // the element a literal data-testid sits on: from its opening «<tag» to the testid, plus the rest of that tag's line
  const tagOf = (id) => [...app.matchAll(new RegExp(`data-testid="${id}"`, "g"))].map((m) => {
    const open = [...app.slice(0, m.index).matchAll(/<([a-zA-Z][\w.]*)[\s>]/g)].at(-1);
    return open ? app.slice(open.index, app.indexOf("\n", m.index)) : "";
  });
  const press = (tag) => /^<(button|a|input|select|textarea|label|summary)\b/.test(tag) || /\bon(Click|PointerDown|Change)=/.test(tag);
  const found = pressed.filter((id) => tagOf(id).length);
  const dead = found.filter((id) => !tagOf(id).some(press));
  console.log(`crowd presses ${pressed.length} literal testids; ${found.length} of ${pressed.length} found in app/src; ${found.length - dead.length} of ${found.length} pressable`);
  // not found are testids the app builds from an expression ({`lang-${l}`}) and the cabinet's, which lives in web/
  assert.ok(found.length >= pressed.length * 0.7, `only ${found.length} of ${pressed.length} pressed testids are found in app/src: the reader is broken`);
  assert.deepEqual(dead, [], `the crowd presses testids on elements that open nothing (${found.length - dead.length} of ${found.length} pressable): ${dead.join(", ")}`);
});

// Run flow-1026-193139: at 1920 the phrase's own rail lay over the feed's, and tab() pressed the covered one.
test("tab() presses the rail of an open phrase, not the feed's under it", () => {
  const fn = /async function tab\(p, t, screen\)[\s\S]*?\n}\n/.exec(crowd)?.[0] ?? "";
  // Run flow-1028-122411: the phrase's rail could lie under the layer too, so tab() presses the tab on top at its centre.
  assert.match(fn, /document\.elementFromPoint\(r\.left \+ r\.width \/ 2, r\.top \+ r\.height \/ 2\); return !!el && b\.contains\(el\)/, "tab() no longer picks the tab that lies on top");
  assert.match(fn, /await all\.nth\(pick\)\.click/, "tab() presses the first rail whatever lies over it");
  const wide = readFileSync(new URL("../../app/tokens/wide.css", here), "utf8");
  assert.match(wide, /\.tabbar\[data-rail-only\]/, "wide.css no longer gives the phrase a rail: look again whether tab() needs it");
});

test("a Me row the crowd clicks is reached through its hub (app/src/screens/me/Hubs.tsx)", () => {
  const hubs = readFileSync(new URL("../../app/src/screens/me/Hubs.tsx", here), "utf8");
  // newdesign4: only «Security» (131) is a page of tiles; name, age, theme and language sit on Me (owner 18.11.2026)
  const inHub = new Map();
  const ids = hubs.match(/tileId=\{\{([^}]*)\}\}/);
  for (const t of (ids ? ids[1] : "").matchAll(/"([a-z-]+)"/g)) inHub.set(t[1], "security");
  assert.ok(inHub.size >= 3, `Hubs.tsx gave ${inHub.size} rows: the parse no longer finds the security tiles`);
  const lines = crowd.split("\n"), bad = [];
  let clicked = 0;
  lines.forEach((line, i) => {
    for (const c of line.matchAll(/click\('\[data-testid="([a-z-]+)"\]'\)/g)) {
      const hub = inHub.get(c[1]);
      if (!hub) continue;
      clicked++;
      const before = lines.slice(Math.max(0, i - 2), i).join("\n") + line.slice(0, c.index);
      if (!before.includes(`data-testid="me-hub-${hub}"`)) bad.push(`crowd.mjs:${i + 1} ${c[1]} without me-hub-${hub}`);
    }
  });
  assert.ok(clicked > 0, "the crowd clicks no hub row: the parse no longer finds the clicks");
  assert.deepEqual(bad, [], `${clicked - bad.length} of ${clicked} hub rows reached through the hub`);
});

test("the crowd opens the place map before dragging it (place.gen.tsx: the map is behind place-map-open)", () => {
  const place = readFileSync(new URL("../../app/src/nd4/screens/place.gen.tsx", here), "utf8");
  assert.match(place, /data-testid="place-map-open"/, "place.gen.tsx has no place-map-open: look again how the map opens");
  const open = crowd.indexOf(`click('[data-testid="place-map-open"]')`), drag = crowd.indexOf(`locator('[data-testid="place-map"]')`);
  assert.ok(drag > 0, "the crowd no longer drags the map");
  assert.ok(open > 0 && open < drag, "the crowd drags place-map without opening it first");
});

// The game turn buttons moved into the table foot's slot (app/src/screens/tables/foot-slot.tsx, Table.tsx .k-tb-acts):
// the crowd's button locator must reach that slot, read from Table.tsx, or backgammon and dominoes make no move.
test("the crowd's turn-button locator reaches the table foot's slot", () => {
  const table = readFileSync(new URL("../../app/src/screens/tables/Table.tsx", here), "utf8");
  const slot = /className="([^"]+)" ref=\{setSlot\}/.exec(table)?.[1];
  assert.ok(slot, "Table.tsx: no foot slot found");
  const loc = /const btns = pg\.locator\('([^']+)'\);/.exec(crowd)?.[1] ?? "";
  assert.ok(loc.includes(`.${slot} button:enabled`), `crowd.mjs: the move buttons' locator misses .${slot} (the table foot's slot)`);
});

// chapayev: the crowd flicks with the foot's tile, the one boards-physics.tsx draws (read from the board's source)
test("crowd flicks chapayev with the foot's «flick» tile boards-physics.tsx draws (owner 19.11), the aimed cell again without it", () => {
  const board = readFileSync(new URL("../../app/src/screens/tables/boards-physics.tsx", import.meta.url), "utf8");
  assert.ok(/data-testid="flick-go"/.test(board), "boards-physics.tsx lost its flick tile: the crowd presses a tile that is gone");
  const crowd = readFileSync(new URL("./crowd.mjs", import.meta.url), "utf8");
  assert.match(crowd, /tg-pc\[data-reach\][\s\S]{0,600}?data-testid=\\?"flick-go\\?"\]:enabled[\s\S]{0,200}?go\.first\(\)\.click\([^;]*; else await cell\.click\(/, "crowd.mjs does not press the chapayev flick tile after aiming: chapayev moves stay unplayed");
});

// 27.10 crowd: on 1440 and 1920 the empty right pane covered «New table» of the kit's tables list; the list must end before it
test("the tables list ends before the right pane on wide screens", () => {
  const wide = readFileSync(new URL("../../app/tokens/wide.css", import.meta.url), "utf8");
  const tables = readFileSync(new URL("../../app/src/screens/tables/Tables.tsx", import.meta.url), "utf8");
  assert.match(tables, /<Screen name="tables"[^>]*className="k-screen"/, "Tables.tsx is no longer the k-screen «tables»: look again what the pane covers");
  assert.match(wide, /\.screen\.k-screen\[data-screen="tables"\] \{[^}]*padding-right: calc\(100% - var\(--panel-left\) - var\(--panel-w\)\)/, "wide.css: the tables list runs under the right pane, «New table» cannot be pressed");
});

// owner 14.10 and 25.10.2026: the crowd lives in Limassol only, so the owner can look in on the local stand
test("the crowd lives in Limassol only", () => {
  const towns = /const TOWNS = \[([\s\S]*?)\n\];/.exec(crowd)?.[1] ?? "";
  const names = [...towns.matchAll(/\["[^"]+", "([^"]+)"\]/g)].map((m) => m[1]);
  assert.equal(names.length, 10, `TOWNS has ${names.length} people, not 10`);
  const other = names.filter((n) => n !== "Limassol");
  assert.deepEqual(other, [], `the crowd lives outside Limassol: ${other.join(", ")} (${10 - other.length} of 10 in Limassol)`);
});

test("the like pairs: everyone in exactly one pair, and the two may meet", () => {
  const NAMES = pick("NAMES"), PAIRS = pick("PAIRS");
  const all = PAIRS.flat();
  assert.deepEqual([...all].sort(), [...NAMES].sort(), `PAIRS cover ${new Set(all).size} of ${NAMES.length} people, or someone is in two pairs`);
  for (const [x, y] of PAIRS) {
    const [i, j] = [NAMES.indexOf(x), NAMES.indexOf(y)];
    assert.ok(TOWNS[i] === TOWNS[j] && inBand(AGES[i], AGES[j]) && inBand(AGES[j], AGES[i]), `${x} (${AGES[i]}) and ${y} (${AGES[j]}) cannot meet`);
  }
});

// WIDE_PAIRS (owner /go 06.11): widePair shoots every width of PAIR_WIDTHS and puts the viewport back; the set is read from the source.
test("widePair shoots each of PAIR_WIDTHS and restores the viewport", async () => {
  const widths = pick("PAIR_WIDTHS");
  const src = /async function widePair\([\s\S]*?\n\}\n/.exec(crowd)[0];
  const widePair = Function(`const PAIR_WIDTHS = ${JSON.stringify(widths)}; return (${src.replace("async function widePair", "async function")});`)();
  const shots = [], sizes = [];
  const page = { viewportSize: () => ({ width: 390, height: 844 }), setViewportSize: async (s) => { sizes.push(s.width); },
    waitForTimeout: async () => {}, screenshot: async ({ path }) => { shots.push(path); } };
  const made = await widePair(page, "me-theme", "/out/pairs");
  assert.deepEqual(widths, [390, 820, 1440], "the owner asked for 390, 820 and 1440");
  assert.deepEqual(shots, widths.map((w) => `/out/pairs/me-theme-${w}.png`), `shots ${shots.length} of ${widths.length}: ${shots}`);
  assert.deepEqual(made, shots);
  assert.equal(sizes.at(-1), 390, "the viewport is put back");
});

// Owner /go 07.11: Entry, Me and talks are shot at the three widths; the ids are read from crowd.mjs, so a dropped shot fails here.
test("Entry, Me and talks each have a wide-pair shot", () => {
  const shot = new Set([...crowd.matchAll(/pairShot\(p, "([a-z0-9-]+)"\)/g)].map((m) => m[1]));
  if (/widePair\(pg, "me"/.test(crowd)) shot.add("me");
  const want = ["register-1", "register-2", "register-3", "me", "inbox", "chat"];
  const missing = want.filter((id) => !shot.has(id));
  assert.deepEqual(missing, [], `${want.length - missing.length} of ${want.length} shot; missing: ${missing}`);
});

// Screen 120: the offer opens the other side's game only as a live event (depth/web-platform/chat/chat_state.ts
// sys proposal); a chat opened later shows no card, so converse must open the game by the dice chip before accepting.
test("the accepting side opens the game by the dice chip when no card is shown", () => {
  const state = readFileSync(new URL("../../depth/web-platform/chat/chat_state.ts", here), "utf8");
  assert.match(state, /gameOpen: sys\.type === "proposal"/, "chat_state no longer opens the game on a live proposal: re-read the accept path");
  const body = /async function converse\([\s\S]*?\n}\n/.exec(crowd)?.[0] ?? "";
  const accept = body.indexOf('game-accept'), chip = body.indexOf('quick-game');
  assert.ok(accept > 0, "converse never presses game-accept: board 120 is never shot");
  assert.ok(chip > 0 && chip > accept - 400 && chip < accept + 400, "converse presses game-accept without opening the game by quick-game first");
});

// Screen 119: after the menu sheets the page can sit on the inbox with a leaving chat's field still counted; the offer
// must reopen the chat by force, or the dice chip is looked for on the inbox (flowB 15.11 «no dice chip at /inbox»).
test("the game offer reopens the chat by force when the dice chip is missing", () => {
  assert.match(crowd, /if \(!\(await chip\.count\(\)\)\) await ensureChat\(p, true\);/, "the offer calls ensureChat without force: the inbox passes for a chat");
  assert.match(crowd, /if \(!force && \(await pg\.locator\('\[data-testid="text"\]:visible'\)\.count\(\)\)\) return true;/, "ensureChat ignores force");
});

// Screen 120 on the first person's side: a chat opened again has its game closed, so the board is looked for only
// after the dice chip (flowC 15.11: 119 shot, 120 never, no complaint).
test("the first person opens the game by the dice chip before looking for the board", () => {
  const body = /async function converse\([\s\S]*?\n}\n/.exec(crowd)?.[0] ?? "";
  const shot = body.indexOf("chat-game-board-");
  const open = body.lastIndexOf("p.i === 0 && !p.boardShot && !(await pg.locator('[data-testid=\"game-board\"]:visible').count())", shot);
  assert.ok(shot > 0, "converse never shoots chat-game-board");
  assert.ok(open > 0 && body.indexOf("quick-game", open) < shot, "the board is looked for without opening the game first");
});

// Screen 99: the reconnect is shot only on a live room, so the step sits inside the game, after the moves, and the
// network is always given back (a finally), or every later step of that person runs offline.
test("the reconnect shot runs inside a live game and gives the network back", () => {
  const play = /async function playGames\([\s\S]*?\n}\n/.exec(crowd)?.[0] ?? "";
  const shot = /async function reconnectShot\([\s\S]*?\n}\n/.exec(crowd)?.[0] ?? "";
  assert.ok(play.indexOf("reconnectShot(") > play.indexOf("-move`"), "the reconnect step is not after the moves of a live game");
  assert.match(shot, /finally \{\s*cut = false;/, "the room's sockets are not let through again in a finally");
  assert.match(shot, /game-reconnect-\$\{width\}\.png/, "the shot is not named by the inventory id game-reconnect");
});

// Screens 24 and 25: the radius steps shot by name from the range's own label; the names are inventory ids.
test("the place step shoots the 3 and 10 km map under inventory ids", () => {
  const inv = readFileSync(new URL("../../docs/newdesign4/inventory.csv", here), "utf8");
  assert.match(crowd, /for \(const km of \["3", "10"\]\)[\s\S]{0,600}pairShot\(p, `place-map-\$\{km\}`, true\)/, "the place step no longer shoots place-map-<km>");
  for (const id of ["place-map-3", "place-map-10"]) assert.match(inv, new RegExp(`^\\d+,${id},`, "m"), `${id} is not an inventory id`);
});

// Screens 115 and 122: chat-offline gives the network back in a finally; chat-keys is asked by one and shot by the other.
test("the chat's offline and keys screens are shot, the network comes back", () => {
  assert.match(crowd, /chat-offline-\$\{width\}\.png[\s\S]{0,200}finally \{ await pg\.context\(\)\.setOffline\(false\); \}/, "chat-offline does not give the network back in a finally");
  assert.match(crowd, /phase\(people, "rekey-ask"[\s\S]{0,200}phase\(people, "rekey-seen"/, "the keys request is not asked before it is looked for");
  assert.match(crowd, /chat-keys-\$\{width\}\.png/, "chat-keys is not shot");
});

// The tour's shot stays narrow: a resize under the open tour hid the card and kept the scrim (flowW 15.11).
test("the phrase tour is shot at one width only", () => {
  assert.match(crowd, /pairShot\(p, "help-phrase", false, true\)/, "help-phrase is widened under the open tour");
  assert.match(crowd, /WIDE_PAIRS === "1" && !narrowOnly/, "pairShot ignores narrowOnly");
});

// The map shots are taken by someone who reaches the map: the first person always gets the wizard (flowW 15.11).
test("place-map-3/10 are shot past the wizard, by anyone", () => {
  assert.match(crowd, /if \(p\.i === 1\) \{\s*const rad = pg\.locator\('\[data-testid="place-radius"\]'\)/, "the radius shots are not by the second person");
  assert.match(crowd, /pairShot\(p, `place-map-\$\{km\}`, true\)/, "pairShot drops the second person's map shot");
});

// «agree» is pressed in the chat: narrowing back from 1440 closes the chat pane (flowW2 15.11).
test("the keys agree reopens the chat after the wide shots", () => {
  assert.match(crowd, /if \(was\) await pg\.setViewportSize\(was\);[\s\S]{0,300}rekey-agree"\]:visible'\)\.count\(\)\)\) await ensureChat\(p, true\);/, "«agree» is looked for on the inbox after the wide shots");
});

// A game open over the chat covers «send» (flowW2 15.11): the talk round goes back to the chat first.
test("the talk round hides an open game before typing", () => {
  assert.match(crowd, /open-chat"\]`\)\.click\(\{ timeout: 10000 \}\);[\s\S]{0,400}game-hide"\]:visible'\)[\s\S]{0,120}await hide\.click/, "the round types under an open game");
});

// The tests above read crowd.mjs as text, so a broken file passed them all (15.11: a line comment ate «});»).
test("crowd.mjs parses", async () => {
  const { spawnSync } = await import("node:child_process");
  const r = spawnSync(process.execPath, ["--check", new URL("crowd.mjs", here).pathname], { encoding: "utf8" });
  assert.equal(r.status, 0, `crowd.mjs does not parse: ${r.stderr.split("\n").slice(0, 4).join(" ")}`);
});

// Screens 26 and 27: shot only when the line under the map names the state (sea, or no town near).
test("place-map-sea and nocity are shot by the map's own line", () => {
  assert.match(crowd, /dragUntil\(\/В море\|At sea\/, "place-map-sea"\)/, "place-map-sea is shot without its line");
  assert.match(crowd, /dragUntil\(\/вокруг вас\|around you\/, "place-map-nocity"\)/, "place-map-nocity is shot without its line");
});

// Screen 58: shot right after the node took the notice (202).
test("notice-sent is shot after the 202", () => {
  assert.match(crowd, /res\.status\(\) !== 202\)[\s\S]{0,400}pairShot\(p, "notice-sent", true\)/, "notice-sent is not shot after the notice is taken");
});

// flowW3 15.11: the sea drags moved Boris to Agios Antonios and he lost Anna in the feed; he goes back to his town.
test("after the sea and no-town shots the place goes back to the town", () => {
  assert.match(crowd, /"place-map-nocity"\);[\s\S]{0,500}for \(; moved > 0; moved--\) await dragOnce\(-1\);[\s\S]{0,200}back to \$\{TOWNS/, "the place stays at sea after the shots");
  assert.match(crowd, /await dragOnce\(1\); moved\+\+;/, "the drags south are not counted, so nothing is undone");
});

// flowG6 15.11: the reload before the cut asked the PIN and nothing was cut.
test("the reload before the cut types the PIN", () => {
  assert.match(crowd, /await pg\.reload\(\);[\s\S]{0,250}unlock-pin[\s\S]{0,200}at\.fill\(PIN\)[\s\S]{0,300}cut = true;/, "the cut comes after a reload with no PIN typed");
});

// Screen 28: the third person opens the map with the land tiles cut, and the cut is lifted after the shot.
test("place-map-noland is shot with the geo tiles cut, then they come back", () => {
  assert.match(crowd, /if \(noland\) await pg\.route\("\*\*\/geo\/\*\.json", \(r\) => r\.abort\(\)\);[\s\S]{0,300}place-map-open/, "the map opens with its tiles, noland is never shown");
  assert.match(crowd, /pairShot\(p, "place-map-noland", true\)[\s\S]{0,200}await pg\.unroute\("\*\*\/geo\/\*\.json"\);/, "the tile cut is not lifted after the noland shot");
});

// Screen 158: the list's answer comes from the node with its status set to hidden; shot only once 158 stands; the route lifted.
test("cab-offer-stopped is shot on the node's list marked hidden, then the route is lifted", () => {
  assert.match(crowd, /adv\.route\("\*\*\/adv\/offers"[\s\S]{0,600}status: "hidden"/, "158: the offer is never hidden");
  assert.match(crowd, /adv\.route\("\*\*\/adv\/offers"[\s\S]{0,300}\["fetch", "xhr"\]\.includes\(r\.request\(\)\.resourceType\(\)\)\) return r\.continue\(\)/, "158: the page's own load at /adv/offers is parsed as JSON");
  assert.match(crowd, /if \(stopped\) await widePair\(adv, "cab-offer-stopped"[\s\S]{0,120}await adv\.unroute\("\*\*\/adv\/offers"\);/, "158: shot without the screen, or the route stays");
});

// flowW6 15.11: a game left over the talk covered the send button; the game is hidden before a line is typed.
test("converse hides an open game before it types a line", () => {
  assert.match(crowd, /if \(await pg\.locator\('\[data-testid="chat-game"\]:visible'\)\.count\(\)\) await pg\.locator\('\[data-testid="game-hide"\]:visible'\)\.first\(\)\.click\([^)]*\)\.catch\(\(\) => \{\}\);\n    await pg\.waitForTimeout\(1200\);\n    const theirs/, "converse: an open game stays over the send button");
});

// 19.11: the «blocked» tile left Me on 18.11 and meRoutes kept waiting for it. Every testid a crowd address check waits
// for (want(path, '[data-testid="…"]')) is read from crowd.mjs and must be rendered somewhere in app/src.
test("every testid an address check waits for is rendered by the app", () => {
  const appSrc = [];
  const walk = (dir) => { for (const e of readdirSync(dir, { withFileTypes: true })) {
    const p = new URL(e.name + (e.isDirectory() ? "/" : ""), dir);
    if (e.isDirectory()) walk(p); else if (/\.tsx?$/.test(e.name) && !/\.test\./.test(e.name)) appSrc.push(readFileSync(p, "utf8"));
  } };
  walk(new URL("../../app/src/", here));
  const app = appSrc.join("\n");
  const ids = [...new Set([...crowd.matchAll(/want\("[^"]+", '\[data-testid="([a-z0-9-]+)"\]'\)/g)].map((m) => m[1]))];
  assert.ok(ids.length >= 2, `found ${ids.length} waited testids, the address checks wait for at least 2`);
  const dead = ids.filter((id) => !app.includes(`"${id}"`));
  assert.deepEqual(dead, [], `crowd.mjs waits for testids the app never renders: ${dead.join(", ")} (of ${ids.length})`);
});

// 19.11: want() waits "visible" for every selector; only me-blocked-list (display: contents, no box) may be "attached".
test("address checks wait for visible, attached only for the display: contents blocked list", () => {
  assert.match(crowd, /const state = sel && sel\.includes\("me-blocked-list"\) \? "attached" : "visible";/);
  assert.doesNotMatch(crowd, /waitFor\(\{ state: "attached", timeout: 10000 \}\)/, "want() waits attached for every selector");
});

// 19.11: at 390 the chats list stayed with the chat closed, no dice chip, so no 119 chat-game-offer pair; the offer
// opens the row once more before it gives up.
test("the game offer reopens the chat row when the dice chip is missing", () => {
  assert.match(crowd, /if \(!\(await chip\.count\(\)\)\) \{\n\s+await pg\.locator\('\[data-testid="open-chat"\]:visible'\)\.first\(\)\.click/);
});
