// The game's parts of the talk (118 chat-game, 119 chat-offer) and its menu are the redesign's (T-090, docs/design/canvas/redesign/src/tables.html
// chat-game, chat-game-waiting, chat-game-offer): screens/chat-game.tsx, tables/parts.tsx, chat-menu.tsx.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { GAMES } from "../../../../depth/core/new_table.ts";

const read = (p: string | URL) => readFileSync(p, "utf8");
const screen = (f: string) => read(new URL(`../../screens/${f}`, import.meta.url));
const game = screen("chat-game.tsx"), parts = screen("tables/parts.tsx");

// the archive's screen -> what the app draws of it now
const DRAWN: Record<number, RegExp[]> = {
  118: [/if \(stage\.at === "none"\) \{[\s\S]*?<GameTiles ids=\{CHAT_GAMES\.map\(\(g\) => g\.id\)\}[^\n]* on=\{chosen\.id\} onPick=\{setPick\}/],
  119: [
    /\{stage\.mine \? \(\s*<Card [^>]*>[\s\S]*?data-testid="game-waiting">\{say\("app\.game\.waiting"\)\}/,
    /\) : \(\s*<Card [^>]*data-testid="game-offer">[\s\S]*?say\("app\.game\.offered", \{ name: peer, game: gameName\(stage\.set\) \}\)/,
  ],
};
test("talks: the picker and the proposal are drawn by the redesign's parts, not by the archive's components", () => {
  assert.doesNotMatch(game, /nd4\//, "chat-game.tsx draws the archive's component again");
  for (const [n, drawn] of Object.entries(DRAWN)) for (const re of drawn) assert.match(game, re, `screen ${n} is not drawn`);
});

test("talks: the menu, the question and the picker carry the ids the crowd clicks", () => {
  const menu = screen("chat-menu.tsx");
  assert.match(menu, /<Sheet [^\n]*onClose=\{actions\.onClose\} closeTestid="menu-close">\n\s*<div [^\n]*data-testid="chat-actions" data-step=\{step\}>/, "the menu's sheet does not close, or lost its step");
  assert.equal(menu.split('data-testid="chat-menu"').length - 1, 2, "the menu and the span are not marked chat-menu");
  assert.match(menu, /<Top onBack=\{onCancel\} backTestid="menu-back" \/>/, "the question has no back");
  assert.match(game, /<GameTiles [^\n]*testid=\{\(id\) => `game-pick-\$\{id\}`\}/, "the picker's tiles lost game-pick-<id>");
  assert.match(parts, /onClick=\{\(\) => onPick\(id\)\} data-testid=\{testid\(id\)\}/, "a tile does not take the id it is given, or picks nothing");
  assert.match(game, /<Top [^\n]*onBack=\{actions\.onHide\}[^\n]*backTestid="game-hide"/, "the picker does not close");
  assert.match(game, /wait=\{busy\} onClick=\{\(\) => actions\.onPropose\(\{ class: chosen\.klass, set: chosen\.sets\[0\] \}\)\} data-testid="game-propose"/, "«Offer» does not propose the chosen game, or proposes twice");
  assert.match(game, /off=\{busy\} onClick=\{\(\) => actions\.onAnswer\(true\)\} data-testid="game-accept"/, "game-accept is gone from the card, or fires while busy");
  assert.match(game, /off=\{busy\} onClick=\{\(\) => actions\.onAnswer\(false\)\} data-testid="game-decline"/, "game-decline is gone from the card, or fires while busy");
});

test("talks: the picker tiles are the games the app offers, no more, no fewer", () => {
  const ids = [...(parts.match(/TILE_IDS = \[([^\]]*)\]/)?.[1] ?? "").matchAll(/"(\w+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length, "a game has two tiles");
  assert.deepEqual([...ids].sort(), GAMES.map((g) => g.id).sort(), "TILE_IDS and the node's games differ");
  assert.match(game, /const CHAT_GAMES: Game\[\] = TILE_IDS\.map\([^\n]*\.filter\(\(g\) => g\.seats\.includes\(2\)\);/, "the picker is not the tiles of the games two can play");
  // each tile has a drawing of its own: gameIcon's name is in the prototype's set
  assert.match(screen("tables/table-row.tsx"), /`g-\$\{id === "backgammon" \? "tavli" : id === "dominoes" \? "domino" : id \?\? "dots"\}`/, "gameIcon names the drawings otherwise than this test reads them");
  const icons = read(new URL("../../shell/proto-icons.gen.ts", import.meta.url));
  for (const id of ids) assert.ok(icons.includes(`"g-${id === "backgammon" ? "tavli" : id === "dominoes" ? "domino" : id}":`), `${id} has no tile look`);
});
