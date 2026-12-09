// docs/newdesign4 screen 160 `dots-start`: before the first move a player sees the archive's generated body
// (nd4/screens/table-start.gen.tsx, made by render_table_start in scripts/design/nd4-extract.py): the seats, the game,
// the time of a move, «Rules», «Leave» and «Ready». What the node lacks (a lot for the first move, a countdown) stays hidden.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

test("screen 160: the generated body keeps its ids, the hidden lines are slots, no archive text", () => {
  const g = read("../../nd4/screens/table-start.gen.tsx"), body = g.split("\n").slice(1).join("\n");
  for (const id of ["table-start", "start-head", "start-kind", "start-time", "start-rules", "start-leave", "start-game"])
    assert.match(g, new RegExp(`data-testid="${id}"`), `screen 160 lost ${id}`);
  assert.match(g, /\{p\.hasFirst && /, "«You start» is not behind a flag");
  assert.match(g, /\{p\.hasCount && /, "the countdown is not behind a flag");
  assert.match(g, /disabled=\{p\.readyOff\}/, "«Ready» cannot be shut");
  assert.doesNotMatch(body, /All seats taken|Nikos|getting ready|chosen at random|Dots · 5×5|1 min a move|>Rules<|Starts by itself|>Ready</, "archive text left in screen 160");
});

test("Table.tsx draws screen 160 before the first move, «Ready» proposes the round, «Rules» opens the rules", () => {
  const src = read("./Table.tsx");
  assert.match(src, /const before = view\.is_playing && !soloHere && !board\?\.over && !started && \(!pending \|\| answered\);/, "screen 160 is not shown before the first move");
  assert.match(src, /readyOff=\{\(alone && !asks\) \|\| \(!!pending && !proposed\)\}/, "«Ready» stays open after I pressed it, or is shut when the other proposed");
  assert.match(src, /onReady=\{\(\) => void act\(\(\) => proposed \? tables\.answer\(tableId, pending!\.id, "accept"\)/, "the other proposed and «Ready» does not accept it: the second player is stuck (crowd 16.11)"); // alone: screen 172, table-wait-look.test.ts
  assert.match(src, /: tables\.propose\(tableId, "rematch"\)\)\} \/>/, "«Ready» does not propose the round");
  assert.match(src, /hasFirst=\{lot\.has\}[\s\S]{0,400}hasCount=\{count\.has\}/, "the lot and the countdown are not passed to the slots"); // T-048.4/.5
  assert.match(src, /onRules=\{\(\) => setRules\("short"\)\}/, "«Rules» opens nothing");
});

test("the start screen shows a guest's application: the card with «Play» before TableStart160 (crowd 17.11)", () => {
  const src = readFileSync(new URL("./Table.tsx", import.meta.url), "utf8");
  const at = src.indexOf("<TableStart160");
  const card = src.lastIndexOf("{guest && (", at);
  assert.ok(card > 0 && at - card < 1500 && src.slice(card, at).includes('data-testid="guest-start"'), "no guest card on the start screen: the host never sees who asks");
});
