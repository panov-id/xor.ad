// The tables' pure part (tables-logic.ts) and what it stands on (depth/core/new_table.ts, shared with the web's NewTable):
// the wizard's steps, the body of POST /tables, the counts a card says, the words for a game. scripts/run-app-unit-tests.sh, node:test.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { GAMES, gameOfTable, makeTableWords, nameLeft, refusalCode, seatsWord, tableBody, tableCounts } from "../../../../depth/core/new_table.ts";
import { pathOf, seatScreen } from "../../router.ts";
import { apart, back, canNext, freshTables, mergeTables, nameRefused, next, pick, START_GAMES, startWizard, subParts, toneAt } from "./tables-logic.ts";

test("the twelve games, in the sheets' order, each with a variant and a seat the node plays", () => {
  assert.deepEqual(GAMES.map((g) => g.id), ["dots", "checkers", "chess", "durak", "hangman", "backgammon", "dominoes", "chapayev", "reversi", "four", "battleship", "poker"]);
  for (const g of GAMES) { assert.ok(g.sets.length > 0, g.id); assert.ok(g.seats.length > 0, g.id); }
  assert.equal(seatsWord([2]), "2");
  assert.equal(seatsWord([2, 3, 4, 5, 6]), "2–6");
});

test("a table of a card's class and set is its game: deck 36 is durak, deck poker is poker, grid chess is chess", () => {
  assert.equal(gameOfTable("deck", "36")?.id, "durak");
  assert.equal(gameOfTable("deck", "transfer")?.id, "durak");
  assert.equal(gameOfTable("deck", "poker")?.id, "poker");
  assert.equal(gameOfTable("grid", "chess")?.id, "chess");
  assert.equal(gameOfTable("dots", "4x4")?.id, "dots");
  assert.equal(gameOfTable("word", "ru")?.id, "hangman");
  assert.equal(gameOfTable("grid", "go"), undefined);
  assert.equal(gameOfTable(undefined, undefined), undefined);
});

test("tableCounts: who sits, how many seats the table has, who watches; no negative number", () => {
  assert.deepEqual(tableCounts({ id: "a", playing: 3, free_seats: 1, watching: 1 }), { seated: 3, seats: 4, watching: 1 });
  assert.deepEqual(tableCounts({ id: "b", playing: 2, free_seats: 0, watching: 3 }), { seated: 2, seats: 2, watching: 3 });
  assert.deepEqual(tableCounts({ id: "c" }), { seated: 0, seats: 0, watching: 0 });
  assert.deepEqual(tableCounts({ id: "d", playing: -1, free_seats: -2, watching: -3 }), { seated: 0, seats: 0, watching: 0 });
});

test("the wizard: no «Next» before a game is picked; a pick takes its first variant and fewest seats; back from step 1 leaves", () => {
  let w = startWizard();
  assert.equal(w.step, 1);
  assert.equal(canNext(w), false);
  assert.deepEqual(next(w), w, "«Next» went on with no game");
  w = pick(w, "durak");
  assert.deepEqual(w.draft, { game: "durak", set: "36", seats: 2, name: "" });
  assert.equal(canNext(w), true);
  assert.equal(pick(w, "no-such-game"), w, "a game the wizard does not have was picked");
  w = next(w);
  assert.equal(w.step, 2);
  w = next(w);
  assert.equal(w.step, 3);
  assert.equal(canNext(w), false, "step 3 has no «Next»: it has «Sit at the table»");
  assert.equal(next(w), w);
  w = back(w)!;
  assert.equal(w.step, 2);
  w = back(w)!;
  assert.equal(w.step, 1);
  assert.equal(back(w), null, "Back from step 1 stays in the wizard");
  assert.equal(nameRefused({ ...w, step: 3 }).step, 2, "a refused name is mended where it is typed");
});

test("tableBody: the node's own fields, a name only when there is one, nothing while a choice is missing or not the game's", () => {
  const at = { lat: 41.7, lon: 44.8 };
  assert.equal(tableBody(startWizard().draft, at, 1000), null);
  const d = { ...pick(startWizard(), "dots").draft, set: "4x4", name: "  Evening at the yard " };
  assert.deepEqual(tableBody(d, at, 1000), { class: "dots", set: "4x4", seats: 2, lat: 41.7, lon: 44.8, area_radius: 1000, name: "Evening at the yard" });
  assert.deepEqual(tableBody({ ...d, name: "   " }, at, 1000), { class: "dots", set: "4x4", seats: 2, lat: 41.7, lon: 44.8, area_radius: 1000 });
  assert.equal(tableBody({ ...d, set: "chess" }, at, 1000), null, "a variant of another game was sent");
  assert.equal(tableBody({ ...d, seats: 5 }, at, 1000), null, "five seats at a dots table were sent");
  const durak = pick(startWizard(), "durak").draft;
  assert.equal(tableBody({ ...durak, seats: 6 }, at, 3000)?.seats, 6);
  assert.equal(tableBody({ ...durak, set: "transfer" }, at, 3000)?.set, "transfer");
});

