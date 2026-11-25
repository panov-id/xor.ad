// Chapayev's deal (lib/tables_physics.ts newPhysics): two players get the whole row, 8 pieces a side, as sheet
// chapayev-turn (owner 18.10.2026: «8 фишек, как лист (узел менять)»); three or four share the corners and keep 6.

import { assertEquals } from "jsr:@std/assert@1";
import { newPhysics } from "../src/lib/tables_physics.ts";

const side = (cells: Record<string, number>, seat: number) => Object.values(cells).filter((s) => s === seat).length;

Deno.test("chapayev: two players get 8 pieces a side on rows 0 and 7", () => {
  const { cells } = newPhysics([1, 2]);
  assertEquals([side(cells, 1), side(cells, 2)], [8, 8], "two players: not 8 pieces a side (sheet chapayev-turn)");
  assertEquals(cells["0:0"], 1, "seat 1 does not hold the row 0 corner");
  assertEquals(cells["7:7"], 2, "seat 2 does not hold the row 7 corner");
});

Deno.test("chapayev: four players keep 6 a side, no cell taken twice", () => {
  const { cells } = newPhysics([1, 2, 3, 4]);
  assertEquals([1, 2, 3, 4].map((s) => side(cells, s)), [6, 6, 6, 6], "four players: a side is not 6 pieces");
});
