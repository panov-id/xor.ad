// Tavli · Portes, the node's rules (owner 12.11.2026 «нарды на узле»: the node keeps the men and checks moves; the archive's
// rules screens 202/203): 15 men each, 24 points; a single man is a blot — land on it and it goes to the bar; from the bar
// one enters first; two or more block a point; both numbers are used when they can be (a double four times; when only one
// can, the larger); bearing off once all 15 are home; first to bear off all wins — two points if the other bore off none.
//
// The board is from the first player's side: `points[i]` is point i+1, positive for side 0's men, negative for side 1's.
// Side 0 moves 24 → 1 and bears off below 1 (home 1–6); side 1 moves 1 → 24 and bears off past 24 (home 19–24).

export interface Portes {
  points: number[]; // 24
  bar: [number, number];
  off: [number, number];
}

export type Step = { from: number | "bar"; to: number | "off" };

export const newPortes = (): Portes => {
  const points = Array(24).fill(0);
  points[23] = 2; points[12] = 5; points[7] = 3; points[5] = 5; // side 0: 24, 13, 8, 6
  points[0] = -2; points[11] = -5; points[16] = -3; points[18] = -5; // side 1: 1, 12, 17, 19
  return { points, bar: [0, 0], off: [0, 0] };
};

const sign = (side: 0 | 1) => (side === 0 ? 1 : -1);
const mine = (p: Portes, side: 0 | 1, at: number) => p.points[at - 1] * sign(side);
// the point a man of `side` reaches from `from` (0 = the bar's entry edge) by `pips`; ≤0 or ≥25 means past home
const target = (side: 0 | 1, from: number | "bar", pips: number) =>
  side === 0 ? (from === "bar" ? 25 : from) - pips : (from === "bar" ? 0 : from) + pips;
const allHome = (p: Portes, side: 0 | 1) => {
  if (p.bar[side] > 0) return false;
  for (let at = 1; at <= 24; at++) {
    const home = side === 0 ? at <= 6 : at >= 19;
    if (!home && mine(p, side, at) > 0) return false;
  }
  return true;
};
// a man farther from home than `from` (side 0: on a higher point; side 1: on a lower one)
const fartherThan = (p: Portes, side: 0 | 1, from: number) => {
  for (let at = 1; at <= 24; at++) {
    if (mine(p, side, at) <= 0) continue;
    if (side === 0 ? at > from : at < from) return true;
  }
  return false;
};

// One step by one die: the resulting board, or null when the step is not legal.
export function stepBy(p: Portes, side: 0 | 1, from: number | "bar", die: number): { board: Portes; step: Step } | null {
  if (p.bar[side] > 0 && from !== "bar") return null; // from the bar first
  if (from === "bar" ? p.bar[side] === 0 : mine(p, side, from) <= 0) return null;
  const to = target(side, from, die);
  const b: Portes = { points: [...p.points], bar: [p.bar[0], p.bar[1]], off: [p.off[0], p.off[1]] };
  if (from === "bar") b.bar[side]--; else b.points[from - 1] -= sign(side);
  if (to < 1 || to > 24) {
    if (from === "bar" || !allHome(p, side)) return null;
    const exact = side === 0 ? to === 0 : to === 25;
    if (!exact && fartherThan(p, side, from as number)) return null; // a higher die bears off only the farthest man
    b.off[side]++;
    return { board: b, step: { from, to: "off" } };
  }
  const there = b.points[to - 1] * sign(side);
  if (there < -1) return null; // two or more of theirs block the point
  if (there === -1) { b.points[to - 1] = 0; b.bar[side === 0 ? 1 : 0]++; } // a blot goes to the bar
  b.points[to - 1] += sign(side);
  return { board: b, step: { from, to } };
}

const starts = (p: Portes, side: 0 | 1): Array<number | "bar"> => {
  if (p.bar[side] > 0) return ["bar"];
  const out: number[] = [];
  for (let at = 1; at <= 24; at++) if (mine(p, side, at) > 0) out.push(at);
  return out;
};

// The most dice any order of play can use, and whether the larger die alone can be played (the one-die case).
function most(p: Portes, side: 0 | 1, dice: number[]): number {
  let best = 0;
  const seen = new Set<number>();
  for (let i = 0; i < dice.length; i++) {
    if (seen.has(dice[i])) continue;
    seen.add(dice[i]);
    for (const from of starts(p, side)) {
      const s = stepBy(p, side, from, dice[i]);
      if (!s) continue;
      const rest = [...dice.slice(0, i), ...dice.slice(i + 1)];
      best = Math.max(best, 1 + most(s.board, side, rest));
      if (best === dice.length) return best;
    }
  }
  return best;
}

export const diceOfRoll = (rolled: [number, number]): number[] =>
  rolled[0] === rolled[1] ? [rolled[0], rolled[0], rolled[0], rolled[0]] : [rolled[0], rolled[1]];

// A whole turn as the player sends it: each step names where from and where to; the dice are matched by the node.
export function playTurn(p: Portes, side: 0 | 1, rolled: [number, number], steps: unknown): { refused: string } | { board: Portes } {
  if (!Array.isArray(steps) || steps.length > 4) return { refused: "a turn is a list of up to four steps" };
  let dice = diceOfRoll(rolled);
  const need = most(p, side, dice);
  let b = p;
  const used: number[] = [];
  for (const raw of steps) {
    if (typeof raw !== "object" || raw === null) return { refused: "a step is {from, to}" };
    const s = raw as { from?: unknown; to?: unknown };
    const from = s.from === "bar" ? "bar" : typeof s.from === "number" && Number.isInteger(s.from) && s.from >= 1 && s.from <= 24 ? s.from : null;
    if (from === null || !(s.to === "off" || (typeof s.to === "number" && Number.isInteger(s.to)))) return { refused: "a step is {from, to}" };
    // the die this step spends: the exact distance, or for a bear-off the smallest die that carries it off
    let pick = -1;
    for (const [i, d] of dice.entries()) {
      const r = stepBy(b, side, from, d);
      if (!r || r.step.to !== s.to) continue;
      // the smallest die that does it — but when only one number can be played, the larger
      if (pick < 0 || (need === 1 ? d > dice[pick] : d < dice[pick])) pick = i;
    }
    if (pick < 0) return { refused: "that step is not legal on these dice" };
    const r = stepBy(b, side, from, dice[pick])!;
    // after this step the rest must still allow the most dice to be used
    const rest = [...dice.slice(0, pick), ...dice.slice(pick + 1)];
    if (used.length + 1 + most(r.board, side, rest) < need) return { refused: "use both numbers when you can" };
    used.push(dice[pick]);
    dice = rest;
    b = r.board;
  }
  if (used.length < need) return { refused: "use both numbers when you can" };
  // only one of two different dice can be played: the larger one, when it can
  if (need === 1 && rolled[0] !== rolled[1]) {
    const big = Math.max(rolled[0], rolled[1]);
    if (used[0] !== big && starts(p, side).some((f) => stepBy(p, side, f, big))) return { refused: "play the larger number" };
  }
  return { board: b };
}

// Over: the side that bore off all fifteen, and the points — two when the other bore off none.
export function portesOver(p: Portes): { winner: 0 | 1; points: 1 | 2 } | null {
  for (const side of [0, 1] as const) {
    if (p.off[side] === 15) return { winner: side, points: p.off[side === 0 ? 1 : 0] === 0 ? 2 : 1 };
  }
  return null;
}
