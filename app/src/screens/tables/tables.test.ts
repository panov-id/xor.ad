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

// redesign tables.html tables-mine: the strip with its two tabs stays on «Mine»; the nearby tables have their head on both tabs, one's own
// cards stand right under the strip with no head drawn, so their list is named for a reader.
test("the strip is drawn on both tabs; the nearby list has its head, one's own list its name", () => {
  const src = readFileSync(new URL("./Tables.tsx", import.meta.url), "utf8");
  assert.match(src, /<\/Top>\s*(?:\{\/\*[^\n]*\*\/\}\s*)?<div className="rw-tables-strip" data-testid="tables-strip">/, "Tables.tsx: no strip under the head, or it hangs on a condition");
  assert.match(src, /\{list\.length > 0 && <h2 className="rw-lbl" data-testid="tables-playing">\{say\("app\.tables\.nearby"\)\}<\/h2>\}/, "Tables.tsx: «Nearby» has no head, or only on one tab");
  assert.match(src, /\{showMine && \(\s*<ul className="rw-tables-own" aria-label=\{label\("web\.tables\.mine"\)\} data-testid="tables-mine">/, "Tables.tsx: one's own list has no name");
});

// redesign tables.html new-table 1..3: the wizard is a screen of its own beside the menu, not a pane beside the list; the three steps are
// drawn through one frame (page), which has the menu.
test("the wide new-table wizard is its own screen beside the menu, not a pane beside the list", () => {
  const app = readFileSync(new URL("../../shell/App.tsx", import.meta.url), "utf8");
  const nt = /case "new-table": \{[\s\S]*?\n {6}\}/.exec(app)?.[0] ?? "";
  assert.match(nt, /return wizard;/, "App.tsx: the wide wizard is not drawn alone");
  assert.doesNotMatch(nt, /k-me-pane|<Tables /, "App.tsx: the wizard went back into a pane beside the tables list");
  const src = readFileSync(new URL("./NewTable.tsx", import.meta.url), "utf8");
  assert.match(src, /const page = \([^\n]*\) => \(\s*<RwScreen name="new-table" [^\n]*tab="tables" sub [^\n]*data-step=\{String\(w\.step\)\}>/, "NewTable.tsx: the wizard's frame has no menu, or lost its step");
  for (const step of [1, 2, 3]) {
    const at = src.indexOf(`if (w.step === ${step}`);
    assert.ok(at > 0, `NewTable.tsx: step ${step} is gone`);
    assert.match(/\n {4}return ([^\n]*)/.exec(src.slice(at))?.[1] ?? "", /^page\(/, `NewTable.tsx: step ${step} is not drawn in the wizard's frame: no menu at 820/1440`);
  }
});

// redesign tables.html new-table-2: «Название стола» stands over the field, so the field needs no words inside; the label is the input's name.
test("the new table's name is a field with its words over it, cut to the length a name may have", () => {
  const src = readFileSync(new URL("./NewTable.tsx", import.meta.url), "utf8");
  const name = /<Field ((?:(?!\/>)[\s\S])*data-testid="new-table-name"[\s\S]*?)\/>/.exec(src)?.[1] ?? "";
  assert.ok(name, "NewTable.tsx: the crowd's testid of the name is gone");
  assert.match(name, /^label=\{say\("app\.nt\.name"\)\}/, "NewTable.tsx: the name's field has no words");
  assert.doesNotMatch(name, /\bquiet\b/, "NewTable.tsx: the words over the name are hidden from the eye");
  assert.match(name, /value=\{w\.draft\.name\}/, "NewTable.tsx: the field does not show the draft's name");
  assert.match(name, /name: graphemes\(v, TABLE_NAME_MAX\)/, "NewTable.tsx: what is typed does not reach the draft, or is not cut");
  const field = readFileSync(new URL("../../rw/field.tsx", import.meta.url), "utf8");
  assert.match(field, /<label htmlFor=\{id\} className=\{quiet \? "sr-only" : "rw-lbl"\}>\{label\}<\/label>/, "rw/field.tsx: the words are not the input's label");
});

// docs/newdesign4 screen 85: «How far» offers every circle a table may take (openapi area_radius but 100 m) and the chosen one
// goes to POST /tables; a circle added to the list without a chip, or a chip the body ignores, fails here.
test("screen 85: every far chip is a table circle and the chosen circle is the body's", () => {
  const src = readFileSync(new URL("./NewTable.tsx", import.meta.url), "utf8");
  const far = /const FAR = \[([^\]]*)\] as const;/.exec(src)?.[1].split(",").map((n) => Number(n.trim())) ?? [];
  assert.match(src, /testid="new-table-far" value=\{far\} onPick=\{\(r\) => setFar\(r as Radius\)\} choices=\{FAR\.map\(\(r\) => \(\{ value: r, label: radiusText\(r\), testid: `new-table-far-\$\{r\}` \}\)\)\}/, "NewTable.tsx: the far chips are not the FAR circles");
  assert.deepEqual(far, [300, 1000, 3000, 10000], "NewTable.tsx: FAR is not the node's table circles");
  assert.match(src, /tableBody\(w\.draft, place, far, openFor\)/, "NewTable.tsx: the chosen circle does not reach POST /tables");
});

// screen 85 «Open for» (owner 12.11.2026 «Срок на узле», relay db/097): the four chips are the node's open_for minutes
// and the chosen one goes to POST /tables; a chip the node refuses, or one the body ignores, fails here.
test("screen 85: every «Open for» chip is a time the node takes, and the chosen one is the body's open_for", () => {
  const src = readFileSync(new URL("./NewTable.tsx", import.meta.url), "utf8");
  const mins = /const FOR = \[([^\]]*)\] as const;/.exec(src)?.[1].split(",").map((n) => Number(n.trim())) ?? [];
  const node = readFileSync(new URL("../../../../relay/node/src/lib/table_sweeper.ts", import.meta.url), "utf8");
  const taken = /OPEN_FOR = \[([^\]]*)\] as const/.exec(node)?.[1].split(",").map((n) => Number(n.trim())) ?? [];
  assert.deepEqual(mins, taken, "NewTable.tsx: FOR is not the node's OPEN_FOR");
  assert.match(src, /testid="new-table-for" value=\{openFor\} onPick=\{setOpenFor\} choices=\{FOR\.map\(\(m\) => \(\{ value: m, label: forText\(m\), testid: `new-table-for-\$\{m\}` \}\)\)\}/, "NewTable.tsx: the «Open for» chips are not FOR");
  assert.deepEqual(tableBody({ game: GAMES[0].id, set: GAMES[0].sets[0], seats: GAMES[0].seats[0], name: "" } as never, { lat: 1, lon: 2 }, 1000, 120)?.open_for, 120, "tableBody drops open_for");
});

// redesign tables.html tables-mine: one's own table is a lit card that says whether the game is on or a neighbour is waited for, with its
// seats as dots; a card with no way to open the table, or one word for both, fails here.
test("the person's tables say «playing» or «waiting», show their seats, and each opens its table", () => {
  const src = readFileSync(new URL("./Tables.tsx", import.meta.url), "utf8");
  assert.match(src, /own\.map\(\(card, i\) => <OwnTable key=\{card\.id\} card=\{card\} [^\n]*onOpen=\{onTable && \(\(\) => onTable\(card\.id\)\)\}/, "Tables.tsx: an own card does not open its table");
  const own = src.slice(src.indexOf("function OwnTable("), src.indexOf("function TableAside("));
  assert.match(own, /<li data-testid="table-mine" data-id=\{card\.id\}>\s*<button type="button" className="rw-card [^>]*data-on=""[^>]*onClick=\{onOpen\}/, "Tables.tsx: an own card has no table-mine li with its id, or cannot be pressed");
  assert.match(own, /data-testid="table-open">/, "Tables.tsx: the card is not the table-open the crowd and a reader press");
  assert.match(own, /say\(c\.seated >= c\.seats \? "app\.tables\.playing" : "app\.table\.wait_title"\)/, "Tables.tsx: a full own table and a waiting one say the same");
  assert.match(own, /<Dots seated=\{c\.seated\} seats=\{c\.seats\} watching=\{c\.watching\} \/>/, "Tables.tsx: an own card has no seat dots");
});

// redesign tables.html .tt: one card for every table nearby; it says sit while a seat is free, watch on a full table, join beside a
// neighbour's puzzle. One word for all, or a word that is not drawn, fails here.
test("the nearby card says sit, watch on a full table, join beside a puzzle", () => {
  const src = readFileSync(new URL("./table-row.tsx", import.meta.url), "utf8");
  assert.match(src, /const act = solo \? say\("app\.tables\.join"\) : c\.seated >= c\.seats \? say\("app\.tables\.watch"\) : say\("app\.tables\.sit"\);/, "table-row.tsx: the card's word does not follow its seats");
  assert.match(src, /<span className="rw-tables-act">\{act\}<\/span>/, "table-row.tsx: the card does not say what a press does");
  assert.match(src, /const line = solo\s*\? \(far \? `\$\{say\(far\.key, \{ n: far\.n \}\)\} · \$\{say\("app\.tables\.solo_line"\)\}` : say\("app\.tables\.solo_line"\)\)/, "table-row.tsx: the solo card lacks «plays a puzzle, join?»");
  assert.match(src, /<b>\{title\}<\/b><small>\{line\}<\/small>/, "table-row.tsx: the card's line is not drawn");
});

// tables-mine.html: the person's own tables have the switch and no game strip; their last tile sets up a new table.
// newdesign4 screen 80 (owner 26.10: the new archive outranks the old sheets): the list ends with the last table, a new table is the head's «+»
test("tables-mine: the game strip is drawn only off the mine tab, the mine list has no add tile, the head's + opens the wizard", () => {
  const src = readFileSync(new URL("./Tables.tsx", import.meta.url), "utf8");
  assert.match(src, /\{!showMine && GAMES\.map\(/, "Tables.tsx: the game chips are not left out on the mine tab");
  const grid = /data-testid="tables-mine">([\s\S]*?)<\/ul>/.exec(src)?.[1] ?? "";
  assert.doesNotMatch(grid, /mine-add/, "Tables.tsx: the mine list carries the old sheets' add tile, screen 80 has none");
  assert.match(src, /<Round icon="plus" [^\n]*onClick=\{\(\) => onNewTable\(\)\} data-testid="new-table"/, "Tables.tsx: nothing on the list opens the wizard");
});

// redesign tables.html .tl: the tables nearby are one column on a phone, three from the tablet; the seat count comes from the card.
test("the tables nearby are one column on a phone and three from the tablet, the dots are the card's seats", () => {
  const row = readFileSync(new URL("./table-row.tsx", import.meta.url), "utf8");
  const list = readFileSync(new URL("./Tables.tsx", import.meta.url), "utf8");
  const css = readFileSync(new URL("../rw-tables.css", import.meta.url), "utf8");
  assert.match(list, /<ul className="rw-tables-cards" data-testid="tables"/, "Tables.tsx: the tables nearby are not the sheet's list");
  assert.match(row, /const c = tableCounts\(card as TableCard\);[\s\S]*<Dots seated=\{c\.seated\} seats=\{c\.seats\} watching=\{c\.watching\} \/>/, "table-row.tsx: the dots are not the card's seats");
  const [phone, tablet] = [css.slice(0, css.indexOf("@media")), css.slice(css.indexOf("@media"), css.indexOf("/* ── a seat"))];
  assert.match(phone, /\.rw-tables-cards, \.rw-tables-near \{ display: flex; flex-direction: column;/, "rw-tables.css: the tables nearby left the phone's single column");
  assert.match(tablet, /\.rw-tables-cards \{ [^}]*grid-template-columns: repeat\(3, /, "rw-tables.css: the tables nearby are not three in a row from the tablet");
});

// A table whose player plays alone is marked on the list's own card, and a named table keeps its game in the line.
test("the table's card loses neither the solo mark nor a named table's game", () => {
  const row = readFileSync(new URL("./table-row.tsx", import.meta.url), "utf8");
  const list = readFileSync(new URL("./Tables.tsx", import.meta.url), "utf8");
  assert.match(row, /<li data-testid=\{testid\} data-id=\{id\} data-solo=\{solo \|\| undefined\}>/, "table-row.tsx: the solo card lost its mark");
  assert.match(row, /const solo = !!card\.solo;/, "table-row.tsx: the mark is not the card's");
  assert.match(list, /meta=\{lineOf\(card\)\.meta\} testid="table-card"/, "Tables.tsx: a named table's row no longer says its game");
});

// Shot 02.11: the game's face in the archive's row fell to the icons' 1em; screen 79 draws it 26 px, and no panel round the rows.
test("the table row's face keeps the archive's size", () => {
  const css = readFileSync(new URL("../../../tokens/kit.css", import.meta.url), "utf8");
  assert.match(css, /\[data-testid="table-open"\] \.nd-icon \{ width: 26p[x]/, "kit.css: the row's game face left screen 79's size");
});

// The redesign's frame: the place said, «New table» at its right, the strip under it; the old hand-made ones must not return.
test("the tables are a tab screen of the frame, with the place and «new table» in the head", () => {
  const src = readFileSync(new URL("./Tables.tsx", import.meta.url), "utf8");
  assert.match(src, /<RwScreen name="tables" title=\{title\} tab="tables" onTab=\{onTab\} aside=\{aside\}/,"Tables.tsx: not a tab screen of the frame");
  assert.doesNotMatch(src, /<TabBar|<Rail/, "Tables.tsx: a second menu stands beside the frame's");
  assert.match(src, /<Top>[\s\S]*data-testid="tables-where">\{place\.chosen \? place\.name[\s\S]*data-testid="new-table"[\s\S]*<\/Top>/, "Tables.tsx: the head lost the place or «new table»");
  assert.doesNotMatch(src, /className="k-seg"|className="k-tb-games"/, "Tables.tsx: the hand-made switch or game strip is back");
});

test("«Mine» has no game chips, so pressing it clears the game filter: no own table is hidden with no reason shown", () => {
  const screen = readFileSync(new URL("./Tables.tsx", import.meta.url), "utf8");
  assert.match(screen, /\{!showMine && GAMES\.map\(/, "the chips are hidden on Mine");
  assert.match(screen, /\{mine\.length > 0 && <Chip on=\{tab === "mine"\} onClick=\{\(\) => \{ setTab\("mine"\); setFilter\(null\); \}\}/, "the filter would keep narrowing own tables");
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

test("T-090: the lists of the tables stand at the edge of their column, a wrapped card is not cut, nobody watching is not said", () => {
  const css = readFileSync(new URL("../rw-tables.css", import.meta.url), "utf8"), row = readFileSync(new URL("./table-row.tsx", import.meta.url), "utf8");
  assert.match(css, /\.rw-tables-cards, \.rw-tables-own, \.rw-tables-near, \.rw-tables-lines \{ margin: 0; padding: 0; \}/, "the browser's own indent of a list moves the cards");
  assert.match(css, /grid-auto-rows: minmax\(10rem, auto\)/, "a card of two lines is cut at 1440");
  assert.match(row, /watching > 0 \? sayCount\("app\.tables\.watching", watching\) : null/, "«0 watching» is said again");
});
