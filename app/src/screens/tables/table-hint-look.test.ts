// docs/newdesign4 screens 165 dots-turn and 239 four-turn: on my move the other player's chip carries the game's
// rule of the move («close a box to move again», «drop in a column»); 173 «you must take» waits for the node (brief).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

test("moveHint: the rule of the move per game, from the set read in table-logic, both languages", async () => {
  const { moveHint, MOVE_HINT_KEYS } = await import("./table-logic.ts");
  assert.deepEqual(Object.keys(MOVE_HINT_KEYS), ["dots", "four", "chapayev", "hangman"]);
  const i18n = read("../../i18n.ts");
  for (const key of [...Object.values(MOVE_HINT_KEYS), "app.table.hint_reversi"]) assert.equal(i18n.split(`"${key}":`).length, 3, `${key} is not in both languages`);
  assert.deepEqual(moveHint("dots", {}, 1), { key: "app.table.hint_dots" });
  assert.equal(moveHint("checkers", {}, 1), null, "a hint the archive does not draw");
  // 173/181: the node's flags for the side to move (relay/node/src/lib/tables_rules.ts)
  assert.deepEqual(moveHint("checkers", { grid: { must: true } }, 1), { key: "app.table.hint_must_take" }, "173 «you must take» lost");
  assert.equal(moveHint("checkers", { grid: { must: false } }, 1), null, "«you must take» with no take due");
  assert.deepEqual(moveHint("chess", { grid: { check: true } }, 1), { key: "app.table.hint_check" }, "181 «check» lost");
  assert.equal(moveHint("chess", { grid: { check: false } }, 1), null, "«check» out of check");
  // 197: the guesser is told to guess; 199: the setter before the word has none; the setter while the other guesses none
  const word = (setter: number, mask: string | null) => ({ word: { setter, mask, alphabet: [], guessed: [], misses: 0, word: null, set: "en" } });
  assert.deepEqual(moveHint("hangman", word(2, "ka__"), 1), { key: "app.table.hint_hangman" });
  assert.equal(moveHint("hangman", word(1, null), 1), null, "the setter thinking a word is told to guess");
  assert.equal(moveHint("hangman", word(1, "ka__"), 1), null);
  assert.match(i18n, /"app\.table\.hint_hangman": "guess a letter"/, "the archive's English is lost");
});

test("Table.tsx shows moveHint on my move only", () => {
  const src = read("./Table.tsx");
  assert.match(src, /const hint = board\?\.turn === view\.seat && !ended && game \? moveHint\(game\.id, board\.state, view\.seat\) : null;/, "the hint is not tied to my move");
  assert.match(src, /<Seat testid="face-right" [^\n]*\s*note=\{nudge \? [^\n]* : hint \? <span data-testid="move-hint">\{say\(hint\.key, hint\.args\)\}<\/span> : undefined\} \/>/, "the hint is not shown on the other player's seat");
});

test("screen 231 reversi: the chip counts my legal squares, says nothing when I must pass", async () => {
  const { reversiChoices } = await import("./table-logic.ts");
  // the opening (relay newReversi with me low): c4, d3, e6, f5 — the archive's «good moves» are these
  const open = { grid: { cells: { d5: { seat: 1, piece: "O" }, e4: { seat: 1, piece: "O" }, d4: { seat: 2, piece: "O" }, e5: { seat: 2, piece: "O" } }, rules: "reversi" } };
  assert.equal(reversiChoices(open, 1), 4, "the opening has four moves");
  const pass = { grid: { cells: { a1: { seat: 2, piece: "O" }, b1: { seat: 2, piece: "O" } }, rules: "reversi" } };
  assert.equal(reversiChoices(pass, 1), 0, "a move found where I must pass");
  assert.equal(reversiChoices(null, 1), 0, "no grid, no count");
  const { moveHint } = await import("./table-logic.ts");
  assert.deepEqual(moveHint("reversi", open, 1), { key: "app.table.hint_reversi", args: { n: 4 } });
  assert.equal(moveHint("reversi", pass, 1), null, "a hint when I must pass");
  const i18n = read("../../i18n.ts");
  assert.equal(i18n.split('"app.table.hint_reversi":').length, 3, "hint_reversi is not in both languages");
  assert.match(i18n, /"app\.table\.hint_reversi": "\{n\} good moves"/, "the archive's English is lost");
});

