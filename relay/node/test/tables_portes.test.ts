// Tavli · Portes on the node (lib/tables_portes.ts), rule by rule as the archive's screen 203 states them.
import { assert, assertEquals } from "jsr:@std/assert@1";
import { newPortes, playTurn, portesOver, type Portes } from "../src/lib/tables_portes.ts";

const empty = (): Portes => ({ points: Array(24).fill(0), bar: [0, 0], off: [0, 0] });
const ok = (r: ReturnType<typeof playTurn>) => {
  assert(!("refused" in r), `refused: ${"refused" in r ? r.refused : ""}`);
  return (r as { board: Portes }).board;
};
const no = (r: ReturnType<typeof playTurn>, why: string) => assertEquals("refused" in r ? r.refused : "taken", why);

Deno.test("portes start: fifteen men a side on 24/13/8/6 and their mirror", () => {
  const p = newPortes();
  assertEquals(p.points.filter((n) => n > 0).reduce((a, b) => a + b, 0), 15);
  assertEquals(p.points.filter((n) => n < 0).reduce((a, b) => a - b, 0), 15);
  assertEquals([p.points[23], p.points[12], p.points[7], p.points[5]], [2, 5, 3, 5]);
});

Deno.test("portes move: by each number, one man or two; a point of two of theirs is blocked", () => {
  const b = ok(playTurn(newPortes(), 0, [3, 1], [{ from: 8, to: 5 }, { from: 6, to: 5 }]));
  assertEquals(b.points[4], 2, "the two men did not make point 5");
  no(playTurn(newPortes(), 0, [3, 1], [null]), "a step is {from, to}");
  no(playTurn(newPortes(), 0, [5, 2], [{ from: 13, to: 8 }, { from: 24, to: 19 }]), "that step is not legal on these dice");
  no(playTurn(newPortes(), 0, [6, 5], [{ from: 24, to: 18 }, { from: 13, to: 7 }]), "that step is not legal on these dice");
});

Deno.test("portes double: played four times", () => {
  const b = ok(playTurn(newPortes(), 0, [2, 2], [{ from: 6, to: 4 }, { from: 6, to: 4 }, { from: 13, to: 11 }, { from: 13, to: 11 }]));
  assertEquals([b.points[3], b.points[10]], [2, 2]);
  no(playTurn(newPortes(), 0, [2, 2], [{ from: 6, to: 4 }, { from: 6, to: 4 }]), "use both numbers when you can");
});

Deno.test("portes hit: a blot goes to the bar, and from the bar one enters first", () => {
  const p = empty();
  p.points[9] = 1; p.points[6] = -1; p.points[0] = -14; // side 0 on 10, side 1's blot on 7
  const hit = ok(playTurn(p, 0, [3, 1], [{ from: 10, to: 7 }, { from: 7, to: 6 }]));
  assertEquals(hit.bar[1], 1, "the blot is not on the bar");
  const back = { ...hit, points: [...hit.points] };
  no(playTurn(back, 1, [4, 2], [{ from: 1, to: 5 }, { from: 1, to: 3 }]), "that step is not legal on these dice");
  ok(playTurn(back, 1, [4, 2], [{ from: "bar", to: 4 }, { from: 1, to: 3 }]));
});

Deno.test("portes: both numbers when they can be; when only one can, the larger", () => {
  const p = empty();
  p.points[12] = 1; p.points[0] = -14; p.points[8] = -2; p.points[6] = -2; // side 0's man on 13; 9 and 7 blocked
  // 6 then 4 blocked (7 and 9... 13-6=7 blocked, 13-4=9 blocked): nothing moves
  no(playTurn(p, 0, [6, 4], [{ from: 13, to: 7 }]), "that step is not legal on these dice");
  ok(playTurn(p, 0, [6, 4], []));
  const q = empty();
  q.points[12] = 1; q.points[0] = -14; q.points[3] = -2; q.points[2] = -2; // 13: by 5 to 8 then 4 to 4 blocked; by 4 to 9 then 5 to 4 blocked; by 6? not rolled
  q.points[6] = -2; // 13-6... unused
  const r = playTurn(q, 0, [5, 4], [{ from: 13, to: 9 }]);
  no(r, "play the larger number");
  ok(playTurn(q, 0, [5, 4], [{ from: 13, to: 8 }]));
});

Deno.test("portes bear off: only with all fifteen home; a higher die takes the farthest man only", () => {
  const p = empty();
  p.points[4] = 14; p.points[6] = 1; p.points[23] = -15; // one man of side 0 still on 7
  no(playTurn(p, 0, [5, 1], [{ from: 5, to: "off" }, { from: 7, to: 6 }]), "that step is not legal on these dice");
  const home = empty();
  home.points[2] = 14; home.points[0] = 1; home.points[23] = -15;
  const off = ok(playTurn(home, 0, [6, 1], [{ from: 3, to: "off" }, { from: 1, to: "off" }]));
  assertEquals(off.off[0], 2);
  const last = empty();
  last.points[0] = 1; last.points[23] = -15; last.off = [14, 0];
  assertEquals(ok(playTurn(last, 0, [3, 1], [{ from: 1, to: "off" }])).off[0], 15, "the last man off by either number");
  no(playTurn(home, 0, [6, 2], [{ from: 1, to: "off" }, { from: 3, to: 1 }]), "that step is not legal on these dice");
  const far = empty();
  far.points[4] = 1; far.points[0] = 14; far.points[23] = -15; // men on 5 and 1
  no(playTurn(far, 0, [6, 1], [{ from: 5, to: 4 }, { from: 1, to: "off" }]), "that step is not legal on these dice");
  ok(playTurn(far, 0, [6, 1], [{ from: 5, to: "off" }, { from: 1, to: "off" }]));
});

Deno.test("portes over: first to bear off all wins, two points when the other bore off none", () => {
  const p = empty();
  p.off = [15, 0];
  assertEquals(portesOver(p), { winner: 0, points: 2 });
  p.off = [15, 3];
  assertEquals(portesOver(p), { winner: 0, points: 1 });
  p.off = [14, 3];
  assertEquals(portesOver(p), null);
});
