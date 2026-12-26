// docs/newdesign4 screens 184 durak-start and 252 poker-start: four seats two by two, names a step smaller
// (Table.tsx, the grid Seats of tables/parts.tsx).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

// redesign tables.html .pls: one grid of two columns for any number of seats, so two sit in a row and four two by two
test("Table.tsx: every player and every free seat sits in the grid of two columns", () => {
  const src = read("./Table.tsx");
  assert.match(src, /<Seats>\s*\{playing\.map\(\(s\) => <Seat key=\{s\.seat\} up=\{s\.seat === view\.seat\} name=\{s\.seat === view\.seat \? say\("app\.start\.you"\) : s\.name\} note=\{stateOf\(s\.seat\) \|\| undefined\}[^\n]*\)\}\s*\{Array\.from\(\{ length: [^\n]*freeSeat\(i\)\)\}\s*<\/Seats>/, "a player or a free seat is not put in the grid, or lost its line");
  assert.match(read("./parts.tsx"), /export const Seats = [^\n]*<div className="rw-tables-seats"/, "Seats is not the grid");
  assert.match(read("../rw-tables.css"), /\.rw-tables-seats \{[^}]*display: grid; grid-template-columns: repeat\(2, minmax\(0, 1fr\)\);/, "the seats are not two in a row");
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