test("screen 215 dominoes: the bone that fits both ends is named; one end or none says nothing", async () => {
  const { moveHint } = await import("./table-logic.ts");
  const at = (hand: string[], line: string[]) => ({ free: { hands: { "1": hand, "2": { count: 5 } }, boneyard: { count: 9 }, line } });
  assert.deepEqual(moveHint("dominoes", at(["5:5", "6:2"], ["6:3", "3:2"]), 1), { key: "app.table.hint_dominoes", args: { bone: "6·2" } }, "the archive's case");
  assert.equal(moveHint("dominoes", at(["6:1"], ["6:3", "3:2"]), 1), null, "one end only: the archive has no line");
  assert.equal(moveHint("dominoes", at(["6:2"], []), 1), null, "an empty line has no ends");
  const i18n = read("../../i18n.ts");
  assert.match(i18n, /"app\.table\.hint_dominoes": "place the \{bone\} on either end"/, "the archive's English is lost");
  assert.equal(i18n.split('"app.table.hint_dominoes":').length, 3, "hint_dominoes is not in both languages");
});

test("screen 189 durak: the defender is told the card to beat; the attacker, a beaten table, a watcher — nothing", async () => {
  const { moveHint } = await import("./table-logic.ts");
  const deck = (over: Record<string, unknown>) => ({ deck: { kind: "durak", hands: { "1": ["JH", "7C"], "2": { count: 5 } }, stock: { count: 12 }, trump: "QD", attacker: 2, defender: 1, table: [{ attack: "9H", beat: null }], ...over } });
  assert.deepEqual(moveHint("durak", deck({}), 1), { key: "app.table.hint_durak", args: { card: "9♥" } }, "the archive's case");
  assert.deepEqual(moveHint("durak", deck({ table: [{ attack: "6S", beat: "8S" }, { attack: "TC", beat: null }] }), 1)?.args, { card: "10♣" }, "the first card still to beat, 10 written whole");
  assert.equal(moveHint("durak", deck({ table: [{ attack: "9H", beat: "JH" }] }), 1), null, "all beaten: nothing to beat");
  assert.equal(moveHint("durak", deck({ attacker: 1, defender: 2 }), 1), null, "the attacker is told to beat");
  const i18n = read("../../i18n.ts");
  assert.match(i18n, /"app\.table\.hint_durak": "beat the \{card\} or take"/, "the archive's English is lost");
  assert.equal(i18n.split('"app.table.hint_durak":').length, 3, "hint_durak is not in both languages");
});

test("screens 206 tavli, 247 battleship, 257 poker: the line of the move from the board's state, the archive's English", async () => {
  const { moveHint } = await import("./table-logic.ts");
  assert.deepEqual(moveHint("backgammon", { dice: { rolled: [5, 3], claim: null } }, 1), { key: "app.table.hint_backgammon", args: { a: 5, b: 3 } });
  assert.equal(moveHint("backgammon", { dice: { rolled: null, claim: null } }, 1), null, "a line before the roll");
  assert.deepEqual(moveHint("battleship", { sea: { phase: "shoot", fleets: {}, shots: {} } }, 1), { key: "app.table.hint_battleship" });
  assert.equal(moveHint("battleship", { sea: { phase: "place", fleets: {}, shots: {} } }, 1), null, "«your shot» while placing");
  const poker = (over: Record<string, unknown>) => ({ poker: { chips: { "1": 500, "2": 460 }, bets: { "1": 0, "2": 40 }, current: 40, to_act: 1, button: 2, folded: [], holes: { "1": ["KH", "9C"] }, board: [], pot: 60, min_raise: 80, ...over } });
  assert.deepEqual(moveHint("poker", poker({}), 1), { key: "app.table.hint_poker", args: { n: 40 } }, "the archive's case");
  assert.deepEqual(moveHint("poker", poker({ chips: { "1": 25, "2": 460 } }), 1), { key: "app.table.hint_poker_call", args: { n: 25 } }, "a call never costs more than my stack");
  assert.equal(moveHint("poker", poker({ bets: { "1": 40, "2": 40 } }), 1), null, "nothing owed: no «call»");
  assert.equal(moveHint("poker", poker({ to_act: 2 }), 1), null, "not my act");
  const i18n = read("../../i18n.ts");
  for (const [k, en] of [["hint_backgammon", "you rolled {a} · {b}"], ["hint_battleship", "your shot"], ["hint_poker", "call {n} or raise"]]) {
    assert.ok(i18n.includes(`"app.table.${k}": "${en}"`), `${k}: the archive's English is lost`);
    assert.equal(i18n.split(`"app.table.${k}":`).length, 3, `${k} is not in both languages`);
  }
});

