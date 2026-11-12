// docs/newdesign4 screen 167 `dots-summary`: under my result card the archive's three rows — rematch, keep talking,
// other tables (nd4/screens/game-over-row.gen.tsx; family in nd4-families/game.py).
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
const FAMILIES = readdirSync(new URL("../../nd4/screens/", import.meta.url)).filter((f) => f.endsWith(".gen.tsx"))
  .filter((f) => /kypros-phone\.html screen 167 \(family /.test(read(`../../nd4/screens/${f}`).split("\n")[0])).map((f) => f.replace(".gen.tsx", "")).sort();

test("screen 167: one family, its slots, no archive text", () => {
  assert.deepEqual(FAMILIES, ["game-over-row"]);
  const g = read("../../nd4/screens/game-over-row.gen.tsx").split("\n").slice(1).join("\n");
  for (const s of ["{p.icon}", "{p.title}", "{p.line}", "{p.chev}", "onClick={p.onPick}", "over-${p.id}"]) assert.ok(g.includes(s), `game-over-row lost ${s}`);
  assert.doesNotMatch(g, /Rematch|same table|Keep talking|Other tables/, "archive text left in game-over-row");
});

test("Table.tsx: the three rows under my result — rematch proposes, talk opens the sheet below desk, tables goes back", () => {
  const src = read("./Table.tsx");
  assert.ok(src.includes('nd4/screens/game-over-row.gen"'), "Table.tsx does not use game-over-row");
  assert.match(src, /\{banner && view\.is_playing && <GameOverRowScreen id="rematch"[^\n]*onPick=\{\(\) => void act\(\(\) => tables\.propose\(tableId, "rematch"\)\)\} \/>\}/, "«Rematch» does not propose the round");
  assert.match(src, /\{banner && view\.is_playing && !desk && <GameOverRowScreen id="talk"[^\n]*onPick=\{\(\) => setTalk\(true\)\} \/>\}/, "«Keep talking» does not open the talk below desk");
  assert.match(src, /\{banner && view\.is_playing && <GameOverRowScreen id="tables"[^\n]*onPick=\{onBack\} \/>\}/, "«Other tables» does not go to the list");
});

test("the board panel centres safely: a result taller than the panel is not cut at the top (shot 390, 12.11)", () => {
  const css = readFileSync(new URL("../../../tokens/kit.css", import.meta.url), "utf8");
  assert.match(css, /\.k-gp-board \{ justify-content: safe center; overflow: auto; \}/, "the board panel centres unsafely: the result card is cut above");
});

test("the other games' summaries 175 … 260 are 167 in other words: game-over-row names all twelve", () => {
  const head = read("../../nd4/screens/game-over-row.gen.tsx").split("\n")[0];
  assert.match(head, /\(family game-over-row: 167, 175, 183, 191, 200, 209, 217, 225, 233, 241, 251, 260\)/, "game-over-row does not name the twins of 167");
});
