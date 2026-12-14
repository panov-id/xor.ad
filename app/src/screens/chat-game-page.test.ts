// T-068 (owner 13.12, docs/newdesign4 120 chat-game-board): on the tablet (820) a game of the talk (stage playing/over) is a page
// beside RailTablet, headed «<game> with <peer>», with no conversation bar, and «Back to talk» is onHide. The path is ChatPane
// with ChatGamePane in its `game` slot — the real talk (Chat.tsx) and the stand (chat-stand.tsx) both go through it.
// Checked on the source (the runner is node:test over .ts, no DOM, as subscreen-rail.test.ts).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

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
  assert.match(board, /\{host && !page \? host\.bar\(actions\.onHide, say\("app\.game\.to_chat"\), false\) : \(/, "the page still draws the conversation's bar (name, ring)");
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
