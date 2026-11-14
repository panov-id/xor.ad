// The winner named by the node (owner 12.11.2026 «Победитель от узла», screens 94/95/174): lib/tables_engine.ts
// winnersOf, set into the state when the game ends and handed out by boardFor as `winners` (null while playing,
// [] a draw).

import { assertEquals } from "jsr:@std/assert@1";
import { startState, stepGame, winnersOf } from "../src/lib/tables_engine.ts";
import { boardFor, type GameState } from "../src/lib/tables.ts";

const board = (s: GameState, over: boolean) =>
  boardFor({ state: s, seq: 1, pending: null, turn_due: null }, {}, over, 1) as unknown as { winners: number[] | null };

Deno.test("chess mate: the mover wins, the board says so only once over", () => {
  const s = startState("grid", "chess", [1, 2]);
  s.grid!.cells = { g6: { seat: 1, piece: "K" }, a1: { seat: 1, piece: "R" }, g8: { seat: 2, piece: "K" } };
  assertEquals(board(s, false).winners, null);
  const step = stepGame(s, "chess", { from: "a1", to: "a8" }, false, 1);
  assertEquals("over" in step && step.over, true);
  assertEquals(s.winners, [1]);
  assertEquals(board(s, true).winners, [1]);
});

Deno.test("chess stalemate: a draw is an empty list", () => {
  const s = startState("grid", "chess", [1, 2]);
  s.grid!.cells = { f7: { seat: 1, piece: "K" }, b6: { seat: 1, piece: "Q" }, h8: { seat: 2, piece: "K" } };
  stepGame(s, "chess", { from: "b6", to: "g6" }, false, 1);
  assertEquals(board(s, true).winners, []);
});

Deno.test("dots: the most boxes wins; equal boxes is a draw", () => {
  const s = startState("dots", "2x2", [1, 2]);
  s.dots!.boxes = { "0:0": 2, "0:1": 2, "1:0": 1, "1:1": 2 };
  assertEquals(winnersOf(s, [{ seat: 2, points: 1 }]), [2]);
  s.dots!.boxes = { "0:0": 1, "0:1": 2, "1:0": 1, "1:1": 2 };
  assertEquals(winnersOf(s, [{ seat: 2, points: 1 }]), []);
});

Deno.test("chapayev: whoever keeps pieces wins, not who scored last", () => {
  const s = startState("physics", "", [1, 2]);
  s.physics!.cells = { "3:3": 2 };
  assertEquals(winnersOf(s, [{ seat: 1, points: 3 }]), [2]);
});

Deno.test("durak: everyone but the one left with cards", () => {
  const s = startState("deck", "36", [1, 2, 3]);
  assertEquals(winnersOf(s, [{ seat: 1, points: 1 }, { seat: 3, points: 1 }]), [1, 3]);
});