test("screen 199 hangman-word: the count of letters typed under the word being set, the archive's English", () => {
  const b = read("./boards.tsx");
  assert.match(b, /count=\{<span data-testid="word-count">\{word\.trim\(\) \? say\("app\.table\.word_letters", \{ n: \[\.\.\.word\.trim\(\)\]\.length \}\) : ""\}<\/span>\}/, "no count of letters while setting");
  assert.match(read("../../rw/field.tsx"), /\{count !== undefined && <span [^>]*>\{count\}<\/span>\}/, "rw/field.tsx: the field does not show its count");
  // the set mode is screen 199: title, field, count, rule — the words in both languages
  assert.match(b, /h\.mode === "set" \? \(\s*<div [^\n]*data-testid="hangman-set">\s*<h2 [^\n]*say\("app\.table\.word_title"\)\}<\/h2>\s*<Field [\s\S]*?data-testid="word-input"[\s\S]*?say\("app\.table\.word_rule"\)/, "setting the word has no title, field or rule");
  const i18n = read("../../i18n.ts");
  assert.match(i18n, /"app\.table\.word_letters": "\{n\} letters"/, "the archive's English is lost");
  assert.equal(i18n.split('"app.table.word_letters":').length, 3, "word_letters is not in both languages");
  for (const [k, en] of [["word_title", "Think of a word"], ["word_rule", "One word, 4–12 letters, no names"]]) {
    assert.ok(i18n.includes(`"app.table.${k}": "${en}"`), `${k}: the archive's English is lost`);
    assert.equal(i18n.split(`"app.table.${k}":`).length, 3, `${k} is not in both languages`);
  }
});

test("screen 259 poker raise: ½ pot, pot, all in — held between the least raise and my stack", async () => {
  const { raisePresets } = await import("./poker-logic.ts");
  assert.deepEqual(raisePresets(240, 40, 520), [{ id: "half", to: 120 }, { id: "pot", to: 240 }, { id: "all", to: 520 }], "the archive's case");
  assert.deepEqual(raisePresets(60, 40, 520).map((r) => r.to), [40, 60, 520], "½ pot under the least raise is the least raise");
  assert.deepEqual(raisePresets(900, 40, 300).map((r) => r.to), [300, 300, 300], "over my stack is my stack");
  const b = read("./boards-poker.tsx");
  assert.match(b, /raisePresets\(p\.pot, v\.minRaise, most\)\.map\(\(r\) => <Chip [^\n]*on=\{raise === r\.to\} onClick=\{\(\) => setRaise\(r\.to\)\}[^\n]*data-testid=\{`raise-\$\{r\.id\}`\}/, "the presets do not set the slider");
  const i18n = read("../../i18n.ts");
  for (const [k, en] of [["raise_half", "½ pot"], ["raise_pot", "pot"], ["raise_all", "all in"]]) {
    assert.ok(i18n.includes(`"app.poker.${k}": "${en}"`), `${k}: the archive's English is lost`);
    assert.equal(i18n.split(`"app.poker.${k}":`).length, 3, `${k} is not in both languages`);
  }
});

test("257 poker: a stack under the least raise is told «call N», not «or raise» (review panel 12.11)", async () => {
  const { moveHint } = await import("./table-logic.ts");
  const base = { bets: { "1": 0, "2": 40 }, current: 40, to_act: 1, button: 2, folded: [], holes: { "1": ["KH", "9C"] }, board: [], pot: 60, min_raise: 80 };
  assert.deepEqual(moveHint("poker", { poker: { ...base, chips: { "1": 500, "2": 460 } } }, 1), { key: "app.table.hint_poker", args: { n: 40 } }, "a full stack can raise");
  assert.deepEqual(moveHint("poker", { poker: { ...base, chips: { "1": 30, "2": 460 } } }, 1), { key: "app.table.hint_poker_call", args: { n: 30 } }, "30 chips under a raise of 80: no «or raise»");
});

test("199 hangman: the word is 4 to 12 letters, as the archive and the node (owner 12.11)", () => {
  const src = readFileSync(new URL("./boards.tsx", import.meta.url), "utf8");
  assert.ok(src.includes("maxLength={12}"), "the field takes at most 12");
  assert.ok(src.includes('disabled={[...word.trim()].length < 4} data-testid="word-go"'), "«Set» is off under 4 letters");
});

test("90/91 confirm moves (owner 12.11, every board): the device's choice wins, else a narrow screen asks first", async () => {
  const { confirmMovesOn } = await import("./table-logic.ts");
  assert.equal(confirmMovesOn(null, true), true, "a phone asks first, as the archive");
  assert.equal(confirmMovesOn(null, false), false, "a wide screen sends at once");
  assert.equal(confirmMovesOn("off", true), false, "the person turned it off");
  assert.equal(confirmMovesOn("on", false), true, "the person turned it on");
  const src = read("./Table.tsx");
  assert.ok(src.includes("const onMove = canMove ? (m: unknown) => (confirmOn ? setHeld({ m }) : send(m)) : undefined;"), "every board's move goes through the hold");
  for (const id of ["move-held", "move-undo", "move-confirm", "menu-confirm"]) assert.ok(src.includes(`"${id}"`), id);
});
