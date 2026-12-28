// The boards' drawing rules that live in boards.tsx (read as text: node:test strips types, not JSX).
// scripts/run-app-unit-tests.sh, node:test.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { dominoView, hangmanView, keyRows, squares, wordOf } from "./table-logic.ts";

// The node's state read by table-logic.ts: malformed fields draw less, they never throw (security lens 27.10).
test("hangman: a mask or word that is not a string is no word state, so the board is not drawn", () => {
  assert.equal(wordOf({ word: { guessed: [], mask: 5, word: null, setter: 0, misses: 0 } } as never), null);
  assert.equal(wordOf({ word: { guessed: [], mask: "__", word: {}, setter: 0, misses: 0 } } as never), null);
  const w = wordOf({ word: { guessed: [], mask: "a_", setter: 0, misses: 0 } } as never);
  assert.ok(w, "a mask with no word field is still a word state");
  assert.deepEqual(hangmanView(w!, 1, true).slots, ["a", null]);
});

test("hangman: the node's alphabet keys the keyboard with strings only, each once", () => {
  assert.deepEqual(keyRows(["б", "а", "а", 1, "", null] as never), [["б", "а"]]);
  assert.equal(keyRows([1, 2] as never).flat().length, 26, "no letter at all falls back to English");
});

test("checkers and chess: a piece that is not a string shows no letter", () => {
  const sq = squares({ cells: { a1: { seat: 1, piece: { x: 1 } }, c1: { seat: 1, piece: "K" } }, claim: null } as never, 1);
  assert.equal(sq.find((q) => q.id === "a1")?.letter, "");
  assert.equal(sq.find((q) => q.id === "c1")?.letter, "K");
});

test("dominoes: a free state without a boneyard reads as nothing to draw", () => {
  assert.equal(dominoView({ hands: { "1": ["2:3"] }, line: ["6:6"] } as never, 1).draw, false);
});
import { missedLetters, pieceShape, yardBars } from "./boards-logic.ts";

// What the node sends is not trusted: a malformed state draws less, it never throws (security lens on TAB4).
test("hangman: missed letters skip non-strings and repeats, case-blind against the slots", () => {
  assert.deepEqual(missedLetters(["a", 7, "Q", "q", null, "Q", ""], ["A", null]), ["Q"]);
  assert.deepEqual(missedLetters(undefined, []), []);
  assert.deepEqual(missedLetters("abc", []), []);
});

test("dominoes: yard bars at most 7, none without a boneyard or with a bad count", () => {
  assert.equal(yardBars({ count: 3 }), 3);
  assert.equal(yardBars({ count: 12 }), 7);
  assert.equal(yardBars(undefined), 0);
  assert.equal(yardBars({}), 0);
  assert.equal(yardBars({ count: "5" }), 0);
  assert.equal(yardBars({ count: -2 }), 0);
});

test("chess: a letter that is not a piece of the table draws the pawn, prototype names included", () => {
  const shapes = { K: "k", "": "p" };
  assert.equal(pieceShape(shapes, "K"), "k");
  assert.equal(pieceShape(shapes, "constructor"), "p");
  assert.equal(pieceShape(shapes, "__proto__"), "p");
  assert.equal(pieceShape(shapes, "X"), "p");
});

const src = readFileSync(new URL("./boards.tsx", import.meta.url), "utf8");
const bodyBlock = src.match(/CHESS_BODY: Record<string, string> = \{([\s\S]*?)\n\};/)?.[1] ?? "";
const BODY = new Map([...bodyBlock.matchAll(/^\s*(?:"([^"]*)"|(\w+)): "([^"]+)"/gm)].map((m) => [m[1] ?? m[2], m[3]]));

// The node's chess setup (relay/node/src/lib/tables_grid.ts newGrid): the back rank and the pawns.
const BACK = ["R", "N", "B", "Q", "K", "B", "N", "R"];

test("every letter the chess board can show has its own body, as the prototype draws it", () => {
  const cells: Record<string, { seat: number; piece: string }> = {};
  BACK.forEach((p, f) => { cells[`${"abcdefgh"[f]}1`] = { seat: 1, piece: p }; cells[`${"abcdefgh"[f]}2`] = { seat: 1, piece: "P" }; });
  const letters = new Set(squares({ cells, claim: null } as never, 1).filter((q) => q.stand !== "free").map((q) => q.letter));
  assert.equal(letters.size, 6, `six kinds on the board, got ${[...letters].join(",")}`);
  for (const l of letters) assert.ok(BODY.has(l), `boards.tsx CHESS_BODY has no body for "${l || "pawn"}": it would be drawn as a pawn`);
  const bodies = [...letters].map((l) => BODY.get(l));
  assert.equal(new Set(bodies).size, bodies.length, "two pieces share one body");
});

test("hangman as the prototype: gallows beside the missed letters and the word, the keyboard in the foot only to guess", () => {
  const hang = src.slice(src.indexOf("export function HangmanBoard"), src.indexOf("export function ReversiBoard"));
  assert.match(hang, /tg-hang-row[\s\S]*tg-gallows[\s\S]*tg-hang-side[\s\S]*tg-misses[\s\S]*tg-mask/, "gallows, misses and word are not one row");
  assert.match(hang, /h\.mode === "guess" && \(\s*\/\/[^\n]*\n\s*<InFoot><div className="tg-keys" data-hang=""/, "the keyboard is not in the foot, or shows out of turn");
});

test("dominoes show the boneyard as bars, one per bone left, at most seven", () => {
  // the count rule itself is yardBars' test above; here only that the board draws through it
  assert.match(src, /length: yardBars\(f\.boneyard\) \}, \(_, i\) => <span key=\{i\} className="tg-yard-bone"/, "the boneyard bars are not drawn by yardBars");
});

// 14.11: the setter's field has a count that follows the typed word; the slots row is the guesser's only, so the old
// setter branch inside it was dead (tsc TS2367)
test("hangman-word: the setter sees the letters typed counted, the slots are the guessed word's", () => {
  assert.match(src, /<Field [^\n]* value=\{word\} [^\n]*onChange=\{setWord\}[^\n]*data-testid="word-input"\s*count=\{<span data-testid="word-count">\{word\.trim\(\) \? say\("app\.table\.word_letters", \{ n: \[\.\.\.word\.trim\(\)\]\.length \}\) : ""\}<\/span>\}/,"the setter's count does not follow the typed word");
  assert.match(src, /\{h\.slots\.map\(\(c, i\) => <span key=\{i\} className="tg-slot"/, "the slots are not the guessed word's");
});

test("a chess piece stands in the board in place of its letter", () => {
  assert.match(src, /chess \? <ChessPiece letter=\{q\.letter\}/, "SquaresBoard draws the letter, not the piece");
});

test("the letters of the word game carry their own language, whatever the page's", () => {
  for (const at of ["tg-misses", "tg-mask", "tg-key-row"]) assert.match(src, new RegExp(`className="${at}" lang=\\{w\\.set \\|\\| undefined\\}`), at);
});
