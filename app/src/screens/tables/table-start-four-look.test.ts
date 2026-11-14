// docs/newdesign4 screens 184 durak-start and 252 poker-start: four seats two by two, names a step smaller
// (nd4/screens/table-start.gen.tsx StartSeatsGrid / StartSeatMine4 / StartSeat4, cut from 184).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

test("table-start.gen names 184 and 252 and cuts the grid and the smaller seats from the archive", () => {
  const g = read("../../nd4/screens/table-start.gen.tsx");
  assert.match(g.split("\n")[0], /screens 160, [\d, ]*184, 252 \(/, "the head does not name 184 and 252");
  assert.match(g, /export function StartSeatsGrid[^\n]*\n[^\n]*"gridTemplateColumns": '1fr 1fr'/, "the grid of two columns is lost");
  for (const f of ["StartSeatMine4", "StartSeat4"]) assert.match(g, new RegExp(`export function ${f}[^\\n]*\\n[^\\n]*600 19p[x]`), `${f} lost the smaller name`);
});

test("Table.tsx: more than two players sit in the grid, two keep the row", () => {
  const src = read("./Table.tsx");
  assert.match(src, /seats=\{\(view\.seat_count \?\? playing\.length\) > 2\s*\/\/[^\n]*\n\s*\? <StartSeatsGrid>\{playing\.map\(\(s\) => s\.seat === view\.seat \? <StartSeatMine4 [^\n]*<StartSeat4 [^\n]*\n\s*\.concat\(Array\.from\(\{ length: free \}[^\n]*<\/StartSeatsGrid>/, "three or four players are not put in the grid");
});

test("seatReady: no proposal no line; the proposer and who accepted are ready; the rest get ready (screens 160/184/252)", async () => {
  const { seatReady } = await import("./table-logic.ts");
  assert.equal(seatReady(null, 1), null, "a line before anyone pressed «Ready»");
  const p = { by: 1, answers: { "3": "accept", "4": "decline" } };
  assert.deepEqual([1, 2, 3, 4].map((s) => seatReady(p, s)), ["ready", "getting", "ready", "getting"]);
});

test("Table.tsx takes the seat lines and «answered» from seatReady", () => {
  const src = read("./Table.tsx");
  assert.match(src, /const answered = seatReady\(pending, view\.seat\) === "ready";/, "«answered» has its own rule again");
  assert.match(src, /const stateOf = \(seat: number\) => \{ const r = seatReady\(pending, seat\);/, "the seat lines have their own rule again");
});
