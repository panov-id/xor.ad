// T-068, T-090 (docs/design/canvas/redesign/src/tables.html chat-game-board): from the tablet (820) up a game of the talk (stage playing/over)
// is a page beside the menu, headed «Game · <game>», with no conversation bar, and «Back to talk» is onHide. The path is ChatPane
// with ChatGamePane in its `game` slot — the real talk (Chat.tsx) and the stand (chat-stand.tsx) both go through it.
// Checked on the source (the runner is node:test over .ts, no DOM, as subscreen-rail.test.ts).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { GAMES } from "../../../depth/core/new_table.ts";
import { STAND_GAMES } from "./chat-stand-games.ts";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
const chat = read("./Chat.tsx");
const game = read("./chat-game.tsx");

test("the stand and the real talk reach the game through ChatPane's game slot", () => {
  assert.match(read("./chat-stand.tsx"), /<ChatPane [^>]*game=\{game\}/, "the stand does not draw the game in ChatPane's slot");
  assert.match(chat, /<ChatPane view=\{view\}[\s\S]*? game=\{view\.gameOpen && !hidden \? <ChatGame /, "Chat does not give ChatPane the game");
});

test("ChatPane on the tablet stands beside the menu and tells the game it is there", () => {
  assert.match(chat, /<RwScreen name="chat" title=\{row\.name\} tab=\{alone \? undefined : "chats"\} sub /, "the talk's screen has no menu: the game page has none to stand beside");
  assert.match(chat, /<OverlayCtx\.Provider value=\{\{ el: overEl, bar, onMore: actions\.onMore, rail: frame === "screen" && tablet && !desk \}\}>/, "the tablet frame does not tell the game it has a menu, or the pane and the phone say they have");
  assert.match(read("./chat-game.tsx"), /\{host && !desk && <Round icon="more" [^>]*onClick=\{host\.onMore\}/, "a tablet's game head has lost the talk's «…»");
  assert.match(chat, /<div className="k-ch-over" ref=\{setOverEl\}>/, "the game has nowhere to be drawn");
});

test("the game page: from the tablet up its own head «Game · <game>», not the conversation's bar; the peer is on their seat; «Back to talk» is onHide", () => {
  assert.match(game, /const wide = useMinWidth\("--bp-tablet"\);/, "the page is not tied to the tablet's width");
  const board = game.slice(game.indexOf("// a game on, or over: the two players"), game.indexOf("/** The chat's game held for the screen"));
  assert.ok(board.length > 0 && board.length < game.length, "the board's part was not found");
  assert.match(board, /\{host && !wide && !desk \? host\.bar\(actions\.onHide, say\("app\.game\.to_chat"\), false\) : \(\s*<header /, "the page or the desktop's column draws the conversation's bar (name, ring)");
  assert.match(board, /<h1 [^\n]*data-testid="game-title">[^\n]*say\("app\.game\.title", \{ game: gameName\(view\.set\) \}\)/, "the head does not name the game");
  assert.match(board, /<Seat up=\{theirsUp\} name=\{peer\} /, "nothing on the page says with whom the game is");
  assert.match(board, /<Round icon="back" label=\{say\("app\.game\.to_chat"\)\} onClick=\{actions\.onHide\} data-testid="game-back"/, "the head's back is not onHide");
  assert.match(board, /<Button [^\n]*onClick=\{actions\.onHide\} data-testid="game-hide">\{say\("app\.game\.to_chat"\)\}<\/Button>/, "«Back to talk» is not drawn, or does not call onHide");
});

test("the head's words: en «Game · <game>», ru «Игра · <game>»; the page takes no room for the menu", () => {
  const dict = read("../i18n.ts");
  assert.match(dict, /"app\.game\.title": "Game · \{game\}"/, "no en «Game · {game}»");
  assert.match(dict, /"app\.game\.title": "Игра · \{game\}"/, "no ru «Игра · {game}»");
  // the overlay is in the pane, beside the menu already: the page leaves no room of its own
  assert.match(read("./rw-talks.css"), /\.rw-pane \.k-ch-over > \.k-ch-full \{ left: 0; padding: 0;/, "the page leaves the menu's room twice");
});

// T-082 F28/F44/F45: the board's turn buttons stand in the foot (under the field they were cut off) and the field is capped by the
// panel's height; F128: at the desktop the twelve tiles have a fixed height, so the name and «Offer» stay on the window.
test("a talk's board: its buttons land in the foot", () => {
  assert.match(game, /<Foot className="rw-tables-foot">(?:(?!<\/Foot>)[\s\S])*<div className="[^"]*\brw-tables-acts\b[^"]*" ref=\{setFoot\} data-testid="game-acts" \/>/, "the game's foot has no slot for the board's buttons");
  assert.match(game, /<FootSlot\.Provider value=\{foot\}>(?:(?!<\/FootSlot\.Provider>)[\s\S])*<GameBoard /, "the board is not given the foot: «roll» stays under the field and is cut off");
});

test("a talk's board: every game's field is capped by the panel's height", () => {
  const css = read("../../tokens/kit.css");
  assert.match(css, /\.k-gp-board:has\(> \.chg-board\) \{ container-type: size; \}/, "the panel's height cannot be asked for: cqh means nothing");
  assert.match(css, /\.k-gp-board > \.chg-board \{[^}]*width: min\(100%, \(100cqh - var\(--chg-extra\)\) \* var\(--chg-ratio\)\)/, "the field is not capped by the height: the board is cut below");
  assert.match(css, /\.chg-board\[data-set="four"\] \{ --chg-ratio: 1\.1379; \}/, "four in a row is capped as a square");
  assert.match(css, /\.chg-board\[data-class="dice"\] \{ --chg-ratio: 0\.6346;/, "the tall backgammon field is capped as a square");
  assert.match(css, /\.chg-board \.tg-bg-svg \{ max-height: none; \}/, "backgammon keeps the window's cap, not the panel's");
});

// T-082.7.12: all twelve boards of a talk are on the stand, and what the frames of them found stays fixed.
test("a talk's board: the stand has a position, my move, of every game a talk offers", () => {
  const part: Record<string, string> = { dots: "dots", checkers: "grid", chess: "grid", durak: "deck", hangman: "word", backgammon: "dice", dominoes: "free", chapayev: "physics", reversi: "grid", four: "grid", battleship: "sea", poker: "poker" };
  const offered = GAMES.filter((g) => g.seats.includes(2));
  assert.equal(offered.length, 12, "a talk offers another number of games than the stand was made for");
  for (const g of offered) {
    const at = STAND_GAMES[g.sets[0]];
    assert.ok(at, `no stand position of «${g.id}» (set ${g.sets[0]})`);
    assert.equal(at.board?.turn, at.your_seat, `«${g.id}»: not my move, the foot's buttons are not drawn`);
    assert.ok(at.board?.state[part[g.id]], `«${g.id}»: the position has no «${part[g.id]}» part, the board is empty`);
  }
});

test("a talk's board: what a game keeps under its panel is there (poker's actions, take and done, the fleet's placing)", () => {
  assert.match(game, /<BoardUnder klass=\{game\.class\}[^>]*onMove=\{movesIn\(state, onMove\)\} \/>/, "poker in a talk has no button to move with");
});

test("a talk's board: dots are named by the game, not by a word there is none of", () => {
  assert.ok(game.includes('? "web.class.dots" : `web.set.${set}`'), "the head says «Web.set.3x3»");
});

test("backgammon's roll says what it does", () => {
  assert.match(read("./tables/boards.tsx"), /<Button icon=\{step === "roll" \? "dice" : "check"\} onClick=\{send\} data-testid=\{step\}>\{capital\(say\(step === "roll" \? "web\.table\.roll" : "web\.table\.moved"\), LANG\)\}<\/Button>/, "the key is a die with no word");
  assert.match(read("../../tokens/rw.css"), /\.rw-btn \{ [^}]*display: flex; align-items: center;/, "the word does not stand beside the die");
});

test("a talk's board: dots fill the column, dominoes wrap, the fleet's pill is under the seas", () => {
  const css = read("../../tokens/kit.css");
  assert.match(css, /\.chg-board \.tg-dots \{ --tg-dot-pitch: calc\(\(100cqw /, "the dots keep the table's pitch: a small field in a corner");
  assert.match(css, /\.chg-board :is\(\.tg-dline, \.tg-hand\) \{ flex-wrap: wrap;/, "bones are cut at the board's edge");
  assert.match(css, /\.chg-board \.tg-sea-two \[data-testid="fleet-pill"\] \{ position: static !important;/, "«My fleet» lies over the seas");
});

test("a hit in the other's sea is drawn in the text's ink, not white on the light tile", () => {
  assert.match(read("../../tokens/kit.css"), /\.tg-shot \{ --x-ink: var\(--text\); \}/, "a hit is a white cross on a light sea");
});

test("chat-game: a tile says its game at every width, and is 92 px high at the desktop", () => {
  const css = read("../../tokens/wide.css");
  assert.match(css, /^\[data-nd4="chat-game"\] \[role="radiogroup"\] > \[role="radio"\]::after \{ content: attr\(aria-label\);/m, "the game's name is under a width's condition: the phone and the tablet have icons only");
  assert.match(css, /\[data-nd4="chat-game"\] \[role="radiogroup"\] > \[role="radio"\] \{ aspect-ratio: auto !important; height: 92p[x];/, "the tiles grow with the pane again: «Offer» leaves the window");
  assert.match(css, /\[role="radio"\]::after \{ content: attr\(aria-label\);/, "a tile says no game");
});
