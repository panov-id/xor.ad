// The table frame's rules (table-logic.ts). scripts/run-app-unit-tests.sh, node:test.
import assert from "node:assert/strict";
import { fleetGrid, randomFleet } from "./sea-place.ts";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import type { TableView } from "../../../../depth/core/tables.ts";
import { STICKER_IDS } from "../../../../depth/core/sticker.ts";
import { laidOut, zoomable, zoomFrame,goneOf, passedOf, pausedOf, watchLine, guestAway, nearbyCount, freeSeats, overTitle, lastMinute, canApply, canNudge, conStep, diceOf, footInput, menuTiles, sureStill, movesIn, diceStep, dominoView, dotsLayout, facePair, firstAction, footOf, overBanner, fourColumns, hangmanView, keyRows, pipsOf, reversiCells, squares, tapSquare, meLine, MOVE_SECONDS, moveRing, STICKER_CHIPS, tableTitle, talkLines, sideOf, sidesOf, menAt, nodePoint, bgLayout, theirMove, heldWords, waitLine, tableLink, inviteText } from "./table-logic.ts";

const NOW = 1_800_000_000_000;
const view = (over: Partial<TableView> = {}, board: Partial<NonNullable<TableView["board"]>> | null = {}): TableView => ({
  id: "t", class: "grid", set: "four", seat: 1, is_playing: true, playing: 2, watching: 1, like_count: 0, lines: [],
  seats: [{ seat: 1, name: "Alex", role: "playing" }, { seat: 2, name: "Nino", role: "playing" }, { seat: 3, name: "Dato", role: "watching" }],
  board: board === null ? null : { seq: 4, state: {}, turn: 1, score: {}, expires_at: NOW / 1000 + 100, pending: null, ...board },
  ...over,
});

test("the ring: whole minutes of the move left, rounded up, as a share of five; none without a clock", () => {
  assert.equal(MOVE_SECONDS, 300);
  assert.deepEqual(moveRing(view({}, { expires_at: NOW / 1000 + 100 }), NOW), { minutes: 2, share: 100 / 300 });
  assert.equal(moveRing(view({}, { expires_at: NOW / 1000 + 1 }), NOW)?.minutes, 1, "a second left is a minute");
  assert.equal(moveRing(view({}, { expires_at: NOW / 1000 + 900 }), NOW)?.share, 1, "never more than the five");
  assert.equal(moveRing(view({}, { expires_at: null }), NOW), null);
  assert.equal(moveRing(view({}, null), NOW), null);
  assert.equal(moveRing(view({}, { over: true }), NOW), null);
});
test("the title: the game, then the table's own name", () => {
  assert.equal(tableTitle("Four in a row", "Evening at the yard"), "Four in a row · Evening at the yard");
  assert.equal(tableTitle("Dots"), "Dots");
});
test("the faces: mine left, the one whose turn right; a watcher sees the first player left; watchers never", () => {
  assert.deepEqual([facePair(view()).left?.name, facePair(view()).right?.name], ["Alex", "Nino"]);
  const three = view({ seats: [...view().seats, { seat: 4, name: "Ana", role: "playing" }] }, { turn: 4 });
  assert.equal(facePair(three).right?.name, "Ana", "the one whose turn it is, not the next seat");
  const watching = view({ is_playing: false, seat: 3 });
  assert.deepEqual([facePair(watching).left?.name, facePair(watching).right?.name], ["Alex", "Nino"]);
});
test("my line: your move, their move by name, before a game, over; a watcher is told no «you»", () => {
  assert.deepEqual(meLine(view()), { who: "you", state: "your-move" });
  assert.deepEqual(meLine(view({}, { turn: 2 })), { who: "you", state: "their-move", name: "Nino" });
  assert.equal(meLine(view({}, { turn: null })).state, "not-started");
  assert.equal(meLine(view({}, null)).state, "not-started");
  assert.equal(meLine(view({}, { over: true })).state, "over");
  assert.deepEqual(meLine(view({ is_playing: false, seat: 3 })), { who: "name", name: "Alex", state: "watching" });
});
test("the foot: begin while nothing runs, say during a game, the like for a watcher", () => {
  assert.equal(firstAction(view({}, { turn: null })), "start");
  assert.equal(firstAction(view({}, { turn: null, pending: { kind: "rematch", id: "p" } })), "like", "a proposal pending: not begin again");
  assert.equal(firstAction(view()), "say");
  assert.equal(firstAction(view({ is_playing: false, seat: 3 })), "like");
  assert.equal(firstAction(view({}, { over: true })), "start", "after an end: again");
});

test("four in a row: columns a..g, top row first; a column with its top taken takes no piece; mine is my seat's", () => {
  const cells: Record<string, { seat: number; piece: string }> = { d1: { seat: 1, piece: "O" }, d2: { seat: 2, piece: "O" } };
  for (let r = 1; r <= 6; r++) cells[`g${r}`] = { seat: r % 2 ? 1 : 2, piece: "O" };
  const cols = fourColumns({ cells, rules: "four" }, 1);
  assert.deepEqual(cols.map((c) => c.column).join(""), "abcdefg");
  assert.deepEqual(cols[3].cells, ["free", "free", "free", "free", "theirs", "mine"], "row 6 on top, row 1 at the bottom");
  assert.equal(cols[3].open, true);
  assert.equal(cols[6].open, false, "a full column");
  assert.deepEqual(fourColumns({ cells, rules: "four" }, 2)[3].cells.slice(4), ["mine", "theirs"], "seen from the other seat");
});

test("the sticker chips: hi, coffee, deal first as the sheets; the whole catalogue, each once", () => {
  assert.deepEqual(STICKER_CHIPS.slice(0, 3), ["hi", "coffee", "deal"]);
  assert.deepEqual([...STICKER_CHIPS].sort(), [...STICKER_IDS].sort());
});

test("dots: every edge of an n×n field once, taken as the node says; a closed box is mine by my seat", () => {
  const l = dotsLayout({ n: 4, edges: ["h:4:0", "v:0:4"], boxes: { "1:1": 1, "3:3": 2 } }, 1);
  assert.equal(l.edges.length, 2 * 4 * 5, "40 edges on a 4×4 field");
  assert.equal(new Set(l.edges.map((e) => e.id)).size, 40);
  assert.deepEqual(l.edges.filter((e) => e.taken).map((e) => e.id).sort(), ["h:4:0", "v:0:4"]);
  assert.deepEqual(l.edges.find((e) => e.id === "v:0:4"), { id: "v:0:4", dir: "v", r: 0, c: 4, taken: true });
  assert.deepEqual(l.boxes, [{ r: 1, c: 1, stand: "mine" }, { r: 3, c: 3, stand: "theirs" }]);
});

test("hangman keys: English as QWERTY (three rows), another alphabet ten to a row in its order, none given is English", () => {
  assert.deepEqual(keyRows([..."abcdefghijklmnopqrstuvwxyz"]).map((r) => r.join("")), ["qwertyuiop", "asdfghjkl", "zxcvbnm"]);
  assert.deepEqual(keyRows(null).map((r) => r.length), [10, 9, 7]);
  const ru = [..."абвгдеёжзийклмнопрстуфхцчшщъыьэюя"];
  assert.deepEqual(keyRows(ru).map((r) => r.length), [10, 10, 10, 3]);
  assert.equal(keyRows(ru).flat().join(""), ru.join(""), "every letter once, in order");
});
test("hangman: the guesser in turn guesses, the setter in turn sets; the mask's _ is a hidden slot; tried letters are used", () => {
  const w = { setter: 2, alphabet: null, word: null, mask: "ka__e", guessed: ["k", "a", "e", "q"], misses: 1 };
  const g = hangmanView(w, 1, true);
  assert.equal(g.mode, "guess");
  assert.deepEqual(g.slots, ["k", "a", null, null, "e"]);
  assert.deepEqual(g.rows[0].filter((k) => k.used).map((k) => k.letter), ["q", "e"]);
  assert.equal(hangmanView(w, 1, false).mode, "wait");
  assert.equal(hangmanView(w, 2, true).mode, "wait", "the setter never guesses their own word, even in turn");
  assert.equal(hangmanView({ ...w, mask: null }, 2, true).mode, "set", "no word yet: the setter in turn sets it");
  assert.equal(hangmanView({ ...w, mask: null }, 1, true).mode, "wait");
  assert.deepEqual(hangmanView({ ...w, word: "kalle" }, 2, false).slots, ["k", "a", "l", "l", "e"], "the setter sees the word whole");
});

test("reversi: 64 cells, rank 8 first; a legal cell is one that turns a piece of theirs, as the node's rule", () => {
  // the opening: mine on d5, e4; theirs on d4, e5 (relay newReversi with me low)
  const open = { cells: { d5: { seat: 1, piece: "O" }, e4: { seat: 1, piece: "O" }, d4: { seat: 2, piece: "O" }, e5: { seat: 2, piece: "O" } }, rules: "reversi" };
  const cells = reversiCells(open, 1);
  assert.equal(cells.length, 64);
  assert.deepEqual([cells[0].id, cells[63].id], ["a8", "h1"]);
  assert.deepEqual(cells.filter((c) => c.legal).map((c) => c.id).sort(), ["c4", "d3", "e6", "f5"], "the four opening moves of the first seat");
  assert.equal(cells.find((c) => c.id === "d5")?.stand, "mine");
  assert.equal(cells.find((c) => c.id === "d4")?.legal, false, "a taken cell is never a move");
  // a run of theirs that reaches the edge without mine behind it turns nothing
  const edge = { cells: { a1: { seat: 2, piece: "O" }, b1: { seat: 2, piece: "O" } }, rules: "reversi" };
  assert.equal(reversiCells(edge, 1).find((c) => c.id === "c1")?.legal, false);
});

test("checkers and chess squares: 64, tinted where the men stand (a1, b8 — the node's start), a chess letter, none for a pawn or a man", () => {
  const g = { cells: { a8: { seat: 2, piece: "R" }, b7: { seat: 2, piece: "P" }, d4: { seat: 1, piece: "M" } } };
  const sq = squares(g, 1);
  assert.equal(sq.length, 64);
  assert.deepEqual([sq[0].id, sq[0].tint, sq[1].id, sq[1].tint], ["a8", false, "b8", true]);
  assert.equal(sq.find((s) => s.id === "a1")?.tint, true, "a1 is where the node sets the first man");
  assert.equal(sq.filter((s) => s.tint).length, 32);
  assert.deepEqual(["a8", "b7", "d4"].map((id) => sq.find((s) => s.id === id)?.letter), ["R", "", ""]);
  assert.equal(sq.find((s) => s.id === "d4")?.stand, "mine");
});
test("a tap: my piece picks it (twice drops it); picked, a square not mine is the move; mine again picks that one", () => {
  const g = { cells: { d4: { seat: 1, piece: "M" }, c3: { seat: 1, piece: "M" }, e5: { seat: 2, piece: "M" } } };
  assert.deepEqual(tapSquare(g, 1, null, "d4"), { picked: "d4" });
  assert.deepEqual(tapSquare(g, 1, "d4", "d4"), { picked: null });
  assert.deepEqual(tapSquare(g, 1, "d4", "c3"), { picked: "c3" }, "another of mine: picks that one, no move");
  assert.deepEqual(tapSquare(g, 1, "d4", "e5"), { picked: null, move: { from: "d4", to: "e5" } }, "onto theirs: the move (a take)");
  assert.deepEqual(tapSquare(g, 1, "d4", "d5"), { picked: null, move: { from: "d4", to: "d5" } });
  assert.deepEqual(tapSquare(g, 1, null, "e5"), { picked: null }, "nothing picked: theirs does nothing");
});

