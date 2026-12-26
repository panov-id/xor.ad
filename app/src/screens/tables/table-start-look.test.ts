// docs/newdesign4 screen 160 `dots-start`: before the first move a player sees the start screen of
// Table.tsx: the seats, the game,
// the time of a move, «Rules», «Leave» and «Ready». What the node lacks (a lot for the first move, a countdown) stays hidden.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
// The body of Table.tsx's start screen, from the test of the state to the end of its return.
const startOf = (src: string) => /\n {2}if \(before\) \{([\s\S]*?)\n {2}\}\n/.exec(src)?.[1] ?? "";

test("screen 160: the start screen keeps its ids, the lot and the countdown stand behind flags", () => {
  const src = read("./Table.tsx"), drawn = startOf(src) + read("./parts.tsx");
  for (const id of ["table-start", "start-head", "start-kind", "start-time", "start-rules", "start-leave", "start-game"])
    assert.match(drawn, new RegExp(`data-testid="${id}"`), `screen 160 lost ${id}`);
  assert.match(startOf(src), /\{lot\.has && /, "«You start» is not behind a flag");
  assert.match(startOf(src), /\{count\.has && /, "the countdown is not behind a flag");
});

test("Table.tsx draws screen 160 before the first move, «Ready» proposes the round, «Rules» opens the rules", () => {
  const src = read("./Table.tsx");
  assert.match(src, /const before = view\.is_playing && !soloHere && !board\?\.over && !started && \(!pending \|\| answered\);/, "screen 160 is not shown before the first move");
  const start = startOf(src), ready = start.split("\n").find((l) => l.includes('data-testid="start-game"')) ?? "";
  assert.match(ready, /off=\{\(alone && !asks\) \|\| \(!!pending && !proposed\)\}/, "«Ready» stays open after I pressed it, or is shut when the other proposed");
  assert.match(ready, /onClick=\{\(\) => void act\(\(\) => proposed \? tables\.answer\(tableId, pending!\.id, "accept"\)/, "the other proposed and «Ready» does not accept it: the second player is stuck (crowd 16.11)"); // alone: screen 172, table-wait-look.test.ts
  assert.match(ready, /: tables\.propose\(tableId, "rematch"\)\)\} data-testid="start-game">/, "«Ready» does not propose the round");
  assert.match(start, /\{lot\.has && [\s\S]*\{say\("app\.start\.go"\)\}\{count\.has && /, "the lot and the countdown are not drawn"); // T-048.4/.5
  assert.match(start, /<TableFacts [^\n]*onRules=\{\(\) => setRules\("short"\)\} \/>/, "«Rules» opens nothing");
  assert.match(start, /<Round icon="door" [^\n]*onClick=\{stand\} data-testid="start-leave" \/>/, "«Leave» does not stand up");
});

test("the start screen shows a guest's application: the card with «Play» over the seats (crowd 17.11)", () => {
  const src = read("./Table.tsx");
  assert.match(startOf(src), /<Fill data-testid="table-start">[\s\S]*\{guestCard\}[\s\S]*data-testid="start-head"[\s\S]*<Seats>/, "no guest card on the start screen: the host never sees who asks");
  assert.match(src, /const guestCard = guest && \([\s\S]*?data-testid="guest-start"[\s\S]*?<\/Card>\s*\);/, "the guest's card has no «Play»");
});
