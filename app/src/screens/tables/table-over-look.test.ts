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

// xor.ad#0002: the archive's game chips (s223 phone, tablet, laptop) read «You» on my seat, not my name
test("Table.tsx: my game chip says «You» as in every archive *-turn and *-over sheet that has the players' chips", () => {
  const src = read("./Table.tsx");
  const raw = new URL("../../nd4/raw/", import.meta.url);
  // table-solo-*: the puzzle has no players' chips (the laptop names show in the talk pane only)
  const sheets = readdirSync(raw).filter((f) => /-(turn|over)-(phone|tablet|laptop)\.gen\.tsx$/.test(f) && !f.includes("table-solo"));
  const named = sheets.filter((f) => />(Alex|Nikos)</.test(readFileSync(new URL(f, raw), "utf8")));   // sheets with the players' chips
  assert.ok(named.length >= 72, `only ${named.length} turn/over sheets with chips; the set shrank`);
  const off = named.filter((f) => !readFileSync(new URL(f, raw), "utf8").includes(">You<"));
  assert.deepEqual(off, [], `archive sheets whose chip is not «You»: ${off.join(", ")}`);
  assert.match(src, /testid="face-left" name=\{left\.seat === view\.seat \? say\("app\.start\.you"\) : left\.name \|\| "\?"\}/, "my game chip shows my name instead of «You»");
});

// xor.ad#0001 (two screens at the round's end, SCREENS_spec.md:653): the three rows stand on the summary only, not on the over banner
test("Table.tsx: the three rows under my result, on the summary only — rematch proposes, talk opens the sheet below desk, tables goes back", () => {
  const src = read("./Table.tsx");
  assert.ok(src.includes('nd4/screens/game-over-row.gen"'), "Table.tsx does not use game-over-row");
  assert.match(src, /\{banner && summary && view\.is_playing && <GameOverRowScreen id="rematch"[^\n]*onPick=\{\(\) => void act\(\(\) => tables\.propose\(tableId, "rematch"\)\)\} \/>\}/, "«Rematch» is not on the summary only, or does not propose the round");
  assert.match(src, /\{banner && summary && view\.is_playing && !desk && <GameOverRowScreen id="talk"[^\n]*onPick=\{\(\) => setTalk\(true\)\} \/>\}/, "«Keep talking» is not on the summary only, or does not open the talk below desk");
  assert.match(src, /\{banner && summary && view\.is_playing && <GameOverRowScreen id="tables"[^\n]*onPick=\{onBack\} \/>\}/, "«Other tables» is not on the summary only, or does not go to the list");
});

test("the board panel centres safely: a result taller than the panel is not cut at the top (shot 390, 12.11)", () => {
  const css = readFileSync(new URL("../../../tokens/kit.css", import.meta.url), "utf8");
  assert.match(css, /\.k-gp-board \{ justify-content: safe center; overflow: auto; \}/, "the board panel centres unsafely: the result card is cut above");
});

test("the other games' summaries 175 … 260 are 167 in other words: game-over-row names all twelve", () => {
  const head = read("../../nd4/screens/game-over-row.gen.tsx").split("\n")[0];
  assert.match(head, /\(family game-over-row: 167, 175, 183, 191, 200, 209, 217, 225, 233, 241, 251, 260\)/, "game-over-row does not name the twins of 167");
});