test("nameLeft counts letters, not bytes, down to nothing; refusalCode reads the node's code or the status", () => {
  assert.equal(nameLeft(""), 24);
  assert.equal(nameLeft("Вечер во дворе"), 10);
  assert.equal(nameLeft("x".repeat(30)), 0);
  assert.equal(refusalCode({ status: 422, body: { error: { code: "name_refused" } } } as never), "name_refused");
  assert.equal(refusalCode({ status: 503, body: null } as never), "503");
});

test("the words: a game by its dictionary name, a variant by its rules; an id with no word shows as itself", () => {
  const dict: Record<string, string> = {
    "web.class.dots": "dots", "web.class.word": "hangman", "web.class.free": "dominoes", "web.set.chess": "chess", "web.set.backgammon": "backgammon",
    "web.set.field": "{n}×{n} field", "web.game.durak": "durak", "web.newTable.podkidnoy": "podkidnoy", "web.newTable.perevodnoy": "perevodnoy",
  };
  const say = (k: string, v?: Record<string, string | number>) => (dict[k] ?? k).replaceAll("{n}", String(v?.n ?? ""));
  const w = makeTableWords(say);
  const game = (id: string) => GAMES.find((g) => g.id === id)!;
  assert.equal(w.gameName(game("dots")), "dots");
  assert.equal(w.gameName(game("hangman")), "hangman");
  assert.equal(w.gameName(game("chess")), "chess");
  assert.equal(w.gameName(game("durak")), "durak");
  assert.equal(w.variantWord("durak", "transfer"), "perevodnoy");
  assert.equal(w.variantWord("durak", "36"), "podkidnoy");
  assert.equal(w.variantWord("dots", "4x4"), "4×4 field");
  assert.equal(w.setWord("go"), "go");
  assert.equal(w.classWord("nothing"), "nothing");
});

test("subParts drops a part that says what another did: «backgammon · backgammon» is one word", () => {
  assert.equal(subParts(["Backgammon", "backgammon", "1 of 2 seated"]), "Backgammon · 1 of 2 seated");
  assert.equal(subParts([null, "3×3 field", "2 of 2 seated"]), "3×3 field · 2 of 2 seated");
  assert.equal(subParts([false, undefined, "x"]), "x");
});

test("toneAt: lime, yellow, peach, lilac, round again — the sheets' order, also for a negative index", () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5, 11].map(toneAt), ["lime", "yellow", "peach", "lilac", "lime", "yellow", "lilac"]);
  assert.equal(toneAt(-1), "lilac");
});

test("mergeTables: the first page replaces the list, one after the cursor joins it without a table seen twice; apart leaves out the person's own", () => {
  const a = { id: "a" }, b = { id: "b" }, c = { id: "c" };
  assert.deepEqual(mergeTables([c], [a, b]), [a, b]);
  assert.deepEqual(mergeTables([a, b], [b, c], "cursor"), [a, b, c]);
  assert.deepEqual(apart([a, b, c], [b]), [a, c]);
});

test("the seat's own addresses: /tables the list, /tables/new the wizard, a trailing slash ignored; the tab bar's paths are the same", () => {
  assert.deepEqual(seatScreen("/tables"), { at: "tables" });
  assert.deepEqual(seatScreen("/tables/"), { at: "tables" });
  assert.deepEqual(seatScreen("/tables/new"), { at: "new-table" });
  assert.deepEqual(seatScreen("/tables/whatever"), { at: "feed" }, "an address the shell does not know is the feed");
  assert.equal(pathOf({ at: "tables" }), "/tables");
  assert.equal(pathOf({ at: "new-table" }), "/tables/new");
});

