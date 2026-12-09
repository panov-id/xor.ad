// T-048.1 / T-048.2, no database: who moves first at a new game (a draw made when the start is opened, kept in
// pending.first as a seat number) and the two windows' numbers against docs/facts/limits.tsv.

import { assert, assertEquals } from "jsr:@std/assert@1";
import { drawFirst, startState } from "../src/lib/tables_engine.ts";
import { CONFIRM_WINDOW_MS, PAUSE_ASK_MS } from "../src/lib/tables.ts";

Deno.test("chess: the drawn seat has the first turn and the white pieces", () => {
  const s = startState("grid", "chess", [1, 2], 2);
  assertEquals(s.order[s.turn!], 2);
  assertEquals(s.grid!.low, 2);
  assertEquals(s.grid!.cells.e2.seat, 2);
});

Deno.test("without a draw the lowest seat starts, as before", () => {
  const s = startState("grid", "chess", [1, 2]);
  assertEquals(s.order[s.turn!], 1);
  assertEquals(s.grid!.low, 1);
});

Deno.test("deck: the drawn seat attacks first and the order goes round from it", () => {
  const s = startState("deck", "36", [1, 2, 3], 3);
  assertEquals(s.order[s.turn!], 3);
  assertEquals(s.deck!.attacker, 3);
  assertEquals(s.order, [3, 1, 2]);
});

Deno.test("poker: the blinds name the first, the draw is ignored", () => {
  const plain = startState("deck", "poker", [1, 2, 3]);
  const drawn = startState("deck", "poker", [1, 2, 3], 3);
  assertEquals(drawn.order, [1, 2, 3]);
  assertEquals(drawn.order[drawn.turn!], plain.order[plain.turn!]);
});

Deno.test("a drawn seat that is not playing any more: the first is drawn among those who play", () => {
  const s = startState("grid", "chess", [1, 3], 2);
  assert([1, 3].includes(s.order[s.turn!]));
  assertEquals(drawFirst([1, 3], 2, () => 1), 3);
  assertEquals(drawFirst([1, 3], 3, () => 0), 3);
  assertEquals(drawFirst([1, 3], undefined, () => 0), 1);
});

Deno.test("the draw takes its randomness from a function that can be replaced", () => {
  assertEquals(drawFirst([4, 5, 6], undefined, () => 2), 6);
  const seen = new Set<number>();
  for (let i = 0; i < 200; i++) seen.add(drawFirst([1, 2, 3]));
  assertEquals([...seen].sort(), [1, 2, 3]);
});

Deno.test("the windows are the registry's numbers, not this file's", async () => {
  const registry = await Deno.readTextFile(new URL("../../../docs/facts/limits.tsv", import.meta.url));
  const seconds = (name: string): number => {
    const line = registry.split("\n").find((row) => row.startsWith(`${name}\t`));
    assert(line, `${name} is not in docs/facts/limits.tsv`);
    return Number(line!.split("\t")[1]);
  };
  assertEquals(CONFIRM_WINDOW_MS, 10_000);
  assertEquals(CONFIRM_WINDOW_MS, seconds("table.confirm.window") * 1000);
  assertEquals(PAUSE_ASK_MS, 30_000);
  assertEquals(PAUSE_ASK_MS, seconds("table.pause.window") * 1000);
});