test("dice: pips as dice are drawn (5 the corners and the middle, 6 two columns); my turn rolls, then says the move is made", () => {
  assert.deepEqual(pipsOf(5), [0, 2, 4, 6, 8]);
  assert.deepEqual(pipsOf(6), [0, 2, 3, 5, 6, 8]);
  assert.deepEqual([1, 2, 3, 4, 5, 6].map((f) => pipsOf(f).length), [1, 2, 3, 4, 5, 6]);
  assert.equal(diceStep({ rolled: null, claim: null }, true), "roll");
  assert.equal(diceStep({ rolled: [5, 3], claim: null }, true), "moved");
  assert.equal(diceStep({ rolled: [5, 3], claim: null }, false), null);
  assert.deepEqual(diceOf({ dice: { rolled: [5, 3], claim: null } })?.rolled, [5, 3]);
  assert.equal(diceOf({ grid: {} }), null);
});

test("dominoes: the line's doubles stand; a bone of mine fits the end a half matches (the node's rule); draw only when none fits", () => {
  const f = { hands: { "1": ["0:6", "4:5", "2:3"], "2": { count: 5 } }, boneyard: { count: 4 }, line: ["6:6", "6:3", "3:1", "1:5", "5:5"] };
  const v = dominoView(f, 1);
  assert.deepEqual(v.line.map((l) => l.double), [true, false, false, false, true]);
  assert.deepEqual(v.hand.map((h) => [h.bone, h.ends.join("+")]), [["0:6", "left"], ["4:5", "right"], ["2:3", ""]]);
  assert.equal(v.draw, false, "a bone fits: no draw");
  assert.equal(dominoView({ ...f, hands: { "1": ["2:3"] } }, 1).draw, true, "none fits and the boneyard has bones");
  assert.equal(dominoView({ ...f, hands: { "1": ["2:3"] }, boneyard: { count: 0 } }, 1).draw, false, "an empty boneyard: no draw");
  assert.deepEqual(dominoView({ ...f, line: [] }, 1).hand[0].ends, ["right"], "the first bone goes anywhere");
  assert.deepEqual(dominoView({ ...f, line: ["5:3", "3:5"] }, 1).hand[1].ends, ["left", "right"], "both ends open on a 5");
  assert.deepEqual(dominoView(f, 2).hand, [], "another's hand is only a count");
});

test("the con: in turn, claim the game; the other's claim, agree to it; mine stands waiting; not where the node keeps the rules", () => {
  const grid = (claim: number | null, rules?: string) => ({ grid: { cells: {}, claim, ...(rules ? { rules } : {}) } });
  assert.deepEqual(conStep(grid(null), 1, true), { offer: "claim", waiting: false });
  assert.deepEqual(conStep(grid(null), 1, false), { offer: null, waiting: false }, "out of turn nothing");
  assert.deepEqual(conStep(grid(2), 1, true), { offer: "agree", waiting: false });
  assert.deepEqual(conStep(grid(1), 1, false), { offer: null, waiting: true }, "my claim waits for theirs");
  assert.deepEqual(conStep(grid(null, "reversi"), 1, true), { offer: null, waiting: false }, "reversi's end is the node's");
  assert.deepEqual(conStep({ dice: { rolled: null, claim: null } }, 1, true).offer, "claim", "backgammon too");
  assert.deepEqual(conStep({ dots: { n: 4 } }, 1, true).offer, null);
});

test("a board in a talk takes a move only in my turn", () => {
  const go = () => "moved";
  assert.equal(movesIn("mine", go), go);
  assert.equal(movesIn("theirs", go), undefined);
  assert.equal(movesIn("over", go), undefined);
});

test("a watcher may apply while no round is under way, once; a player never (§6.1, the web's «apply»)", () => {
  const watcher = { seat: 3, is_playing: false };
  assert.equal(canApply(view(watcher, null)), "apply", "a watcher at a table with no round has nothing to press");
  assert.equal(canApply(view(watcher, { over: true })), "apply", "after a round the watcher cannot ask into the next");
  assert.equal(canApply(view(watcher, { turn: 1 })), null, "an application offered during a round");
  assert.equal(canApply(view({ ...watcher, lines: [{ id: "l", seat: 3, kind: "application", text: "возьмите", created_at: 1 }] }, null)), "applied");
  assert.equal(canApply(view({}, null)), null, "a player offered an application");
});

// T-090.7: a watcher before the first round saw an empty card: the node's board is there, but blank (relay/node/src/lib/tables.ts emptyState).
test("laidOut: a blank board before the first round shows the game's picture; a running and a finished round show the board", () => {
  const blank = { order: [], moves: [], passes: {} };
  assert.equal(laidOut(null), false, "no board");
  assert.equal(laidOut(view({}, { state: blank, turn: null }).board), false, "the node's blank taken for a laid out board");
  assert.equal(laidOut(view({}, { state: { ...blank, order: [1] }, turn: null, over: true }).board), false, "a round ended with one player has nothing laid out");
  // the part of the state each of the twelve games is kept in (boardFor)
  const parts = { dots: "dots", checkers: "grid", chess: "grid", reversi: "grid", four: "grid", battleship: "sea", durak: "deck", poker: "poker", hangman: "word", backgammon: "dice", dominoes: "free", chapayev: "physics" };
  for (const [game, part] of Object.entries(parts)) {
    const state = { ...blank, order: [1, 2], [part]: {} };
    assert.equal(laidOut(view({}, { state, turn: 1 }).board), true, `${game}: a running round lost its board`);
    assert.equal(laidOut(view({}, { state, turn: null, over: true }).board), true, `${game}: a finished round lost its board`);
  }
  const screen = readFileSync(new URL("./Table.tsx", import.meta.url), "utf8");
  assert.match(screen, /\{laidOut\(board\) \|\| !game \? \(\s*<div className="chg-board"[\s\S]{0,400}?\) : <BoardArt game=\{game\.id\} \/>\}/, "Table.tsx: the board's place does not ask laidOut, or has no picture");
});

// Review 26.10: a double press on «apply» sent two applications, the second answered 409 and the person read «failed».
test("the watcher's «apply» is shut while its application is on the way", () => {
  const screen = readFileSync(new URL("./Table.tsx", import.meta.url), "utf8");
  assert.match(screen, /<Button icon="plus" wait=\{applying\} [^\n]*onClick=\{\(\) => \{ setApplying\(true\);[^\n]*finally\(\(\) => setApplying\(false\)\); \}\} data-testid="apply">/, "«apply» can be pressed twice");
  const button = readFileSync(new URL("../../rw/buttons.tsx", import.meta.url), "utf8");
  assert.match(button, /const held = wait \|\| off;[\s\S]*?if \(held\) e\.preventDefault\(\); else onClick\?\.\(e\);/, "rw/buttons.tsx: a waiting button still takes the press");
});

// Design 25.10 B5 «your turn»: only a player waiting on another player's move sees «nudge» (protocol §4.6).
test("«nudge» shows only to a player waiting on someone else's move", () => {
  assert.equal(canNudge(view({}, { turn: 2 })), true, "a player waiting on the other's move cannot nudge");
  assert.equal(canNudge(view({}, { turn: 1 })), false, "a player is offered to nudge themself");
  assert.equal(canNudge(view({ is_playing: false, seat: 3 }, { turn: 2 })), false, "a watcher is offered to nudge");
  assert.equal(canNudge(view({}, { turn: 2, over: true })), false, "a finished round offers a nudge");
  assert.equal(canNudge(view({}, { turn: null })), false, "a round not started offers a nudge");
  assert.equal(canNudge(view({}, null)), false, "a table with no board offers a nudge");
  assert.equal(canNudge(view({ seats: [{ seat: 1, name: "Alex", role: "playing" }] }, { turn: 2 })), false, "a nudge is offered to an empty seat");
});