test("«Start a game»: the wide sheets' six, in their order, each a game the node sets up; a pick lands on the wizard's first step", () => {
  assert.deepEqual(START_GAMES, ["backgammon", "durak", "chess", "dots", "dominoes", "poker"]);
  for (const id of START_GAMES) assert.ok(GAMES.some((g) => g.id === id), id);
  const w = pick(startWizard(), "durak");
  assert.deepEqual([w.step, w.draft.game], [1, "durak"]);
});

// Crowd run flow-1026-070519: the list loaded once, on mount; a guest on the screen never saw the table a neighbour made.
test("an open list looks again: the first page alone is replaced, after more pages the new tables go on top", () => {
  const a = { id: "a" } as never, b = { id: "b" } as never, c = { id: "c" } as never, d = { id: "d" } as never;
  assert.deepEqual(freshTables([a, b], [c, a], false), [c, a], "with one page the look replaces the list");
  assert.deepEqual(freshTables([a, b, d], [c, a], true), [c, a, b, d], "after more pages the scrolled tables are lost or doubled");
  const screen = readFileSync(new URL("./Tables.tsx", import.meta.url), "utf8");
  assert.match(screen, /useEvery\(TABLES_LOOK_MS,[\s\S]*?freshTables\(/, "Tables.tsx loads the list once and never looks again");
});

// tables.html: four tiles fill the list panel two by two, so even one or two tables keep the half-height tile, not a full-height one.
test("the tables list keeps the prototype's two tile rows: .k-tb-grid has two template rows in kit.css", () => {
  const css = readFileSync(new URL("../../../tokens/kit.css", import.meta.url), "utf8");
  const rule = /\.k-tb-grid \{([^}]*)\}/.exec(css)?.[1] ?? "";
  assert.match(rule, /grid-template-rows: repeat\(2, /, ".k-tb-grid lost its two rows: a lone table stretches over the whole panel");
});

// desktop-1440 tables-mine.svg: the strip stays on «Mine» at 1440, so the list renders it always and hides it by attribute
// (the phone's kit rule hides it); «Mine» and «Nearby» each get a head the wide layout shows.
test("the strip is the archive's; both lists carry a .k-tb-label head", () => {
  const src = readFileSync(new URL("./Tables.tsx", import.meta.url), "utf8");
  assert.match(src, /<TablesStrip /, "Tables.tsx: the strip is not the generated one of screen 79");
  assert.equal((src.match(/<h2 className="k-tb-label"/g) ?? []).length, 2, "Tables.tsx: «Mine» and «Nearby» each need their head");
});

// docs/newdesign4 screens 83-84 at 820/1440: the wizard is a screen of its own beside the rail (the archive's laptop and tablet
// frames), not a pane beside the list; each step draws the drawing's rail itself.
test("the wide new-table wizard is its own screen beside the rail, not a pane beside the list", () => {
  const app = readFileSync(new URL("../../shell/App.tsx", import.meta.url), "utf8");
  const nt = /case "new-table": \{[\s\S]*?\n {6}\}/.exec(app)?.[0] ?? "";
  assert.match(nt, /return wizard;/, "App.tsx: the wide wizard is not drawn alone");
  assert.doesNotMatch(nt, /k-me-pane|<Tables /, "App.tsx: the wizard went back into a pane beside the tables list");
  const src = readFileSync(new URL("./NewTable.tsx", import.meta.url), "utf8");
  for (const step of ["1", "2"]) {
    const at = src.indexOf(`data-step="${step}" data-width={drawing}>`);
    assert.ok(at > 0, `NewTable.tsx: step ${step} is not drawn from the archive at every width`);
    assert.match(src.slice(at, at + 200), /drawing === "laptop" && <Rail active="tables" \/>\}\{drawing === "tablet" && <RailTablet active="tables" \/>/, `NewTable.tsx: step ${step} has no rail at 820/1440`);
  }
});

// docs/newdesign4 screen 84: the name is typed inside the archive's pill (new-table-how's slot), the words inside are the placeholder.
test("the new table's name is an input inside the archive's pill on screen 84", () => {
  const src = readFileSync(new URL("./NewTable.tsx", import.meta.url), "utf8");
  const name = /name=\{<input ([\s\S]*?)\/>\}/.exec(src)?.[1] ?? "";
  assert.match(name, /placeholder=\{say\("app\.nt\.name"\)\}/, "NewTable.tsx: the name pill has no words inside");
  assert.match(name, /aria-label=\{say\("app\.nt\.name"\)\}/, "NewTable.tsx: the name input has no name for a reader");
  assert.match(name, /data-testid="new-table-name"/, "NewTable.tsx: the crowd's testid of the name is gone");
  const gen = readFileSync(new URL("../../nd4/screens/new-table-how.gen.tsx", import.meta.url), "utf8");
  assert.match(gen, /\{p\.name\}/, "new-table-how.gen.tsx: the archive's pill has no slot for the name");
});

// docs/newdesign4 screen 85: «How far» offers every circle a table may take (openapi area_radius but 100 m) and the chosen one
// goes to POST /tables; a circle added to the list without a chip, or a chip the body ignores, fails here.
test("screen 85: every far chip of the archive is a table circle and the chosen circle is the body's", () => {
  const src = readFileSync(new URL("./NewTable.tsx", import.meta.url), "utf8");
  const far = /const FAR = \[([^\]]*)\] as const;/.exec(src)?.[1].split(",").map((n) => Number(n.trim())) ?? [];
  const gen = readFileSync(new URL("../../nd4/screens/new-table-see.gen.tsx", import.meta.url), "utf8");
  const chips = [...gen.matchAll(/data-testid="new-table-far-(\d+)"/g)].map((m) => Number(m[1]));
  assert.deepEqual([...new Set(chips)].sort((x, y) => x - y), far, "new-table-see.gen.tsx: the far chips are not NewTable's FAR circles");
  assert.deepEqual(far, [300, 1000, 3000, 10000], "NewTable.tsx: FAR is not the node's table circles");
  assert.match(src, /tableBody\(w\.draft, place, far, openFor\)/, "NewTable.tsx: the chosen circle does not reach POST /tables");
});

// screen 85 «Open for» (owner 12.11.2026 «Срок на узле», relay db/097): the archive's four chips are the node's open_for minutes
// and the chosen one goes to POST /tables; a chip the node refuses, or one the body ignores, fails here.
test("screen 85: every «Open for» chip is a time the node takes, and the chosen one is the body's open_for", () => {
  const src = readFileSync(new URL("./NewTable.tsx", import.meta.url), "utf8");
  const mins = /const FOR = \[([^\]]*)\] as const;/.exec(src)?.[1].split(",").map((n) => Number(n.trim())) ?? [];
  const node = readFileSync(new URL("../../../../relay/node/src/lib/table_sweeper.ts", import.meta.url), "utf8");
  const taken = /OPEN_FOR = \[([^\]]*)\] as const/.exec(node)?.[1].split(",").map((n) => Number(n.trim())) ?? [];
  assert.deepEqual(mins, taken, "NewTable.tsx: FOR is not the node's OPEN_FOR");
  for (const w of ["", "-tablet", "-laptop"]) {
    const gen = readFileSync(new URL(`../../nd4/screens/new-table-see${w}.gen.tsx`, import.meta.url), "utf8");
    const chips = [...gen.matchAll(/data-testid="new-table-for-(\d+)"/g)].map((m) => Number(m[1]));
    assert.deepEqual([...new Set(chips)].sort((x, y) => x - y), mins, `new-table-see${w}.gen.tsx: the «Open for» chips are not FOR`);
  }
  assert.deepEqual(tableBody({ game: GAMES[0].id, set: GAMES[0].sets[0], seats: GAMES[0].seats[0], name: "" } as never, { lat: 1, lon: 2 }, 1000, 120)?.open_for, 120, "tableBody drops open_for");
});

