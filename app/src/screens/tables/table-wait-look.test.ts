// docs/newdesign4 screen 172 `checkers-wait`: my own table before a neighbour sits — the light «free seat» chip and the status
// row «Waiting for a neighbour» (Table.tsx).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

test("Table.tsx draws screen 172 when I play alone: the free seat and the waiting row with the game's name", () => {
  const src = read("./Table.tsx");
  assert.match(src, /\{!right && freeSeat\(0\)\}/, "no free seat when nobody sits across");
  assert.match(src, /const freeSeat = [^\n]*<Seat [^\n]*free name=\{say\("app\.table\.free_seat"\)\} testid="seat-free" \/>;/, "the free seat does not say so");
  assert.match(src, /\{!right && view\.is_playing && !quiet && <Notice icon="hourglass" data-testid="table-waiting"><b>\{say\("app\.table\.wait_title"\)\}<\/b>\{waitLine\(view, Date\.now\(\) \/ 1000, say\)\}<\/Notice>\}/, "the waiting row lost its words or its line of radius and time");
  assert.match(src, /const alone = playing\.length < 2;/, "the start screen does not know I sit alone");
  assert.match(src, /data-testid="start-head">\{free > 0 && \(view\.seat_count \?\? 2\) > 2 \? say\("app\.table\.wait_more", \{ n: free \}\) : say\(alone \? "app\.table\.wait_title" : "app\.start\.head"\)\}/, "alone, the start screen still says «All seats taken»");
  assert.match(src, /\{\(alone \|\| free > 0\) && <p [^\n]*>\{waitLine\(view, Date\.now\(\) \/ 1000, say\)\}<\/p>\}/, "alone, the start screen does not say how far and how long the table is seen");
  assert.match(src, /\{Array\.from\(\{ length: alone \? Math\.max\(1, free\) : free \}, \(_, i\) => freeSeat\(i\)\)\}/, "alone, the start screen has no free seat");
  assert.match(src, /off=\{\(alone && !asks\) \|\| \(!!pending && !proposed\)\}[^\n]*data-testid="start-game"/, "alone, «Ready» stays on");
});
