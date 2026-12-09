// docs/newdesign4 screen 172 `checkers-wait`: my own table before a neighbour sits — the light «free seat» chip and the status
// row «Waiting for a neighbour» (nd4/screens/game-wait.gen.tsx, game-seat-free.gen.tsx; families in nd4-families/game.py).
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
const body = (f: string) => read(f).split("\n").slice(1).join("\n");
// the set from the generator's output: every file whose header says it was cut from screen 172
const FAMILIES = readdirSync(new URL("../../nd4/screens/", import.meta.url)).filter((f) => f.endsWith(".gen.tsx"))
  .filter((f) => /kypros-phone\.html screen 172 \(family /.test(read(`../../nd4/screens/${f}`).split("\n")[0])).map((f) => f.replace(".gen.tsx", "")).sort();

test("screen 172: two families, each with its slots and no archive text", () => {
  assert.deepEqual(FAMILIES, ["game-seat-free", "game-wait"]);
  const slots: Record<string, string[]> = { "game-wait": ['data-testid="table-waiting"', "{p.icon}", "{p.title}", "{p.line}"], "game-seat-free": ['data-testid="seat-free"', "{p.icon}", "{p.label}"] };
  for (const f of FAMILIES) {
    const g = body(`../../nd4/screens/${f}.gen.tsx`);
    for (const s of slots[f]) assert.ok(g.includes(s), `${f} lost ${s}`);
    assert.doesNotMatch(g, /Waiting for a neighbour|free seat|1 km|1 h 40/, `archive text left in ${f}`);
  }
});

test("Table.tsx draws screen 172 when I play alone: the free seat and the waiting row with the game's name", () => {
  const src = read("./Table.tsx");
  for (const f of FAMILIES) assert.ok(src.includes(`nd4/screens/${f}.gen"`), `Table.tsx does not use ${f}`);
  assert.match(src, /\{!right && view\.is_playing && <GameSeatFreeScreen /, "no free seat when nobody sits across");
  assert.match(src, /<GameWaitScreen icon=\{<NdIcon name="hourglass" \/>\} title=\{say\("app\.table\.wait_title"\)\} line=\{waitLine\(view, Date\.now\(\) \/ 1000, say\)\} \/>/, "the waiting row lost its words or its line of radius and time");
  assert.doesNotMatch(src, /not in the table's view/, "the stale comment about the line stayed");
  assert.match(src, /const alone = playing\.length < 2;/, "the start screen does not know I sit alone");
  assert.match(src, /head=\{free > 0 && \(view\.seat_count \?\? 2\) > 2 \? say\("app\.table\.wait_more", \{ n: free \}\) : say\(alone \? "app\.table\.wait_title" : "app\.start\.head"\)\}/, "alone, the start screen still says «All seats taken»");
  assert.match(src, /\.concat\(alone \? \[<GameSeatFreeScreen /, "alone, the start screen has no free seat");
  assert.match(src, /readyOff=\{\(alone && !asks\) \|\| \(!!pending && !proposed\)\}/, "alone, «Ready» stays on");
});

test("screens 164 dots and 238 four in a row («yours», waiting) are 172 in another game: game-wait names them", () => {
  const head = readFileSync(new URL("../../nd4/screens/game-wait.gen.tsx", import.meta.url), "utf8").split("\n")[0];
  assert.match(head, /\(family game-wait: 164, 172, 196, 205, 214, 230, 238, 246\)/, "game-wait does not name 164 and 238");
});
