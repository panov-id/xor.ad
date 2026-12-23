// T-068 (owner 13.12, docs/newdesign4 120 chat-game-board): on the tablet (820) a game of the talk (stage playing/over) is a page
// beside RailTablet, headed «<game> with <peer>», with no conversation bar, and «Back to talk» is onHide. The path is ChatPane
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

test("ChatPane on the tablet draws RailTablet (active: chats) and tells the game it is there", () => {
  const branch = chat.slice(chat.indexOf('if (frame === "screen" && drawing === "tablet")'));
  const end = branch.indexOf("</OverlayCtx.Provider>");
  const tablet = branch.slice(0, end);
  assert.match(tablet, /<RailTablet active="chats" \/>/, "the tablet's talk draws no RailTablet: the game page has no rail to stand beside");
  assert.match(tablet, /<OverlayCtx\.Provider value=\{\{ el: overEl, bar, rail: true \}\}>/, "the tablet frame does not tell the game it has a rail");
  assert.match(tablet, /\{overlay\}/, "the game's overlay is not in the tablet frame");
});

test("the game page: on the tablet with a rail, its own head «<game> with <peer>», not the conversation's bar; «Back to talk» is onHide", () => {
  assert.match(game, /const page = host\?\.rail === true && drawing === "tablet";/, "the page is not tied to the tablet's frame with a rail");
  const board = game.slice(game.indexOf("// a game on, or over (chat-game-board)"), game.indexOf("/** The chat's game held for the screen"));
  assert.match(board, /data-page=\{page \? "rail" : undefined\}/, "the page is not marked for the rail's room");
  assert.match(board, /\{host && !page && !desk \? host\.bar\(actions\.onHide, say\("app\.game\.to_chat"\), false\) : \(/, "the page or the desktop's column draws the conversation's bar (name, ring)");
  assert.match(board, /say\(page \? "app\.game\.with" : "app\.game\.title", \{ game: gameName\(view\.set\), name: peer \}\)/, "the head is not «<game> with <peer>»");
  assert.match(board, /aria-label=\{say\("app\.game\.to_chat"\)\} onClick=\{actions\.onHide\} data-testid="game-back"/, "the head's back is not onHide");
  assert.match(board, /data-testid="game-hide"><NdIcon name="talks" \/><span>\{say\("app\.game\.to_chat"\)\}<\/span>/, "«Back to talk» is not drawn");
  assert.match(board, /onClick=\{actions\.onHide\} data-testid="game-hide"/, "«Back to talk» does not call onHide");
});

test("the head's words: en «<game> with <peer>», ru «<game> с <peer>»; the page leaves the rail room; the phone and the laptop keep their bar", () => {
  const dict = read("../i18n.ts");
  assert.match(dict, /"app\.game\.with": "\{game\} with \{name\}"/, "no en «{game} with {name}»");
  assert.match(dict, /"app\.game\.with": "\{game\} с \{name\}"/, "no ru «{game} с {name}»");
  assert.match(read("../../tokens/kit.css"), /\.k-ch-full\[data-page="rail"\] \{ left: 96px;/, "the page does not start right of the rail");
  // only the tablet's ChatPane branch gives `rail`: the pane (laptop) and the phone's screen give none
  assert.equal(chat.split("rail: true").length, 2, "rail: true is given somewhere besides the tablet's screen branch");
});

// T-082 F28/F44/F45: the board's turn buttons stand in the foot (under the field they were cut off) and the field is capped by the
// panel's height; F128: at the desktop the twelve tiles have a fixed height, so the name and «Offer» stay on the window.
test("a talk's board: its buttons land in the foot", () => {
  assert.match(game, /<div className="k-tb-acts" ref=\{setFoot\} data-testid="game-acts" \/>/, "the game's foot has no slot for the board's buttons");
  assert.match(game, /<FootSlot\.Provider value=\{foot\}>\s*<GameBoard /, "the board is not given the foot: «roll» stays under the field and is cut off");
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
  assert.match(read("./tables/boards.tsx"), /\{step === "roll" && <span>\{say\("web\.table\.roll"\)\}<\/span>\}/, "the key is a die with no word");
  assert.match(read("../../tokens/kit.css"), /\.k-tb-key:has\(> span\) \{ grid-auto-flow: column;/, "the word does not stand beside the die");
});

test("a talk's board: dots fill the column, dominoes wrap, the fleet's pill is under the seas", () => {
  const css = read("../../tokens/kit.css");
  assert.match(css, /\.chg-board \.tg-dots \{ --tg-dot-pitch: calc\(\(100cqw /, "the dots keep the table's pitch: a small field in a corner");
  assert.match(css, /\.chg-board :is\(\.tg-dline, \.tg-hand\) \{ flex-wrap: wrap;/, "bones are cut at the board's edge");
  assert.match(css, /\.chg-board \.tg-sea-two \[data-testid="fleet-pill"\] \{ position: static !important;/, "«My fleet» lies over the seas");
});

test("a screen over a talk in the pane takes the pane's corners (they were painted black)", () => {
  assert.match(read("../../tokens/kit.css"), /\.k-ch-pane \.k-ch-over > \.k-ch-full \{ border-radius: var\(--r-card\); overflow: hidden; \}/, "the picker's corners in the pane are square again");
});

test("a hit in the other's sea is drawn in the text's ink, not white on the light tile", () => {
  assert.match(read("../../tokens/kit.css"), /\.tg-shot \{ --x-ink: var\(--text\); \}/, "a hit is a white cross on a light sea");
});

test("chat-game: a tile says its game at every width, and is 92 px high at the desktop", () => {
  const css = read("../../tokens/wide.css");
  assert.match(css, /^\[data-nd4="chat-game"\] \[role="radiogroup"\] > \[role="radio"\]::after \{ content: attr\(aria-label\);/m, "the game's name is under a width's condition: the phone and the tablet have icons only");
  assert.match(css, /\[data-nd4="chat-game"\] \[role="radiogroup"\] > \[role="radio"\] \{ aspect-ratio: auto !important; height: 92px;/, "the tiles grow with the pane again: «Offer» leaves the window");
  assert.match(css, /\[role="radio"\]::after \{ content: attr\(aria-label\);/, "a tile says no game");
});
