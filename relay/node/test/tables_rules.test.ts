// Checkers and chess legality kept by the node (owner 12.11.2026 «Правила на узле»), lib/tables_rules.ts. Pure: a
// position by hand, a move, the answer. Seat 1 is low (moves up the rows), seat 2 high.

import { assert, assertEquals } from "jsr:@std/assert@1";
import { type Cells, inCheck, playCheckers, playChess, type RulesState } from "../src/lib/tables_rules.ts";
import { newGrid } from "../src/lib/tables_grid.ts";

const pos = (rules: "checkers" | "chess", cells: Cells): RulesState => ({ cells, claim: null, rules, low: 1, high: 2 });
const reason = (p: ReturnType<typeof playChess>) => ("refused" in p ? p.refused : null);
const ok = (p: ReturnType<typeof playChess>) => {
  assert(!("refused" in p), `refused: ${reason(p)}`);
  return p as Exclude<typeof p, { refused: string }>;
};
const man = (seat: number) => ({ seat, piece: "M" });
const pc = (seat: number, piece: string) => ({ seat, piece });

Deno.test("new grid: checkers and chess carry their rules and sides", () => {
  const c = newGrid("checkers", [7, 9]);
  assertEquals([c.rules, c.low, c.high, Object.keys(c.cells).length], ["checkers", 7, 9, 24]);
  const s = newGrid("chess", [7, 9]);
  assertEquals([s.rules, s.low, s.high, Object.keys(s.cells).length], ["chess", 7, 9, 32]);
});

Deno.test("checkers: a man steps forward only", () => {
  const g = pos("checkers", { c3: man(1), h8: man(2) });
  assert(reason(playCheckers(g, { from: "c3", to: "b2" }, 1)) !== null, "a man stepped back");
  ok(playCheckers(g, { from: "c3", to: "d4" }, 1));
  assertEquals(g.cells.d4, man(1));
});

Deno.test("checkers: a take is mandatory", () => {
  const g = pos("checkers", { c3: man(1), d4: man(2), g3: man(1), a7: man(2) });
  assert(reason(playCheckers(g, { from: "g3", to: "h4" }, 1)) !== null, "a quiet move while a take stands");
  ok(playCheckers(g, { from: "c3", to: "e5" }, 1));
  assertEquals([g.cells.d4, g.cells.e5], [undefined, man(1)]);
});

Deno.test("checkers: a chain keeps the turn with the same piece", () => {
  const g = pos("checkers", { a1: man(1), b2: man(2), d4: man(2), h8: man(2) });
  const first = ok(playCheckers(g, { from: "a1", to: "c3" }, 1));
  assertEquals([first.again, first.next], [true, 1]);
  const second = ok(playCheckers(g, { from: "c3", to: "e5" }, 1));
  assertEquals(second.again, false);
  assertEquals([g.cells.b2, g.cells.d4], [undefined, undefined]);
});

Deno.test("checkers: a man on the far row is a king and flies", () => {
  const g = pos("checkers", { b7: man(1), h6: man(2) });
  ok(playCheckers(g, { from: "b7", to: "c8" }, 1));
  assertEquals(g.cells.c8.piece, "K");
  ok(playCheckers(g, { from: "h6", to: "g5" }, 2));
  ok(playCheckers(g, { from: "c8", to: "h3" }, 1));
});

Deno.test("checkers: no legal move loses", () => {
  const g = pos("checkers", { c3: man(1), b4: man(2) });
  const end = ok(playCheckers(g, { from: "c3", to: "a5" }, 1));
  assertEquals([end.over, end.winner], [true, 1]);
});

Deno.test("chess: a pinned piece is refused", () => {
  const g = pos("chess", { e1: pc(1, "K"), e2: pc(1, "R"), e8: pc(2, "R"), a8: pc(2, "K") });
  assertEquals(reason(playChess(g, { from: "e2", to: "a2" }, 1)), "check · move the king");
  ok(playChess(g, { from: "e2", to: "e5" }, 1));
});

Deno.test("chess: castling, and not through an attacked cell", () => {
  const g = pos("chess", { e1: pc(1, "K"), h1: pc(1, "R"), a8: pc(2, "K") });
  ok(playChess(g, { from: "e1", to: "g1" }, 1));
  assertEquals([g.cells.g1?.piece, g.cells.f1?.piece], ["K", "R"]);
  const h = pos("chess", { e1: pc(1, "K"), h1: pc(1, "R"), f8: pc(2, "R"), a8: pc(2, "K") });
  assert(reason(playChess(h, { from: "e1", to: "g1" }, 1)) !== null, "castled through f1 under the rook");
});

Deno.test("chess: en passant right after the double step", () => {
  const g = pos("chess", { e1: pc(1, "K"), e5: pc(1, "P"), d7: pc(2, "P"), h8: pc(2, "K") });
  ok(playChess(g, { from: "e1", to: "f1" }, 1));
  ok(playChess(g, { from: "d7", to: "d5" }, 2));
  ok(playChess(g, { from: "e5", to: "d6" }, 1));
  assertEquals(g.cells.d5, undefined);
});

Deno.test("chess: promotion, the queen by default", () => {
  const g = pos("chess", { e1: pc(1, "K"), a7: pc(1, "P"), b7: pc(1, "P"), h1: pc(2, "K") });
  ok(playChess(g, { from: "a7", to: "a8", promo: "N" }, 1));
  assertEquals(g.cells.a8.piece, "N");
  ok(playChess(g, { from: "h1", to: "g1" }, 2));
  ok(playChess(g, { from: "b7", to: "b8" }, 1));
  assertEquals(g.cells.b8.piece, "Q");
});

Deno.test("chess: mate wins, stalemate is a draw", () => {
  const m = pos("chess", { g6: pc(1, "K"), a1: pc(1, "R"), g8: pc(2, "K") });
  const mate = ok(playChess(m, { from: "a1", to: "a8" }, 1));
  assertEquals([mate.over, mate.winner], [true, 1]);
  assert(inCheck(m, 2));
  const s = pos("chess", { f7: pc(1, "K"), b6: pc(1, "Q"), h8: pc(2, "K") });
  const stale = ok(playChess(s, { from: "b6", to: "g6" }, 1));
  assertEquals([stale.over, stale.winner], [true, null]);
});

Deno.test("the side to move is told: a take is due (173), in check (181)", () => {
  const c = pos("checkers", { a1: man(1), g1: man(1), c3: man(2), h8: man(2) });
  ok(playCheckers(c, { from: "a1", to: "b2" }, 1));
  assertEquals(c.must, true, "seat 2 must take b2 and is not told");
  ok(playCheckers(c, { from: "c3", to: "a1" }, 2));
  assertEquals(c.must, false, "seat 1 has no take and is told one is due");
  const k = pos("chess", { e1: pc(1, "K"), a1: pc(1, "R"), h8: pc(2, "K"), b7: pc(2, "P") });
  ok(playChess(k, { from: "a1", to: "a8" }, 1));
  assertEquals(k.check, true, "the king in check is not told");
  ok(playChess(k, { from: "h8", to: "h7" }, 2));
  assertEquals(k.check, false);
});