// The foot (owner 27.10.2026, «Прототип + ввод»): the players' input row with its round send button above the state's actions.
// The redesign keeps it in two places: the foot below 1440, the panel «at the table» at 1440 (tables.html hall-guest: what the phone keeps in sheets).
test("the input row with its send button sits under the stickers: in the foot below 1440, in the panel at 1440", () => {
  const src = readFileSync(new URL("./Table.tsx", import.meta.url), "utf8");
  assert.match(src, /\{strip && stickers\}\s*\{!puzzle && !board && !desk && footInput\(view\) && lineForm\("line-input", "line-send"\)\}/, "Table.tsx: the foot's input row is not under the sticker strip, not gated by footInput, or stands under a board below desk");
  assert.match(src, /const hall = !desk \? null : quiet \?/, "Table.tsx: the panel is not the desk's alone, a phone has two input rows");
  assert.match(src, /\{view\.is_playing && footInput\(view\) && <>\{stickers\}\{lineForm\("line-input", "line-send"\)\}<\/>\}/, "Table.tsx: the input row left the desk, or is not under the stickers there");
  // xor.ad#0002: the set is read from the archive, so a new turn sheet with an input row fails here
  const raw = new URL("../../nd4/raw/", import.meta.url);
  const turns = readdirSync(raw).filter((f) => /-turn-(phone|tablet)\.gen\.tsx$/.test(f));
  assert.ok(turns.length >= 24, `only ${turns.length} turn sheets at phone and tablet`);
  const typed = turns.filter((f) => /<input|placeholder=|>Message /.test(readFileSync(new URL(f, raw), "utf8")));
  assert.deepEqual(typed, [], `archive turn sheets with an input row: ${typed.join(", ")}`);
  const laptop = readdirSync(raw).filter((f) => /-turn-laptop\.gen\.tsx$/.test(f));
  const mute = laptop.filter((f) => !/>Message /.test(readFileSync(new URL(f, raw), "utf8")));
  assert.ok(laptop.length >= 12 && mute.length === 0, `laptop turn sheets without «Message …»: ${mute.join(", ")}`);
  assert.match(src, /const lineForm = [^\n]*\(\s*<form [^\n]*onSubmit=\{sayLine\}>\s*<div className="rw-fld rw-grow"><input value=\{said\}[^\n]*data-testid=\{field\} \/><\/div>\s*<Round type="submit" icon="send"[^\n]*data-testid=\{go\} \/>/, "Table.tsx: the input row lost its field, its send button, or says nothing on Enter");
});

// Sheets 173 checkers-turn (phone, tablet, laptop) and 86 help-game draw no sticker strip under a running game.
test("the plain foot drops the sticker strip while a round runs, and beside a game's own turn buttons (sheets 173, 86)", () => {
  const src = readFileSync(new URL("./Table.tsx", import.meta.url), "utf8");
  assert.match(src, /const runs = !!board && !ended;\s*const strip = foot === "stickers" && !desk && !runs && !slotActs;/, "Table.tsx: the plain foot shows the sticker strip under a running game (sheets 173, 86 have none)");
  assert.match(src, /const look = \(\) => setSlotActs\(slot\.childElementCount > 0\);/, "Table.tsx: the foot does not see that a game put its buttons there");
  const foot = src.slice(src.indexOf('data-testid="foot-game"'));
  assert.deepEqual(foot.match(/\{[^{}\n]*\bstickers\}/g), ["{strip && stickers}"], "Table.tsx: the foot draws the strip past its rule");
});

// The end of a round is two archive screens (SCREENS_spec.md:653): <game>-over, then <game>-summary on a tap on the banner.
test("the round's end: the banner alone on -over, a tap on it opens -summary with the rows", () => {
  const src = readFileSync(new URL("./Table.tsx", import.meta.url), "utf8");
  assert.match(src, /\{banner && \(\s*<button type="button" className="rw-card rw-tables-over"[^\n]*onClick=\{\(\) => setSummary\(true\)\} disabled=\{summary \|\| !view\.is_playing\}[^\n]*data-testid="over-open">\s*<span [^\n]*role="status" data-testid="over-banner">/, "Table.tsx: the over banner does not open the summary");
  const rows = /\{banner && summary && view\.is_playing && <>([\s\S]*?)<\/>\}/.exec(src)?.[1] ?? "";
  for (const id of ["rematch", "talk", "tables"]) {
    assert.ok(rows.includes(`data-testid="over-${id}"`) && src.split(`"over-${id}"`).length === 2, `Table.tsx: the «${id}» row shows on -over, not only on -summary`);
  }
  assert.match(src, /data-testid="table-board"/, "no board panel");
  { const card = src.indexOf('data-testid="over-open"'), panel = src.indexOf('data-testid="table-board"');
    assert.ok(card > 0 && card < panel, "Table.tsx: the -over card sits inside the board panel, not between the seats and the board (sheet 174)"); }
  // ad-summary sits on the summary (SCREENS_spec.md:677); ad-game-lost stays on the round's end (:691)
  assert.match(src, /\{banner && summary && view\.is_playing && banner\.title\.key !== "app\.table\.won_by" && <AdBoxScreen ad=\{adFor\("after-game"\)\}/, "Table.tsx: the after-game ad shows on -over, not only on -summary");
  assert.match(src, /const ended = !!board\?\.over;/, "Table.tsx: the round's end is not the node's");
  assert.match(src, /return page\(ended \? \(summary \? "summary" : "over"\)/, "Table.tsx: the table does not name its -summary step");
  assert.match(src, /const page = \(step: [\s\S]{0,300}data-nd4-step=\{step\}>/, "Table.tsx: the step does not reach the screen");
});

// The prototype's feet: *-wait «Stand · Start», *-over «Stand · Another round», a proposal, the con, a watcher, else stickers.
// Every member of Foot is read from table-logic.ts and must be both returned by footOf and drawn in Table.tsx.
test("footOf picks the prototype's foot for each state, and Table.tsx draws every foot", () => {
  const base = { proposed: false, first: "say" as const, con: false, apply: false };
  assert.equal(footOf({ ...base, proposed: true, first: "start" }), "ask", "a proposal to answer comes before the start");
  assert.equal(footOf({ ...base, first: "start" }), "start", "*-wait / *-over: Stand · Start");
  assert.equal(footOf({ ...base, con: true }), "con", "the con by agreement");
  assert.equal(footOf({ ...base, first: "like", apply: true }), "apply", "a watcher's application");
  assert.equal(footOf(base), "stickers", "the turn with nothing to agree: the sticker strip");
  const logic = readFileSync(new URL("./table-logic.ts", import.meta.url), "utf8");
  const members = [...(/export type Foot = ([^;]+);/.exec(logic)?.[1] ?? "").matchAll(/"(\w+)"/g)].map((m) => m[1]);
  assert.equal(members.length, 5, "Foot: expected 5 members");
  const screen = readFileSync(new URL("./Table.tsx", import.meta.url), "utf8");
  for (const m of members.filter((x) => x !== "stickers")) assert.match(screen, new RegExp(`foot === "${m}"`), `Table.tsx draws no foot for «${m}»`);
  assert.match(screen, /data-testid="foot-stand"/, "Table.tsx: the start foot lost its Stand button");
});

// The *-turn sheets put each game's own turn buttons in the foot (owner 27.10.2026, «Прототип + ввод»): roll / moved
// (tavli-turn), «Fleet ready» (battleship-place), ends and the pile (domino-turn), take / transfer / done (durak-turn), the bets (poker-turn). The boards
// portal them through <InFoot> (foot-slot.tsx) into the slot Table.tsx keeps in the foot; read from the boards' sources.
test("every game turn button sits in <InFoot>, and the table foot keeps the slot", () => {
  const files = ["boards.tsx", "boards-deck.tsx", "boards-poker.tsx", "boards-sea.tsx"].map((f) => readFileSync(new URL(`./${f}`, import.meta.url), "utf8")).join("\n");
  const inFoot = [...files.matchAll(/<InFoot>([\s\S]*?)<\/InFoot>/g)].map((m) => m[1]).join("\n");
  const want = ["data-testid={step}", "end-left", "end-right", "\"draw\"", "\"take\"", "\"transfer\"", "\"done\"", "poker-fold", "poker-check", "poker-call", "poker-allin", "raise-go", "sea-fleet-go", "word-go"];
  const missing = want.filter((id) => !inFoot.includes(id));
  assert.deepEqual(missing, [], `turn buttons outside the foot: ${missing.join(", ")} (${want.length - missing.length} of ${want.length} in <InFoot>)`);
  const screen = readFileSync(new URL("./Table.tsx", import.meta.url), "utf8");
  assert.match(screen, /<FootSlot\.Provider value=\{slot\}>/, "Table.tsx gives the boards no foot slot");
  assert.match(screen, /<div className="[^"]*\brw-tables-acts" ref=\{setSlot\} data-testid="foot-game" \/>/, "Table.tsx: the foot has no slot for the turn buttons");
  const css = readFileSync(new URL("../rw-tables.css", import.meta.url), "utf8");
  assert.match(css, /\.rw-tables-acts:empty \{ display: none; \}/, "rw-tables.css: the empty slot leaves a gap over the foot");
});

// foot-slot.tsx: with a slot (the table) the buttons portal into the foot; with none (a board in a chat) they stay inline.
// hangman-turn: the keyboard is a tile panel, 8 keys to a row, the rows flattened into one grid.
test("hangman keyboard: 8 tiles to a row, rows flattened", () => {
  const css = readFileSync(new URL("../../../tokens/kit.css", import.meta.url), "utf8");
  assert.match(css, /\.tg-keys\[data-hang\] \{[^}]*grid-template-columns: repeat\(8, minmax\(0, 1fr\)\)/, "kit.css: the hangman keys are not 8 to a row");
  assert.match(css, /\.tg-keys\[data-hang\] \.tg-key-row \{ display: contents; \}/, "kit.css: the key rows still break the grid");
});

// redesign tables.html stand-chat-game (.drops): an arrow over each column, right above the field on its card (they stood in the foot before).
test("four in a row: in my turn a drop arrow over each of the 7 columns, right above the field", () => {
  const src = readFileSync(new URL("./boards.tsx", import.meta.url), "utf8");
  const four = src.slice(src.indexOf("export function FourBoard("), src.indexOf('data-testid="four"'));
  assert.match(four, /\{onMove && \(\s*<div className="rw-tables-drops" [^\n]*>\s*\{cols\.map\(\(c\) => \(\s*<button key=\{c\.column\} type="button" disabled=\{!c\.open\} onClick=\{\(\) => onMove\(\{ column: c\.column \}\)\}\s*aria-label=\{say\("web\.table\.column", \{ col: c\.column \}\)\} data-testid=\{`four-drop-\$\{c\.column\}`\}/, "boards.tsx: no drop arrow per column over the field in my turn, or it drops nothing");
  const css = readFileSync(new URL("../rw-tables.css", import.meta.url), "utf8");
  assert.match(css, /\.rw-tables-drops \{[^}]*grid-template-columns: repeat\(7, minmax\(0, 1fr\)\)/, "rw-tables.css: the arrows are not 7 to a row, over their columns");
});

// chapayev-turn (owner 19.11 «Вернуть ползунок силы», over sheet 223): the foot holds the power bar and the «flick» tile, in <InFoot>; the bar fills by the aim's power.
test("chapayev: power bar and flick tile in the foot", () => {
  const src = readFileSync(new URL("./boards-physics.tsx", import.meta.url), "utf8");
  const inFoot = [...src.matchAll(/<InFoot>([\s\S]*?)<\/InFoot>/g)].map((m) => m[1]).join("\n");
  const missing = ["flick-power", "flick-go"].filter((id) => !inFoot.includes(id));
  assert.deepEqual(missing, [], `chapayev foot misses ${missing.join(", ")} in <InFoot>`);
  const css = readFileSync(new URL("../rw-tables.css", import.meta.url), "utf8");
  assert.match(src, /<span className="rw-tables-power" role="meter"[^>]*>\s*\{Array\.from\(\{ length: FLICK_MAX \}, \(_, i\) => <span key=\{i\} style=\{\{ "--i": i \}/, "boards-physics.tsx: the power is not FLICK_MAX rising steps");
  assert.match(css, /\.rw-tables-power > span \{[^}]*height: calc\([^;]*var\(--i\)/, "rw-tables.css: the power's steps do not rise");
  assert.match(css, /\.rw-tables-power > span\[data-on\] \{ background: var\(--accent\); \}/, "rw-tables.css: a reached power step is not lit");
});

// chapayev-turn: the board is checkered; the cells come row by row, so the strong ones are 16n+2,4,6,8 and 16n+9,11,13,15.
test("chapayev board is checkered", () => {
  const css = readFileSync(new URL("../../../tokens/kit.css", import.meta.url), "utf8");
  const rule = css.match(/\.tg-chapayev > \.tg-pc:is\(([^{]*)\) \{ background: color-mix\(in srgb, var\(--accent\) 22%, transparent\); \}/)?.[1] ?? "";
  const got = [...rule.matchAll(/16n\+(\d+)/g)].map((m) => Number(m[1]));
  assert.deepEqual(got, [2, 4, 6, 8, 9, 11, 13, 15], "kit.css: the chapayev cells are not checkered");
});

// poker-turn has no raise field; «+» (raise-open) opens the poker-bet step: a range slider, «×» and the wide «raise».
test("poker: the raise is its own step behind «+», with a slider", () => {
  const src = readFileSync(new URL("./boards-poker.tsx", import.meta.url), "utf8");
  const turn = src.match(/\{raise === null\s*\?\s*\(([\s\S]*?)\)\s*:\s*\(([\s\S]*?<\/form>)/);
  assert.ok(turn, "boards-poker.tsx: no turn row / bet step switch on raise === null");
  assert.ok(!turn[1].includes("raise-input"), "poker-turn shows the raise field without «+»");
  assert.ok(turn[1].includes('data-testid="raise-open"'), "poker-turn has no «+» to open the bet");
  assert.match(src, /type="range"[^\n]*data-testid="raise-input"/, "poker-bet: the raise is not a slider");
  // poker-bet.svg at 1920: the slider is its own panel above the foot (the under-panel), the ✕ and «raise» stay in the foot
  const foot = /<InFoot>([^]*?)<\/InFoot>/.exec(src)?.[1] ?? "";
  assert.doesNotMatch(foot, /rw-tables-slide|raise-input/, "poker-bet: the slider is still inside the foot");
  assert.match(src, /<Card className="rw-tables-raise" data-testid="raise-panel">\s*(?:\{\/\*[^]*?\*\/\}\s*)?<label className="rw-tables-slide"/, "poker-bet: no slider panel");
  assert.ok(turn[2].includes('data-testid="raise-close"') && turn[2].includes('data-testid="raise-go"'), "poker-bet lost «×» or «raise»");
});

// table-solo-guest: the asking neighbour is a card in place of the players, «×» refuses their seat, the pill starts a round;
// poker-bet keeps «×» a round button as high as the wide one beside it.
test("solo guest card: refuse and start, in place of the players", () => {
  const screen = readFileSync(new URL("./Table.tsx", import.meta.url), "utf8");
  // screen 107: «Not now» and «Play» in place of «×» and the pill
  const card = /const guestCard = guest && \(\s*<Card role="dialog"([\s\S]*?)<\/Card>\s*\);/.exec(screen)?.[1] ?? "";
  assert.match(card, /tables\.refuse\(tableId, guest\.seat,[^\n]*data-testid="guest-refuse"/, "the guest card has no «Not now» refusing the guest's seat");
  assert.match(card, /tables\.propose\(tableId, "rematch"\)[^\n]*data-testid="guest-start"/, "the guest card has no start button");
  assert.match(screen, /\{soloHere && guestCard\}\s*\{!\(soloHere && \(guest \|\| soloOpen\)\) && \(view\.is_playing \|\| !desk\) && seats\}/, "the guest card is not drawn, or the players still show beside it");
  assert.match(screen, /const puzzle = soloHere && soloOpen;/, "the puzzle opens at a table that is not one's own empty one");
  assert.match(screen, /\{puzzle && asks && <div className="rw-tables-dim" inert data-testid="solo-dim"><FootSlot\.Provider value=\{null\}><Solo /, "under the guest card the puzzle is gone, not pale");
  assert.match(screen, /\{!soloHere && \(\s*<div className="k-gp-board rw-tables-place">/, "an empty board shows under the guest card (table-wait: an empty own table draws no board)");
  const css = readFileSync(new URL("../rw-tables.css", import.meta.url), "utf8");
  assert.match(readFileSync(new URL("./boards-poker.tsx", import.meta.url), "utf8"), /<Round className="rw-tables-key" icon="close" [^\n]*data-testid="raise-close"/, "boards-poker.tsx: «×» of the raise is not a round button");
  assert.match(css, /\.rw-tables-key \{ width: 3\.5rem; height: 3\.5rem; \}/, "rw-tables.css: «×» of the raise is lower than the button beside it");
});

// battleship-place (owner 27.10.2026, «Кнопка «случайно»»): every dealt fleet keeps the node's rules — sizes 4,3,3,2,2,2,1,1,1,1,
// straight, on a1..j10, no two ships touching even at a corner; the board has the grid, «shuffle» and no text field.
test("randomFleet deals only fleets the node takes, and the board shows the grid", () => {
  let seed = 7;
  const rand = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
  const xy = (c: string) => ["abcdefghij".indexOf(c[0]), Number(c.slice(1)) - 1];
  for (let n = 0; n < 500; n++) {
    const fleet = randomFleet(rand);
    assert.deepEqual(fleet.map((s) => s.length).sort((a, b) => b - a), [4, 3, 3, 2, 2, 2, 1, 1, 1, 1], "a dealt fleet has the wrong ships");
    const owner = new Map<string, number>();
    fleet.forEach((ship, i) => {
      const p = ship.map(xy);
      assert.ok(p.every(([x, y]) => x >= 0 && x < 10 && y >= 0 && y < 10), `ship ${ship} leaves a1..j10`);
      const line = p.every(([x]) => x === p[0][0]) || p.every(([, y]) => y === p[0][1]);
      assert.ok(line, `ship ${ship} is not straight`);
      ship.forEach((c) => owner.set(c, i));
    });
    for (const [c, i] of owner) {
      const [x, y] = xy(c);
      for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) {
        const o = owner.get(`${"abcdefghij"[x + dx]}${y + dy + 1}`);
        assert.ok(o === undefined || o === i, `ships ${i} and ${o} touch at ${c}`);
      }
    }
  }
  assert.equal(fleetGrid(randomFleet(rand)).filter((c) => c.ship !== null).length, 20, "the grid does not show the 20 ship cells");
  // a ship of 4 across a1..d1 is one bar: inner sides joined, the ends open
  const bar = fleetGrid([["a1", "b1", "c1", "d1"]]).slice(0, 5).map((c) => `${c.join.l ? "<" : "."}${c.join.r ? ">" : "."}`).join(" ");
  assert.equal(bar, ".> <> <> <. ..", "a ship is not drawn as one bar (sides joined inside, open at the ends)");
  const css = readFileSync(new URL("../../../tokens/kit.css", import.meta.url), "utf8");
  for (const side of ["l", "r", "u", "d"]) assert.match(css, new RegExp(`\\.tg-fleet-grid > span\\[data-${side}\\] \\{ padding-`), `kit.css: a ship does not join on side ${side}`);
  const board = readFileSync(new URL("./boards-sea.tsx", import.meta.url), "utf8");
  assert.ok(!board.includes("sea-fleet-input"), "battleship-place still asks the fleet as text");
  assert.match(board, /onClick=\{\(\) => setFleet\(randomFleet\(\)\)\} data-testid="sea-shuffle"/, "no «shuffle» dealing another fleet");
});

test("InFoot portals into the table's slot and stays inline without one", () => {
  const src = readFileSync(new URL("./foot-slot.tsx", import.meta.url), "utf8");
  assert.match(src, /return slot \? createPortal\(children, slot\) : <>\{children\}<\/>;/, "foot-slot.tsx: InFoot lost the portal or the inline fallback (the chat board would lose its buttons)");
});

// Every turn button says what it does. redesign tables.html chat-game-board: «Roll the dice» has its word on it, so have the two ends and the
// draw of dominoes; a game with three buttons or more in the row (durak, poker) keeps equal icon tiles, the word in aria-label.
test("each game turn button has its word: on it, or as the label of an icon tile", () => {
  const files = ["boards.tsx", "boards-deck.tsx", "boards-poker.tsx"].map((f) => readFileSync(new URL(`./${f}`, import.meta.url), "utf8")).join("\n");
  const ids = (found: Iterable<RegExpMatchArray>) => [...found].map((m) => m[1].replace(/^"|"$/g, ""));
  const tiles = ids(files.matchAll(/<Round className="rw-tables-turn" [^\n]*label=\{say\([^\n]*data-testid=("[^"]+")/g));
  const worded = ids(files.matchAll(/<Button [^\n]*data-testid=("[^"]+"|\{step\})>\{(?:capital\()?say\(/g));
  const lost = (want: string[], have: string[]) => want.filter((id) => !have.includes(id));
  assert.deepEqual(lost(["take", "transfer", "done", "poker-fold", "poker-check", "poker-call", "poker-allin", "raise-open"], tiles), [], "not a labelled icon tile");
  assert.deepEqual(lost(["{step}", "end-left", "end-right", "draw"], worded), [], "a turn button with no word on it");
  const css = readFileSync(new URL("../rw-tables.css", import.meta.url), "utf8");
  assert.match(css, /\.rw-round\.rw-tables-turn \{ flex: 1;[^}]*height: 3\.5rem;[^}]*border-radius: 1\.25rem;/, "rw-tables.css: the tiles are not equal, or lower than the foot's round buttons");
});

// *-over sheets: an accent banner over the board with the players and their score chips, only once the round is over.
test("overBanner: the *-over banner shows the playing seats' score, and only when the round is over", () => {
  assert.equal(overBanner(view({}, { over: false })), null, "a banner while the round runs");
  const b = overBanner(view({}, { over: true, score: { "1": 2, "2": 1 } }));
  assert.deepEqual(b, { names: "Alex · Nino", chips: [{ seat: 1, n: 2 }, { seat: 2, n: 1 }], title: { key: "table.over" } }, "the banner lost a player or a score (the watcher Dato must not show)");
  assert.deepEqual(overBanner(view({}, { over: true, score: {} }))?.chips, [], "a game with no score shows false 0 : 0 chips");
  const screen = readFileSync(new URL("./Table.tsx", import.meta.url), "utf8");
  // screens 94/95/174: whose the round is, the players (my win: the game), the score beside; my win is the lit card with the star
  const card = /\{banner && \(\s*<button ([\s\S]*?)<\/button>/.exec(screen)?.[1] ?? "";
  assert.match(screen, /const won = banner\?\.title\.key === "app\.table\.won_you";/, "Table.tsx: my win is not read from the banner");
  assert.match(card, /data-on=\{won \? "" : undefined\}[\s\S]*<Ico name=\{won \? "star" : "flag"\}/, "Table.tsx: my win looks as any other end");
  assert.match(card, /<b [^>]*>\{say\(banner\.title\.key, \{ name: won \? "" : banner\.title\.name \?\? "" \}\)\}<\/b><small>\{won && game \? gameWord : banner\.names\}<\/small><\/span>\{score\}/, "Table.tsx: the *-over card lost its title, its line or the score");
  assert.match(screen, /const score = banner && banner\.chips\.length > 0 && <span [^\n]*>\{banner\.chips\.map\(\(c\) => c\.n\)\.join\(" : "\)\}<\/span>;/, "Table.tsx: the score is not the seats' points, or shows with none");
  // screen 89: the accent seat follows the move, not «mine»
  for (const side of ["left", "right"]) {
    assert.match(screen, new RegExp(`<Seat testid="face-${side}" up=\\{board\\?\\.turn === ${side}\\.seat && !ended\\}`), `Table.tsx: the ${side} seat does not follow the move`);
  }
  assert.match(readFileSync(new URL("./parts.tsx", import.meta.url), "utf8"), /<div className="rw-tables-seat" data-up=\{up \? "" : undefined\}[^\n]*data-testid=\{testid\}>/, "parts.tsx: the seat does not carry the move");
  const css = readFileSync(new URL("../rw-tables.css", import.meta.url), "utf8");
  assert.match(css, /\.rw-tables-seat\[data-up\] \{ color: var\(--on-accent\); background: var\(--rw-fill\); \}/, "rw-tables.css: the seat on the move looks as the other");
  // screen 100: the last-minute bar shows only in the move's last minute, and not over the puzzle or the guest's card
  assert.match(screen, /const quiet = soloHere && \(soloOpen \|\| !!guest\);/, "Table.tsx: the table does not step aside for the puzzle and the guest");
  assert.match(screen, /\{last && !quiet && \(\s*<p [^\n]*role="timer" data-testid="last-minute">[^\n]*"--left": String\(parseFloat\(last\.left\) \/ 100\)[^\n]*<b>\{last\.time\}<\/b>/, "Table.tsx draws no last-minute bar");
  // screen 101: «…» opens the stickers' sheet; a pick sends and closes
  assert.match(screen, /t === "stickers" \? tile\("menu-stickers", "sticker", say\("web\.sticker\.title"\), \(\) => setSheet\(true\)\)/, "Table.tsx: «…» has no stickers tile opening the sheet");
  assert.doesNotMatch(screen, /data-testid="table-stickers"/, "Table.tsx: a third bar button crowds the title at 390 (the sheet's bar has «?» and «…»)");
  assert.match(screen, /const sticker = \(id: string\) => void act\(\(\) => tables\.say\(tableId, \{ kind: "sticker", sticker: id \}\)\);/, "Table.tsx: a sticker is not sent");
  assert.match(screen, /const sheetEl = sheet && \(\s*<Sheet [^\n]*onClose=\{\(\) => setSheet\(false\)\} testid="stickers-sheet">\s*<Squares>\{STICKER_CHIPS\.map\([^\n]*onClick=\{\(\) => \{ setSheet\(false\); sticker\(id\); \}\}/, "Table.tsx: a sticker from the sheet is not sent, or the sheet stays open");
  assert.match(screen, /<FootSlot\.Provider value=\{slot\}>\s*\{sheetEl\}/, "Table.tsx: the sheet is not drawn at the table");
  // screen 99 (GOALS §7 session 2): the room's «reconnecting» shows the card, any other event takes it down
  assert.match(screen, /if \(event\.kind === "reconnecting"\) return setReconnecting\(wasLive\);\s*setReconnecting\(false\);\s*if \(event\.kind === "connected"\) wasLive = true;/, "Table.tsx ignores the room's reconnecting or never clears it");
  assert.match(screen, /\{reconnecting && <Notice icon="wifi-off" data-testid="reconnecting"><b>\{say\("app\.table\.reconnecting"\)\}<\/b>\{say\("app\.table\.reconnecting_line"\)\}<\/Notice>\}/, "Table.tsx draws no reconnecting card");
  // screen 102: a watcher, and only a watcher, gets the line with the eye
  assert.match(screen, /\{!view\.is_playing && !soloHere && <p [^\n]*role="status" data-testid="watching"><Ico name="eye" /, "Table.tsx: a watcher has no line with the eye, or a player has it");
});

test("the foot's input row: a player types while the round runs or waits; over, or watching, it is gone (table-over.html)", () => {
  assert.equal(footInput(view()), true, "my move");
  assert.equal(footInput(view({}, { turn: 2 })), true, "their move");
  assert.equal(footInput(view({}, null)), true, "before the first round");
  assert.equal(footInput(view({}, { over: true })), false, "the round over shows door and another round only");
  assert.equal(footInput(view({ is_playing: false })), false, "a watcher");
});

test("the «…» menu's tiles in table-more.html's order: pass, give up, your turn, like, the door last", () => {
  assert.deepEqual(menuTiles({ canPass: true, canResign: true, canNudge: false }), ["pass", "resign", "like", "stand"]);
  assert.deepEqual(menuTiles({ canPass: false, canResign: true, canNudge: true }), ["resign", "nudge", "like", "stand"]);
  assert.deepEqual(menuTiles({ canPass: false, canResign: false, canNudge: false }), ["like", "stand"], "a watcher likes or leaves");
  assert.deepEqual(menuTiles({ canPass: true, canResign: true, canNudge: false, canSticker: true }), ["pass", "resign", "stickers", "like", "stand"], "a player has the stickers tile");
});

test("the pass and give-up confirm asks only while the move still stands; late, it closes and sends nothing", () => {
  assert.equal(sureStill("pass", view()), true, "my turn");
  assert.equal(sureStill("pass", view({}, { turn: 2 })), false, "the turn passed while asking");
  assert.equal(sureStill("resign", view({}, { turn: 2 })), true, "giving up on their turn");
  assert.equal(sureStill("resign", view({}, { over: true })), false, "the round ended while asking: no late resign");
  assert.equal(sureStill("pass", view({}, null)), false, "the board went");
  assert.equal(sureStill("resign", view({ is_playing: false })), false, "stood up meanwhile");
});

test("the talk at the table (desktop-1440 table.svg): said lines and stickers, mine at the right, the last six", () => {
  const at = (id: string, seat: number, kind: TableView["lines"][number]["kind"], more = {}) => ({ id, seat, kind, created_at: 1, ...more });
  const lines = [at("a", 2, "line", { text: "hi" }), at("m", 1, "move"), at("p", 3, "application", { text: "me too" }), at("s", 1, "sticker", { sticker: "wow" }), at("r", 1, "refusal", { text: "no" })];
  assert.deepEqual(talkLines(view({ lines })), [
    { id: "a", mine: false, name: "Nino", text: "hi" },
    { id: "s", mine: true, name: "Alex", sticker: "wow" },
  ], "moves, applications and refusals stay out");
  const many = Array.from({ length: 9 }, (_, i) => at(`l${i}`, 2, "line", { text: String(i) }));
  assert.deepEqual(talkLines(view({ lines: many })).map((l) => l.text), ["3", "4", "5", "6", "7", "8"], "the last six, oldest first");
  assert.deepEqual(talkLines(view({ lines: [at("x", 9, "line", { text: "?" })] }))[0].name, "?", "a seat gone from the table");
});

// desktop-1440 tables-full.svg: the limit note on top of the list, from the node's 429 until the hour is out.
// desktop-1920 8-games *-turn sheets (coordinator 28.10, R-TAB16-2 item 2): under the players a round-status row — the clock,
// the line of the move, the ring of its minutes. In the redesign it heads the panel «at the table» of 1440 (tables.html hall-guest); no phone has it.
test("the round-status row at the head of the panel of 1440: clock, line, ring", () => {
  const src = readFileSync(new URL("./Table.tsx", import.meta.url), "utf8");
  const hall = /const hall = !desk \? null : quiet \? \(([\s\S]*?)\n {2}<\/>;/.exec(src)?.[1] ?? "";
  const row = /\{view\.is_playing && <p [^\n]*data-testid="round-status">([^\n]*)<\/p>\}/.exec(hall)?.[1] ?? "";
  assert.match(row, /<Ico name="clock" \/>/, "round-status: no clock");
  assert.match(row, /\{line\}/, "round-status: no line of the move");
  assert.match(row, /\{ringEl\("status-ring", true\)\}/, "round-status: no ring");
  assert.match(src, /const ringEl = [^\n]*=> ring && \(\s*<span className="k-ring k-tb-ring" style=\{\{ "--k-ring": ring\.share \}[^\n]*data-testid=\{testid\}><span aria-hidden="true">\{ring\.minutes\}<\/span>/, "the ring does not show the move's minutes");
  assert.ok(hall.indexOf("round-status") < hall.indexOf("<TableFacts "), "round-status is not at the head of the panel");
  assert.match(src, /: undefined, hall, <FootSlot\.Provider/, "the panel is not given to the screen");
});

// durak-turn and poker-bet at 1920 draw a chip per playing seat: the pair first, then the rest in seat order
test("facePair: the seats beyond the pair are the rest, in seat order; Table.tsx draws a chip for each", () => {
  const seats = [1, 2, 3, 4].map((seat) => ({ seat, name: `p${seat}`, role: "playing" }));
  const view = { seats, seat: 3, is_playing: true, board: { turn: 1, over: false } } as unknown as TableView;
  const f = facePair(view);
  assert.deepEqual([f.left?.seat, f.right?.seat, f.rest.map((s) => s.seat)], [3, 1, [2, 4]]);
  assert.match(readFileSync(new URL("./Table.tsx", import.meta.url), "utf8"), /\{wideTable && rest\.map\(\(s\) => <Seat key=\{s\.seat\} testid=\{`face-\$\{s\.seat\}`\} name=\{s\.name\} \/>\)\}/, "Table.tsx: no seat for the other players from the tablet up");
});

test("the tables-full note: shown while the refusal's hour runs, gone after, silent on a broken mark", async () => {
  const { fullUntil, fullShown, TABLES_FULL_S } = await import("./table-logic.ts");
  const now = 1_000_000;
  assert.equal(fullUntil(now, 120), now + 120_000, "retry-after is seconds from the refusal");
  assert.equal(fullUntil(now, null), now + TABLES_FULL_S * 1000, "without retry-after the note keeps the hour");
  assert.ok(fullShown(fullUntil(now), now + 1), "the note is gone right after the refusal");
  assert.ok(!fullShown(now, now), "the note outlives its hour");
  assert.ok(!fullShown("x", now) && !fullShown(null, now), "a broken mark shows the note");
  const list = readFileSync(new URL("./Tables.tsx", import.meta.url), "utf8");
  assert.match(list, /fullShown\(full, Date\.now\(\)\) && !fullClosed && \(\s*<div [^\n]*data-testid="tables-full">\s*<Notice [^\n]*say\("app\.tables\.full_title"\)[^\n]*say\("app\.tables\.full_line"\)[^\n]*\s*<Round icon="close" label=\{say\("app\.tables\.full_close"\)\} onClick=\{\(\) => setFullClosed\(true\)\}/, "Tables.tsx: the list never says it is full, or its cross does not hide the note");
  const nt = readFileSync(new URL("./NewTable.tsx", import.meta.url), "utf8");
  assert.match(nt, /made\.status === 429[\s\S]*?TABLES_FULL_KEY/, "NewTable.tsx: a 429 leaves no mark for the list");
});

// table-solo.html / desktop-1440 table-solo.svg: the puzzle is a head row (hourglass tile, the waiting words over the line,
// the game chip that puts it away), the field, and a foot of a round «again» and a wide «next» pill; table-wait shows the
// hourglass card in the board's place, the puzzle a small link under it.
test("the solo puzzle and the wait follow table-solo / table-wait: head row, field, round again + wide next", () => {
  const src = readFileSync(new URL("./solo.tsx", import.meta.url), "utf8");
  // screen 104 (owner 11.11): the hourglass heads the line of the wait, «put it away» is the foot's first round key
  assert.match(src, /data-testid="solo-pill"><Ico name="hourglass" \/>[\s\S]*?data-testid="solo-line"[\s\S]*?<div className="rw-tables-solo-field">\{field\}<\/div>[\s\S]*?<InFoot>[\s\S]*?data-testid="solo-close"/, "solo.tsx: no line with the hourglass, the line and the field changed places, or «put it away» left the foot");
  assert.match(src, /<Round icon="refresh" [^\n]*onClick=\{\(\) => restart\(save\.seed\)\} data-testid="solo-again" \/>/, "solo.tsx: «again» is not the round refresh key");
  assert.match(src, /<Button icon="chev" onClick=\{\(\) => restart\(save\.seed \+ 1\)\} data-testid="solo-next">/, "solo.tsx: «next» is not the wide button with the chevron");
  const table = readFileSync(new URL("./Table.tsx", import.meta.url), "utf8");
  assert.match(table, /\{soloHere && !soloOpen && \([\s\S]{0,200}?<Empty icon="hourglass" [^\n]*testid="solo-wait">\s*<Button kind="soft" onClick=\{\(\) => setSolo\(true\)\} data-testid="solo-open">/, "Table.tsx: the wait has no hourglass card over the puzzle's button");
});

// desktop-1440 table-solo.svg: with the puzzle open the right pane is the hint over the puzzle's own foot; the players,
// the talk, the table's foot rows and the input step aside. The foot goes through the table foot's slot (InFoot).
test("the open puzzle's right pane: the hint, and the puzzle's foot in the table foot", () => {
  const screen = readFileSync(new URL("./Table.tsx", import.meta.url), "utf8");
  const solo = readFileSync(new URL("./solo.tsx", import.meta.url), "utf8");
  assert.match(screen, /\{!\(soloHere && \(guest \|\| soloOpen\)\) && [^\n]*&& seats\}/, "Table.tsx: the players stay beside the open puzzle");
  // the panel of 1440 is either the hint or the talk with the round status, never both
  assert.match(screen, /const hall = !desk \? null : quiet \? \(\s*<div className="rw-state" data-testid="solo-pane"><Ico name=\{guest \? "hourglass" : "tables"\} [^\n]*say\("app\.solo\.waiting"\)[^\n]*<\/div>\s*\) : <>/, "Table.tsx: no hint pane in the talk's place");
  assert.match(screen, /\{!puzzle && \(\s*<Foot data-foot=\{foot\}>/, "Table.tsx: the table's foot rows stay under the open puzzle");
  assert.match(screen, /\{!puzzle && [^\n]*footInput\(view\) && lineForm\(/, "Table.tsx: the input stays under the open puzzle");
  assert.match(solo, /<InFoot><div className="[^"]*\brw-tables-solo-foot">[\s\S]*?data-testid="solo-next"[\s\S]*?<\/div><\/InFoot>/, "solo.tsx: the puzzle's foot is not sent to the table foot");
});

// desktop-1440 table-solo-guest.svg: the guest card over the hourglass hint, and no foot under them.
test("the guest asking in: the guest card, the hourglass hint, no foot", () => {
  const screen = readFileSync(new URL("./Table.tsx", import.meta.url), "utf8");
  assert.match(screen, /\{!\(soloHere && guest\) && <>\s*<div [^\n]*data-testid="foot-game" \/>[\s\S]*?<Foot data-foot=\{foot\}>/, "Table.tsx: the table foot stays under the guest card");
});

// At 1440 the strip stands in the panel, whatever the foot holds: a game's turn buttons, the con, a proposal. Below it «Con» has no strip.
test("at 1440+ a player keeps the sticker strip beside every foot, in the panel (8-games *-turn sheets)", () => {
  const src = readFileSync(new URL("./Table.tsx", import.meta.url), "utf8");
  assert.match(src, /const stickers = \(\s*<div className="rw-tables-chips" [^\n]*data-testid="stickers">\s*\{STICKER_CHIPS\.map\(\(id\) => <button [^\n]*onClick=\{\(\) => sticker\(id\)\}/, "Table.tsx: the sticker strip is not one element the panel and the foot can share, or sends nothing");
  const hall = /const hall = !desk \? null : quiet \? \([\s\S]*?\) : <>([\s\S]*?)\n {2}<\/>;/.exec(src)?.[1] ?? "";
  const line = hall.split("\n").find((l) => l.includes("{stickers}")) ?? "";
  assert.match(line, /^\s*\{view\.is_playing && footInput\(view\) && <>\{stickers\}/, "Table.tsx: at desk the strip is gone, or steps aside for the foot's state");
  assert.match(src, /const strip = foot === "stickers" && !desk/, "Table.tsx: the strip shows twice at desk, or under the con on phones");
});

test("lastMinute: the bar of screen 100 starts at 60 s left and counts down to 0:00", () => {
  const at = (secs: number) => lastMinute({ seat: 1, is_playing: true, seats: [], lines: [], board: { seq: 1, turn: 1, over: false, score: {}, expires_at: 1000 + secs, pending: null } } as never, 1000 * 1000);
  assert.equal(at(61), null, "the bar shows before the last minute");
  assert.deepEqual(at(60), { time: "1:00", left: "100%" });
  assert.deepEqual(at(42), { time: "0:42", left: "70%" });
  assert.deepEqual(at(-3), { time: "0:00", left: "0%" });
});

// screens 94/95/174 (owner 12.11.2026 «Победитель от узла»): the banner's title is the node's `winners`.
test("overTitle: You won / Nino won / A draw from the node's winners; the round's end without them", () => {
  assert.deepEqual(overTitle(view({}, { over: true, winners: [1] })), { key: "app.table.won_you" }, "my win not named mine");
  assert.deepEqual(overTitle(view({}, { over: true, winners: [2] })), { key: "app.table.won_by", name: "Nino" }, "the other's win lost the name");
  assert.deepEqual(overTitle(view({}, { over: true, winners: [] })), { key: "app.table.won_draw" }, "a draw not said");
  assert.deepEqual(overTitle(view({}, { over: true, winners: null })), { key: "table.over" }, "no winner (resign) invented one");
  assert.deepEqual(overTitle(view({ is_playing: false, seat: 3 }, { over: true, winners: [1] })), { key: "app.table.won_by", name: "Alex" }, "a watcher told they won");
});

// screens 188 durak / 256 poker (owner 12.11.2026 «Места в виде стола»): free seats from the node's seat_count.
test("freeSeats: a table for 4 with 2 playing has 2 free; without seat_count none; never below 0", () => {
  assert.equal(freeSeats(view({ seat_count: 4 })), 2, "the free seats of a table for 4 miscounted");
  assert.equal(freeSeats(view({})), 0, "an old node's view invented free seats");
  assert.equal(freeSeats(view({ seat_count: 2 })), 0);
  const screen = readFileSync(new URL("./Table.tsx", import.meta.url), "utf8");
  assert.match(screen, /say\("app\.table\.wait_more", \{ n: free \}\)/, "«Waiting for N more players» is not on the start screen");
  assert.match(screen, /<Seats>\s*\{playing\.map\([^\n]*\s*\{Array\.from\(\{ length: alone \? Math\.max\(1, free\) : free \}, \(_, i\) => freeSeat\(i\)\)\}\s*<\/Seats>/, "the free seats are not drawn beside the taken ones");
  assert.match(screen, /const freeSeat = \(i: number\) => <Seat key=\{`free-\$\{i\}`\} free name=\{say\("app\.table\.free_seat"\)\} testid="seat-free" \/>;/, "a free seat does not say so");
});

// screen 167 (owner 12.11.2026 «И столы, и счёт»): «N open within 1 km» from the first page of GET /tables, this table left out.
test("nearbyCount: this table is not counted, a next page makes «N+», none around is null", () => {
  const t = (id: string) => ({ id });
  assert.equal(nearbyCount({ items: [t("me"), t("a"), t("b")], next: null }, "me"), "2", "this table counted among the others");
  assert.equal(nearbyCount({ items: [t("a")], next: "c1" }, "me"), "1+", "a further page not shown as «+»");
  assert.equal(nearbyCount({ items: [t("me")], next: null }, "me"), null, "«0 open» said instead of the plain line");
  assert.equal(nearbyCount(null, "me"), null);
  const screen = readFileSync(new URL("./Table.tsx", import.meta.url), "utf8");
  assert.match(screen, /near \? say\("app\.table\.over_tables_near", \{ n: near \}\)/, "the «other tables» row lost the count");
});

test("guestAway (107): measured to the centre, up to whole hundreds, none without a chosen place, a centre, or past 100 km", () => {
  const c = { lat: 45, lon: 9 };
  assert.equal(guestAway({ lat: 45.0021, lon: 9, chosen: true }, c), 300, "234 m is not 300");
  assert.equal(guestAway({ lat: 45, lon: 9, chosen: true }, c), 100, "on the centre is not 100 m");
  assert.equal(guestAway({ lat: 45.0021, lon: 9, chosen: false }, c), null, "a distance without a chosen place (owner 06.11)");
  assert.equal(guestAway({ lat: 45, lon: 9, chosen: true }, undefined), null, "a distance without a centre");
  assert.equal(guestAway({ lat: 47, lon: 9, chosen: true }, c), null, "a distance past 100 km the node would refuse");
});

// screen 96: the card shows to the one who stayed, while the game runs, from what the node gives; Table.tsx draws it
test("screen 96: the left card is for the one who stayed, only while the game runs", () => {
  const b = { over: false, state: { gone: { seat: 2, until: 1700000120 } } };
  assert.deepEqual(goneOf(b, 1), { seat: 2, until: 1700000120 });
  assert.equal(goneOf(b, 2), null, "the one who stepped away sees their own card");
  assert.equal(goneOf({ ...b, over: true }, 1), null, "the card stays after the game is over");
  assert.equal(goneOf({ over: false, state: {} }, 1), null);
  const src = readFileSync(new URL("./Table.tsx", import.meta.url), "utf8");
  assert.match(src, /\{gone && <Notice [^\n]*data-testid="gone"><b>\{say\("app\.table\.gone"\)\}<\/b>\{say\("app\.table\.gone_line"\)\}/, "Table.tsx does not draw the card");
  assert.match(src, /\{gone && !waitGone && <Row [^\n]*onClick=\{stand\} data-testid="over-gone-leave" \/>\}/, "«Leave» does not stand up");
  assert.match(src, /\{gone && !waitGone && <Row [^\n]*onClick=\{\(\) => setWaitGone\(true\)\} data-testid="over-gone-wait" \/>\}/, "«Wait 2 min» does not fold the two rows");
  assert.match(src, /\|\| \(gone && !waitGone\) \|\| [^\n]*\? \(\s*<List>/, "the two rows have no list to stand in");
});

// screen 102: the pill counts the watchers from the node's `watching`, never names them
test("screen 102: the watcher's pill says how many watch, from the node's count", () => {
  const say = (k: string, v?: Record<string, string | number>) => `${k}${v ? ":" + v.n : ""}`;
  assert.equal(watchLine(3, say), "app.table.watching_n:3");
  assert.equal(watchLine(0, say), "app.table.watching");
  assert.equal(watchLine(undefined, say), "app.table.watching");
  const src = readFileSync(new URL("./Table.tsx", import.meta.url), "utf8");
  assert.match(src, /data-testid="watching"><Ico name="eye" [^\n]*<span>\{watchLine\(view\.watching, say\)\}<\/span>/, "Table.tsx does not count the watchers beside the eye");
});

// screen 98: the pause card from the node's `state.paused`, «Pause» in «…» only while playing a running game
test("screen 98: the pause shows from the node, «Pause» sits in «…», «Resume» asks the node", () => {
  assert.deepEqual(pausedOf({ over: false, state: { paused: { by: 1, until: 1700001800 } } }), { by: 1, until: 1700001800 });
  assert.equal(pausedOf({ over: true, state: { paused: { by: 1, until: 1 } } }), null);
  assert.equal(pausedOf({ over: false, state: {} }), null);
  assert.ok(menuTiles({ canPass: false, canResign: true, canNudge: false, canPause: true }).includes("pause"));
  assert.ok(!menuTiles({ canPass: false, canResign: true, canNudge: false }).includes("pause"));
  const src = readFileSync(new URL("./Table.tsx", import.meta.url), "utf8");
  assert.match(src, /t === "pause" \? tile\("menu-pause"[^\n]*tables\.propose\(tableId, "pause"\)/, "«Pause» does not ask the node");
  assert.match(src, /\{paused && <Notice [^\n]*data-testid="paused"><b>\{say\("app\.table\.paused"\)\}<\/b>/, "the pause is not said");
  assert.match(src, /\{paused && view\.is_playing && <Row [^\n]*tables\.propose\(tableId, "resume"\)\)\} data-testid="over-resume" \/>\}/, "«Resume» does not ask the node, or a watcher has it");
  assert.match(src, /\{\(paused && view\.is_playing\) \|\| [^\n]*\? \(\s*<List>/, "«Resume» has no list to stand in");
});

// screen 97: «1 of 3 passes» from the node's count, only right after that seat's pass; the limit is the node's
test("screen 97: the passes line counts the last passer's row from the node, of the node's limit", () => {
  const b = (moves: unknown[], passes: Record<string, number>) => ({ over: false, state: { moves, passes } });
  assert.deepEqual(passedOf(b([{ seat: 1, move: "e4" }, { seat: 2, pass: true }], { 2: 1 })), { seat: 2, n: 1 });
  assert.equal(passedOf(b([{ seat: 2, pass: true }, { seat: 1, move: "e4" }], { 2: 1 })), null, "a move after the pass still shows it");
  assert.equal(passedOf({ over: true, state: { moves: [{ seat: 2, pass: true }], passes: { 2: 1 } } }), null);
  const node = readFileSync(new URL("../../../../relay/node/src/lib/tables.ts", import.meta.url), "utf8");
  assert.match(node, /export const PASS_LIMIT = 3;/, "the app's limit is not the node's");
  const src = readFileSync(new URL("./Table.tsx", import.meta.url), "utf8");
  assert.match(src, /\{passed && !paused && <Notice [^\n]*data-testid="passed">[^\n]*say\("app\.table\.passed_line", \{ n: passed\.n, of: PASS_LIMIT \}\)/, "Table.tsx does not draw the passes line");
});

// 206 tavli (owner 12.11.2026 «нарды на узле»): the node's men drawn from my side, as the archive's board lays them
test("206: the second seat sees the node's board turned, its point p is the node's 25 − p", () => {
  const b = { points: Array(24).fill(0), bar: [0, 0] as [number, number], off: [0, 0] as [number, number] };
  b.points[23] = 2; b.points[0] = -2; // node: first seat's two men on 24, second seat's two on 1
  assert.equal(sideOf([4, 9], 9), 1);
  assert.equal(sideOf([4, 9], 4), 0);
  assert.equal(menAt(b, 0, 24), 2, "the first seat's men on its 24");
  assert.equal(menAt(b, 1, 24), 2, "the second seat sees its own men on its 24 too");
  assert.equal(menAt(b, 1, 1), -2, "and the first seat's men as theirs on its 1");
  assert.equal(nodePoint(1, 6), 19);
});

// T-082.7.13: the seat drawn to start heads the node's order, so a side read from the seats by number was the other one's
test("a board's side is the node's order, not the seats by number: with [2, 1] seat 1 is the second side", () => {
  const state = { order: [2, 1] };
  assert.equal(sideOf(sidesOf(state, [1, 2]), 1), 1, "seat 1 is drawn from the starter's side: its men are shown as theirs");
  assert.equal(sideOf(sidesOf(state, [1, 2]), 2), 0);
  assert.equal(sideOf(sidesOf({ order: [1, 2] }), 2), 1, "a talk's board gives no seats: the second player sits on the first one's side");
  assert.deepEqual(sidesOf({}, [4, 9]), [4, 9], "no order: the seats stand in");
  const src = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
  assert.match(src("./boards.tsx"), /sideOf\(sidesOf\(state, seats\), seat\)/, "backgammon does not ask the node's order");
  assert.match(src("./boards-physics.tsx"), /seatIndex\(sidesOf\(state, seats\), seat\)/, "chapayev does not ask the node's order");
});

test("206: «your half» is six columns of points 1–12, «whole board» twelve of 1–24, each point once", () => {
  for (const [whole, n] of [[false, 12], [true, 24]] as const) {
    const pts = bgLayout(whole).map((x) => x.point).sort((a, c) => a - c);
    assert.deepEqual(pts, Array.from({ length: n }, (_, i) => i + 1));
  }
  const half = bgLayout(false);
  assert.deepEqual(half.find((x) => x.point === 1), { point: 1, col: 5, top: false }, "point 1 bottom, next to the bar");
  assert.deepEqual(half.find((x) => x.point === 12), { point: 12, col: 5, top: true });
});

// 91 the magnifier (owner 12.11b «Все доски»: on the big ones)
test("91: the boards of 64 cells and more zoom, the small ones do not", () => {
  for (const s of ["checkers", "chess", "reversi", "battleship"]) assert.equal(zoomable("grid", s), true, s);
  for (const [k, s] of [["grid", "four"], ["dots", "5"], ["dice", "backgammon"], ["word", "ru"]]) assert.equal(zoomable(k, s), false, s);
});

test("91: the small map frames the part seen, inside the board", () => {
  assert.deepEqual(zoomFrame(0, 0, { w: 300, h: 300 }, { w: 600, h: 600 }), { x: 0, y: 0, w: 0.5, h: 0.5 });
  assert.deepEqual(zoomFrame(300, 150, { w: 300, h: 300 }, { w: 600, h: 600 }), { x: 0.5, y: 0.25, w: 0.5, h: 0.5 });
  assert.deepEqual(zoomFrame(900, 900, { w: 300, h: 300 }, { w: 600, h: 600 }), { x: 0.5, y: 0.5, w: 0.5, h: 0.5 }, "never past the edge");
});

// four-turn/wait/over (sheets 238–240): the board is an accent-tinted card with cream holes, my pieces in the accent,
// the other side's in the text colour; kit.css carries it as a block generated by scripts/design/four-board-from-archive.py
test("four board colours equal the archive four sheets (tint, holes, mine, theirs)", () => {
  const kit = readFileSync(new URL("../../../tokens/kit.css", import.meta.url), "utf8");
  const block = /\/\* four board: generated[^*]*\*\/([\s\S]*?)\/\* four board: end \*\//.exec(kit)?.[1] ?? "";
  assert.ok(block, "kit.css has no generated four board block: run scripts/design/four-board-from-archive.py");
  const raw = new URL("../../nd4/raw/", import.meta.url);
  const sheets = readdirSync(raw).filter((f) => /^s2(38|39|40)-four-(wait|turn|over)-(phone|tablet|laptop)\.gen\.tsx$/.test(f));
  assert.ok(sheets.length >= 9, `four sheets: ${sheets.length}`);
  for (const f of sheets) {
    const s = readFileSync(new URL(f, raw), "utf8");
    const tint = /rx="([\d.]+)" fillOpacity="([\d.]+)" style=\{\{ "fill": 'var\(--accent\)'/.exec(s);
    assert.ok(tint, `${f}: no accent-tinted board`);
    assert.match(block, new RegExp(`border-radius: ${Number(tint[1])}px; background: color-mix\\(in srgb, var\\(--accent\\) ${Math.round(Number(tint[2]) * 100)}%`), `${f}: board tint differs from kit.css`);
    assert.ok(s.includes("var(--kit-fbf8f3, #fbf8f3)") && /\.tg-cell \{[^}]*background: var\(--kit-fbf8f3, #fbf8f3\)/.test(block), `${f}: hole colour differs`);
    assert.ok(/"fill": 'var\(--text\)'/.test(s) && /data-stand="theirs"\] \{ background: var\(--text\)/.test(block), `${f}: their pieces differ`);
    assert.ok(/data-stand="mine"\] \{ background: var\(--accent\)/.test(block), `${f}: my pieces are not the accent`);
    const box = /<rect x="0" y="0" width="([\d.]+)" height="([\d.]+)"/.exec(s)!, hole = /<circle cx="[\d.]+" cy="[\d.]+" r="([\d.]+)" style=\{\{ "fill"/.exec(s)!;
    assert.ok(block.includes(`aspect-ratio: ${Number(box[1])} / ${Number(box[2])}`), `${f}: board proportion differs from kit.css`);
    assert.ok(block.includes(`width: ${Math.round(20000 * Number(hole[1]) / Number(box[1])) / 100}cqw`), `${f}: hole size differs from kit.css`);
  }
});

test("battleship placing sea equals archive sheet 250 (pale accent cells, ships in the text colour)", () => {
  const kit = readFileSync(new URL("../../../tokens/kit.css", import.meta.url), "utf8");
  const block = /\/\* sea place: generated[\s\S]*?\/\* sea place: end \*\//.exec(kit)?.[0] ?? "";
  assert.ok(block, "kit.css has no generated sea place block");
  const sheet = readFileSync(new URL("../../nd4/raw/s250-battleship-place-tablet.gen.tsx", import.meta.url), "utf8");
  const rects = [...sheet.matchAll(/<rect x="[\d.]+" y="[\d.]+" width="([\d.]+)" height="([\d.]+)" rx="([\d.]+)" fillOpacity="([\d.]+)" style=\{\{ "fill": 'var\(--([a-z-]+)\)'/g)];
  const cell = rects.find((r) => r[1] === r[2]), ship = rects.find((r) => r[1] !== r[2]);
  assert.ok(cell && ship, "sheet 250 draws no cells or ships");
  assert.ok(block.includes(`color-mix(in srgb, var(--${cell[5]}) ${Math.round(Number(cell[4]) * 100)}%, transparent); border-radius: ${Number(cell[3])}px`), "sea cells differ from sheet 250");
  assert.ok(block.includes(`span[data-ship] { background-color: color-mix(in srgb, var(--${ship[5]}) ${Math.round(Number(ship[4]) * 100)}%, transparent); border-radius: ${Number(ship[3])}px`), "ships differ from sheet 250");
  // a ship is one bar (sheet 250 draws one rect per ship): every side rule that squares its inner corners comes after the last ship radius
  const lastShip = kit.lastIndexOf("span[data-ship] {");
  for (const side of ["l", "r", "u", "d"]) {
    assert.ok(kit.lastIndexOf(`span[data-${side}] { border-`) > lastShip, `a ship's inner corners on side ${side} are rounded again by the later ship radius`);
  }
});

// owner 29.11 (T-011.2): «New game» sits in «…» for a player, and proposes a rematch to the node
test("T-011.2: «New game» is in the table menu for a player and proposes a rematch", () => {
  assert.ok(menuTiles({ canPass: false, canResign: true, canNudge: false, canNewGame: true }).includes("newgame"));
  assert.ok(!menuTiles({ canPass: false, canResign: true, canNudge: false }).includes("newgame"), "a watcher has no «New game»");
  const src = readFileSync(new URL("./Table.tsx", import.meta.url), "utf8");
  assert.match(src, /t === "newgame" \? tile\("menu-newgame"[^\n]*tables\.propose\(tableId, "rematch"\)/, "«New game» does not propose a rematch");
  const dict = readFileSync(new URL("../../i18n.ts", import.meta.url), "utf8");
  assert.match(dict, /"app\.table\.new_game": "Новая игра"/, "no ru «Новая игра»");
  assert.match(dict, /"app\.table\.new_game": "New game"/, "no en «New game»");
});

test("their move in words: checkers {from,to} and what it took; reversi and four {to}; nothing new or my own move is null", () => {
  const g = (cells: Record<string, { seat: number; piece: string }>) => ({ cells });
  const before = g({ f6: { seat: 2, piece: "M" }, a1: { seat: 1, piece: "M" } });
  assert.deepEqual(theirMove(before, g({ e5: { seat: 2, piece: "M" }, a1: { seat: 1, piece: "M" } }), 1), { from: "f6", to: "e5", taken: [] });
  const jump = g({ f6: { seat: 2, piece: "M" }, e5: { seat: 1, piece: "M" }, a1: { seat: 1, piece: "M" } });
  assert.deepEqual(theirMove(jump, g({ d4: { seat: 2, piece: "M" }, a1: { seat: 1, piece: "M" } }), 1), { from: "f6", to: "d4", taken: ["e5"] });
  assert.deepEqual(theirMove(g({ d4: { seat: 1, piece: "O" }, d5: { seat: 1, piece: "O" } }), g({ d4: { seat: 2, piece: "O" }, d5: { seat: 2, piece: "O" }, d6: { seat: 2, piece: "O" } }), 1), { to: "d6", taken: [] }, "reversi: a flip is not a move");
  assert.deepEqual(theirMove(g({ d1: { seat: 1, piece: "O" } }), g({ d1: { seat: 1, piece: "O" }, d2: { seat: 2, piece: "O" } }), 1), { to: "d2", taken: [] });
  assert.equal(theirMove(before, before, 1), null, "no change");
  assert.equal(theirMove(null, before, 1), null, "no earlier grid");
  assert.equal(theirMove(before, g({ f6: { seat: 2, piece: "M" }, a1: { seat: 1, piece: "M" }, b2: { seat: 1, piece: "M" } }), 1), null, "my own move");
});
test("the announcement key app.table.their_moved is new, in both languages; app.table.their_move stays", () => {
  const src = readFileSync(new URL("../../i18n.ts", import.meta.url), "utf8");
  assert.equal((src.match(/"app\.table\.their_moved":/g) ?? []).length, 2, "ru and en");
  assert.match(src, /"app\.table\.their_move": "ходит \{name\}"/);
  assert.match(src, /"app\.table\.their_move": "\{name\} moves"/);
});

test("a held move in words: «d4 → f6», a jump adds what it takes; {to} the square, {column} the column, anything else nothing", () => {
  const grid = { cells: { d4: { seat: 1, piece: "M" }, e5: { seat: 2, piece: "M" }, a1: { seat: 1, piece: "M" } } };
  assert.equal(heldWords({ from: "d4", to: "f6" }, grid, "takes"), "d4 → f6, takes e5");
  assert.equal(heldWords({ from: "d4", to: "f6" }, grid, "бьёт"), "d4 → f6, бьёт e5");
  assert.equal(heldWords({ from: "a1", to: "b2" }, grid, "takes"), "a1 → b2", "a step takes nothing");
  assert.equal(heldWords({ from: "d4", to: "f6" }, { cells: { d4: { seat: 1, piece: "M" } } }, "takes"), "d4 → f6", "nothing stands between");
  assert.equal(heldWords({ from: "d4", to: "f6" }, null, "takes"), "d4 → f6", "no grid");
  assert.equal(heldWords({ to: "c3" }, grid, "takes"), "c3");
  assert.equal(heldWords({ column: "d" }, grid, "takes"), "d");
  assert.equal(heldWords({ edge: "h:0:0" }, grid, "takes"), "");
  assert.equal(heldWords(null, grid, "takes"), "");
});
test("Table.tsx says the held move: move_held_what in move-held, in both languages", () => {
  const view = readFileSync(new URL("./Table.tsx", import.meta.url), "utf8");
  assert.match(view, /heldWords\(/);
  assert.match(view, /app\.table\.move_held_what/);
  const src = readFileSync(new URL("../../i18n.ts", import.meta.url), "utf8");
  assert.equal((src.match(/"app\.table\.move_held_what":/g) ?? []).length, 2);
  assert.equal((src.match(/"app\.table\.move_held_takes":/g) ?? []).length, 2);
});

// T-049.2 screen 172: «seen within 1 km · open 1 h 40 min» under «Waiting for a neighbour»
const WEB_EN = JSON.parse(readFileSync(new URL("../../../../web/src/locales/en.json", import.meta.url), "utf8")) as Record<string, string>;
const APP_EN: Record<string, string> = {
  "app.table.seen_within": "seen within {r}", "app.table.open_hm": "open {h} h {m} min", "app.table.open_h": "open {h} h", "app.table.open_m": "open {m} min",
  "app.table.invite_text": "Join my table «{title}»: {link}",
};
const sayEn = (k: string, v?: Record<string, string | number>) => (APP_EN[k] ?? WEB_EN[k] ?? k).replace(/\{(\w+)\}/g, (w, n) => (v && n in v ? String(v[n]) : w));

test("screen 172: the waiting line says the radius and the time left, and drops what the node did not send", () => {
  const now = 1_800_000_000;
  assert.equal(waitLine(view({ area_radius: 1000, open_until: now + 100 * 60 }), now, sayEn), "seen within 1 km · open 1 h 40 min");
  assert.equal(waitLine(view({ area_radius: 1000 }), now, sayEn), "seen within 1 km");
  assert.equal(waitLine(view({ area_radius: 500, open_until: now + 60 * 60 }), now, sayEn), "seen within 500 m · open 1 h");
  assert.equal(waitLine(view({ area_radius: 500, open_until: now + 20 * 60 }), now, sayEn), "seen within 500 m · open 20 min");
  assert.equal(waitLine(view({ open_until: now + 20 * 60 }), now, sayEn), "open 20 min");
  assert.equal(waitLine(view({}), now, sayEn), "");
  assert.equal(waitLine(view({ area_radius: 0, open_until: now - 5 }), now, sayEn), "", "a past end and no radius say nothing");
});

test("screen 172: the keys of the waiting line and of the invitation are in both languages", () => {
  const app = readFileSync(new URL("../../i18n.ts", import.meta.url), "utf8");
  for (const k of ["app.table.seen_within", "app.table.open_hm", "app.table.open_h", "app.table.open_m", "app.table.invite_text"]) {
    assert.equal(app.split(`"${k}":`).length - 1, 2, `${k} is not in both ru and en`);
  }
  assert.match(readFileSync(new URL("../../../../depth/core/tables.ts", import.meta.url), "utf8"), /area_radius\?: number/, "TableView has no area_radius");
});

// T-049.5 the invitation: the table's address and the words that carry it into a talk
test("invite: the table's link is origin + /table/<id>, the text carries the title and the link", () => {
  assert.equal(tableLink("https://xor.ad", "t1"), "https://xor.ad/table/t1");
  assert.equal(tableLink("https://xor.ad/", "a b"), "https://xor.ad/table/a%20b", "a slash on the origin is not doubled, the id is escaped");
  const text = inviteText(sayEn, "Backgammon", "https://xor.ad/table/t1");
  assert.ok(text.includes("Backgammon") && text.includes("https://xor.ad/table/t1"), text);
  assert.equal(text, "Join my table «Backgammon»: https://xor.ad/table/t1");
});

// T-049.6 the sheet's list: only conversations, in the inbox's order
test("invite: the sheet lists the inbox's chats only", async () => {
  const { inviteChats } = await import("./table-logic.ts");
  const rows = [{ kind: "match", id: "m1" }, { kind: "chat", id: "c1", name: "Ann" }, { kind: "offer_interest", id: "o1" }, { kind: "chat", id: "c2", name: "Bo" }];
  assert.deepEqual(inviteChats(rows).map((r) => r.id), ["c1", "c2"]);
  assert.deepEqual(inviteChats([]), []);
});