// docs/newdesign4 screen 80: the person's tables are the archive's rows — a full table lit (the game is on), a waiting one with its
// seat dots; an own table drawn as a grid tile again, or a row with no way to open the table, fails here.
test("screen 80: the person's tables are the archive's play and wait rows, each opens its table", () => {
  const src = readFileSync(new URL("./Tables.tsx", import.meta.url), "utf8");
  assert.match(src, /<li key=\{card\.id\} className="k-tb-row" data-testid="table-mine" data-id=\{card\.id\}>/, "Tables.tsx: an own row has no table-mine li with its id");
  assert.match(src, /c\.seated >= c\.seats\s*\?\s*<TableMinePlayScreen[^>]*onOpen=\{open\}[\s\S]*?:\s*<TableMineWaitScreen[^>]*onOpen=\{open\}/, "Tables.tsx: own tables are not the archive's play/wait rows");
  for (const f of ["table-mine-play", "table-mine-wait"]) {
    const gen = readFileSync(new URL(`../../nd4/screens/${f}.gen.tsx`, import.meta.url), "utf8");
    assert.match(gen, /data-testid="table-open"/, `${f}.gen.tsx: the row is not the table-open the crowd and a reader press`);
    assert.doesNotMatch(gen, /Nikos|Durak|40 min/, `${f}.gen.tsx: the archive's sample words are left in`);
  }
});

// docs/newdesign4 screens 79/103/106: one archive row for every table nearby; its button says sit while a seat is free, watch on a
// full table, join beside a neighbour's puzzle. A solo table back on the old tile, or one label for all, fails here.
test("screens 103/106: the nearby row says sit, watch on a full table, join beside a puzzle", () => {
  const src = readFileSync(new URL("./table-row.tsx", import.meta.url), "utf8");
  assert.match(src, /if \(!mine && !preview\) \{/, "table-row.tsx: a solo table is not the archive's row");
  assert.match(src, /solo \? say\("app\.tables\.join"\) : c\.seated >= c\.seats \? say\("app\.tables\.watch"\) : say\("app\.tables\.sit"\)/, "table-row.tsx: the row's button does not follow 79/103/106");
  assert.match(src, /\? \(far \? `\$\{say\(far\.key, \{ n: far\.n \}\)\} · \$\{say\("app\.tables\.solo_line"\)\}` : say\("app\.tables\.solo_line"\)\)/, "table-row.tsx: the solo row lacks the archive's «plays a puzzle, join?»");
});

// tables-mine.html: the person's own tables have the switch and no game strip; their last tile sets up a new table.
// newdesign4 screen 80 (owner 26.10: the new archive outranks the old sheets): the list ends with the last table, a new table is the head's «+»
test("tables-mine: the game strip is drawn only off the mine tab, the mine list has no add tile, the head's + opens the wizard", () => {
  const src = readFileSync(new URL("./Tables.tsx", import.meta.url), "utf8");
  assert.match(src, /games=\{showMine \? null :/, "Tables.tsx: the game chips are not left out on the mine tab");
  const grid = /data-testid="tables-mine">([\s\S]*?)<\/ul>/.exec(src)?.[1] ?? "";
  assert.doesNotMatch(grid, /mine-add/, "Tables.tsx: the mine list carries the old sheets' add tile, screen 80 has none");
  assert.match(src, /onNew=\{\(\) => onNewTable\(\)\}|onNewTable\(\)/, "Tables.tsx: nothing on the list opens the wizard");
});

// table.svg at 1440/1920: the board fills the column's height; only four in a row (.tg-four, 7x6) grows its cells,
// the other boards keep theirs (a fixed cell on every board overflows battleship 10x10 and backgammon)
test("at 1440/1920 the four-in-a-row board grows its cells to the column, other boards keep theirs", () => {
  const wide = readFileSync(new URL("../../../tokens/wide.css", import.meta.url), "utf8");
  const four = [...wide.matchAll(/\[data-screen="table"\] \.k-tb-board:has\(\.tg-four\) \{[^}]*--tg-cell: (\d+)p[x]/g)].map((m) => Number(m[1]));
  assert.deepEqual(four, [88, 120], "wide.css: the four-in-a-row board keeps the phone's 39 cell in a 980 high column");
  assert.doesNotMatch(wide, /\.k-tb-board \{[^}]*--tg-cell:/, "wide.css: a cell size on every board overflows the larger grids");
});

// Screen 79: a table nearby is the archive's generated row, in one column; the seat count comes from the card.
test("a table nearby is the archive's row in one column", () => {
  const row = readFileSync(new URL("./table-row.tsx", import.meta.url), "utf8");
  const css = readFileSync(new URL("../../../tokens/kit.css", import.meta.url), "utf8");
  assert.match(row, /<TableNearby /, "table-row.tsx: a table nearby is not the generated row of screen 79");
  assert.match(css, /\[data-testid="tables"\] \{ display: flex; flex-direction: column/, "kit.css: the tables nearby left the archive's single column");
});

// The archive's row has no chip: a table whose player plays alone keeps its tile, and a named table keeps its game in the line.
test("the archive's table row loses neither the solo mark nor a named table's game", () => {
  const row = readFileSync(new URL("./table-row.tsx", import.meta.url), "utf8");
  const list = readFileSync(new URL("./Tables.tsx", import.meta.url), "utf8");
  // newdesign4 screen 106 (07.11) puts the solo table into the archive's row with «join»: the mark is the row's line and button now
  assert.match(row, /<li data-testid=\{testid\} data-id=\{id\} data-solo=\{solo \|\| undefined\}>\s*<TableNearby /, "table-row.tsx: the solo row lost its mark");
  assert.match(list, /meta=\{lineOf\(card\)\.meta\} testid="table-card"/, "Tables.tsx: a named table's row no longer says its game");
});

// Shot 02.11: the game's face in the archive's row fell to the icons' 1em; screen 79 draws it 26 px, and no panel round the rows.
test("the table row's face keeps the archive's size and the list has no panel", () => {
  const css = readFileSync(new URL("../../../tokens/kit.css", import.meta.url), "utf8");
  assert.match(css, /\[data-testid="table-open"\] \.nd-icon \{ width: 26p[x]/, "kit.css: the row's game face left screen 79's size");
  assert.match(css, /main\[data-screen="tables"\] \.k-body \{ background: none/, "kit.css: the panel is back round the table rows");
});

// Screen 79: the head row with «New table» and the strip are generated; the hand-made ones must not return.
test("the tables' head and strip are the archive's", () => {
  const src = readFileSync(new URL("./Tables.tsx", import.meta.url), "utf8");
  assert.match(src, /<TablesHead /, "Tables.tsx: the head is not the generated row of screen 79");
  assert.doesNotMatch(src, /className="k-seg"|className="k-tb-games"/, "Tables.tsx: the hand-made switch or game strip is back");
});

test("«Mine» has no game chips, so pressing it clears the game filter: no own table is hidden with no reason shown", () => {
  const screen = readFileSync(new URL("./Tables.tsx", import.meta.url), "utf8");
  assert.match(screen, /games=\{showMine \? null/, "the chips are hidden on Mine");
  assert.match(screen, /onMine=\{mine\.length > 0 \? \(\) => \{ setTab\("mine"\); setFilter\(null\); \}/, "the filter would keep narrowing own tables");
});

test("80: «1 h 40 min left» from the node's open_until, rounded up, gone once past or with no end", async () => {
  const { timeLeft } = await import("./tables-logic.ts");
  assert.deepEqual(timeLeft(1000 + 100 * 60, 1000), { h: 1, m: 40 });
  assert.deepEqual(timeLeft(1000 + 30, 1000), { h: 0, m: 1 }, "an open table read «0 min»");
  assert.equal(timeLeft(1000, 1000), null, "a table past its end still counts down");
  assert.equal(timeLeft(null, 1000), null);
  const { readFileSync } = await import("node:fs");
  const src = readFileSync(new URL("./Tables.tsx", import.meta.url), "utf8");
  assert.ok(src.includes("timeLeft(card.open_until, Date.now() / 1000)"), "Tables.tsx: «Mine» does not draw the time left");
});

// screen 79's banner of one's own live game: the words are the shell's English dictionary (the last of each key in app/src/i18n.ts)
test("live banner: my move against Nikos says «with Nikos», «your move» and the clock; no view says the seats", async () => {
  const { liveBanner } = await import("./tables-logic.ts");
  const dict = new Map<string, string>();
  for (const line of readFileSync(new URL("../../i18n.ts", import.meta.url), "utf8").split("\n")) {
    const m = /^\s*"(app\.tables?\.[a-z_]+)": "(.*)",$/.exec(line);
    if (m) dict.set(m[1], m[2]);
  }
  const say = (key: string, v: Record<string, string | number> = {}) => (dict.get(key) ?? key).replace(/\{(\w+)\}/g, (_, k) => String(v[k]));
  const card = { name: null, open_until: null };
  const mine = { turn: { mine: true, name: "Alex", secondsLeft: 240 }, other: "Nikos" };
  assert.deepEqual(liveBanner(card, "Backgammon", "2 of 2 seated", mine, 0, say), { title: "Backgammon with Nikos", sub: "your move · 4 min left" });
  const theirs = { turn: { mine: false, name: "Nikos", secondsLeft: 3600 }, other: "Nikos" };
  assert.equal(liveBanner(card, "Backgammon", "2 of 2 seated", theirs, 0, say).sub, "Nikos moves · 1 h left");
  assert.deepEqual(liveBanner(card, "Backgammon", "2 of 2 seated", null, 0, say), { title: "Backgammon", sub: "2 of 2 seated" });
  assert.equal(liveBanner({ name: "Evening", open_until: 600 }, "Backgammon", "2 of 2 seated", null, 0, say).sub, "2 of 2 seated · 10 min left");
});
