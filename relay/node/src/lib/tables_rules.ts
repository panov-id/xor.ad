// Checkers and chess with their rules kept by the node (owner 12.11.2026, «Правила на узле»: screens 173 «you must
// take» and 181 «check · move the king»). A move stays {from, to} (chess adds {promo: "Q"|"R"|"B"|"N"}); an illegal one
// is refused with its reason, the end comes from the board: no legal move for the side to move.
//
// Checkers are Russian draughts: men step one diagonal forward and take forwards and backwards, kings fly; a take is
// mandatory and goes on with the same piece while it can (the turn stays, `chain` names the piece); a man reaching the
// far row is a king at once and goes on taking as one. Taken pieces leave at once (the strict rule keeps them on the
// board till the chain ends — the difference: a later jump of the chain may cross a cell freed by it).
// The side with no legal move has lost.
//
// Chess: the moves of every piece, castling, en passant, promotion; a move that leaves one's king attacked is refused.
// No legal move: mate (the mover wins) or stalemate (a draw). Fifty moves and repetition are not counted.

export type Cells = Record<string, { seat: number; piece: string }>;

export interface RulesState {
  cells: Cells;
  claim: number | null;
  rules?: "reversi" | "four" | "checkers" | "chess";
  // the low seat moves up the board (rows 1→8), the high one down
  low?: number;
  high?: number;
  // checkers: the piece that must go on taking
  chain?: string | null;
  // chess: the cell a pawn may take en passant; the cells kings and rooks left or were taken on
  ep?: string | null;
  touched?: string[];
  // the side to move: checkers — a take is due (screen 173 «you must take»); chess — in check (screen 181)
  must?: boolean;
  check?: boolean;
}

type Played = { refused: string } | { over: boolean; next: number; winner: number | null; again: boolean };

const F = "abcdefgh";
const at = (f: number, r: number) => (f >= 0 && f < 8 && r >= 0 && r < 8 ? `${F[f]}${r + 1}` : null);
const fr = (c: string): [number, number] => [F.indexOf(c[0]), Number(c[1]) - 1];
const valid = (c: unknown): c is string => typeof c === "string" && /^[a-h][1-8]$/.test(c);
const DIAG: [number, number][] = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

function sides(g: RulesState, seat: number): { up: number; other: number } {
  const low = g.low!, high = g.high!;
  return { up: seat === low ? 1 : -1, other: seat === low ? high : low };
}

// ---- checkers ------------------------------------------------------------------------------------------------------

type Step = { to: string; over: string | null };

function checkerSteps(g: RulesState, from: string, seat: number): { takes: Step[]; moves: Step[] } {
  const p = g.cells[from];
  const [f, r] = fr(from);
  const { up } = sides(g, seat);
  const takes: Step[] = [];
  const moves: Step[] = [];
  for (const [df, dr] of DIAG) {
    if (p.piece === "K") {
      let i = 1;
      let c = at(f + df * i, r + dr * i);
      while (c && !g.cells[c]) { moves.push({ to: c, over: null }); i++; c = at(f + df * i, r + dr * i); }
      if (c && g.cells[c].seat !== seat) {
        const over = c;
        i++;
        let land = at(f + df * i, r + dr * i);
        while (land && !g.cells[land]) { takes.push({ to: land, over }); i++; land = at(f + df * i, r + dr * i); }
      }
    } else {
      const c = at(f + df, r + dr);
      if (c && !g.cells[c] && dr === up) moves.push({ to: c, over: null });
      const land = at(f + 2 * df, r + 2 * dr);
      if (c && land && g.cells[c] && g.cells[c].seat !== seat && !g.cells[land]) takes.push({ to: land, over: c });
    }
  }
  return { takes, moves };
}

function canTake(g: RulesState, seat: number): boolean {
  return Object.keys(g.cells).some((c) => g.cells[c].seat === seat && checkerSteps(g, c, seat).takes.length > 0);
}

function canMoveCheckers(g: RulesState, seat: number): boolean {
  return Object.keys(g.cells).some((c) => {
    if (g.cells[c].seat !== seat) return false;
    const s = checkerSteps(g, c, seat);
    return s.takes.length > 0 || s.moves.length > 0;
  });
}

export function playCheckers(g: RulesState, move: unknown, seat: number): Played {
  const m = (typeof move === "object" && move !== null ? move : {}) as { from?: unknown; to?: unknown };
  if (!valid(m.from) || !valid(m.to) || m.from === m.to) return { refused: "a move is {from, to} on a1..h8" };
  const piece = g.cells[m.from];
  if (!piece || piece.seat !== seat) return { refused: "no piece of yours on that cell" };
  if (g.chain && g.chain !== m.from) return { refused: "the same piece goes on taking" };
  const { takes, moves } = checkerSteps(g, m.from, seat);
  const take = takes.find((s) => s.to === m.to);
  const mustTake = g.chain ? true : canTake(g, seat);
  if (!take && mustTake) return { refused: "you must take" };
  if (!take && !moves.some((s) => s.to === m.to)) return { refused: "that piece cannot go there" };
  delete g.cells[m.from];
  g.cells[m.to] = piece;
  if (take) delete g.cells[take.over!];
  const { up, other } = sides(g, seat);
  const far = up === 1 ? 7 : 0;
  if (piece.piece === "M" && fr(m.to)[1] === far) g.cells[m.to] = { seat, piece: "K" };
  if (take && checkerSteps(g, m.to, seat).takes.length > 0) {
    g.chain = m.to;
    g.must = true;
    return { over: false, next: seat, winner: null, again: true };
  }
  g.chain = null;
  g.must = canTake(g, other);
  if (!canMoveCheckers(g, other)) return { over: true, next: other, winner: seat, again: false };
  return { over: false, next: other, winner: null, again: false };
}

// ---- chess ---------------------------------------------------------------------------------------------------------

const KNIGHT: [number, number][] = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
const KING: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const ROOK: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// Is `cell` attacked by `by`, whose pawns go `up`?
function attacked(cells: Cells, cell: string, by: number, up: number): boolean {
  const [f, r] = fr(cell);
  const is = (c: string | null, pieces: string) => !!c && cells[c]?.seat === by && pieces.includes(cells[c].piece);
  for (const [df, dr] of KNIGHT) if (is(at(f + df, r + dr), "N")) return true;
  for (const [df, dr] of KING) if (is(at(f + df, r + dr), "K")) return true;
  if (is(at(f - 1, r - up), "P") || is(at(f + 1, r - up), "P")) return true;
  for (const [dirs, pieces] of [[ROOK, "RQ"], [DIAG, "BQ"]] as const) {
    for (const [df, dr] of dirs) {
      let i = 1;
      let c = at(f + df * i, r + dr * i);
      while (c && !cells[c]) { i++; c = at(f + df * i, r + dr * i); }
      if (is(c, pieces)) return true;
    }
  }
  return false;
}

type ChessMove = { from: string; to: string; ep?: string; castle?: [string, string]; double?: string };

function pseudo(g: RulesState, from: string, seat: number): ChessMove[] {
  const p = g.cells[from];
  const [f, r] = fr(from);
  const { up, other } = sides(g, seat);
  const out: ChessMove[] = [];
  const free = (c: string | null) => !!c && !g.cells[c];
  const foe = (c: string | null) => !!c && g.cells[c]?.seat === other;
  const slide = (dirs: readonly [number, number][]) => {
    for (const [df, dr] of dirs) {
      let i = 1;
      let c = at(f + df * i, r + dr * i);
      while (c && !g.cells[c]) { out.push({ from, to: c }); i++; c = at(f + df * i, r + dr * i); }
      if (foe(c)) out.push({ from, to: c! });
    }
  };
  switch (p.piece) {
    case "P": {
      const one = at(f, r + up);
      if (free(one)) {
        out.push({ from, to: one! });
        const home = up === 1 ? 1 : 6;
        const two = at(f, r + 2 * up);
        if (r === home && free(two)) out.push({ from, to: two!, double: one! });
      }
      for (const df of [-1, 1]) {
        const c = at(f + df, r + up);
        if (foe(c)) out.push({ from, to: c! });
        if (c && c === g.ep) out.push({ from, to: c, ep: at(f + df, r)! });
      }
      break;
    }
    case "N":
      for (const [df, dr] of KNIGHT) { const c = at(f + df, r + dr); if (free(c) || foe(c)) out.push({ from, to: c! }); }
      break;
    case "B": slide(DIAG); break;
    case "R": slide(ROOK); break;
    case "Q": slide([...ROOK, ...DIAG]); break;
    case "K": {
      for (const [df, dr] of KING) { const c = at(f + df, r + dr); if (free(c) || foe(c)) out.push({ from, to: c! }); }
      const row = up === 1 ? 0 : 7;
      const touched = g.touched ?? [];
      if (r === row && f === 4 && !touched.includes(from) && !attacked(g.cells, from, other, -up)) {
        for (const [rookF, path, kingPath] of [[7, [5, 6], [5, 6]], [0, [1, 2, 3], [3, 2]]] as const) {
          const rook = at(rookF, row)!;
          if (touched.includes(rook) || g.cells[rook]?.seat !== seat || g.cells[rook].piece !== "R") continue;
          if (!path.every((x) => !g.cells[at(x, row)!])) continue;
          if (kingPath.some((x) => attacked(g.cells, at(x, row)!, other, -up))) continue;
          out.push({ from, to: at(kingPath[1], row)!, castle: [rook, at(kingPath[0], row)!] });
        }
      }
      break;
    }
  }
  return out;
}

function apply(cells: Cells, m: ChessMove): Cells {
  const next = { ...cells };
  next[m.to] = next[m.from];
  delete next[m.from];
  if (m.ep) delete next[m.ep];
  if (m.castle) { next[m.castle[1]] = next[m.castle[0]]; delete next[m.castle[0]]; }
  return next;
}

function kingSafe(g: RulesState, cells: Cells, seat: number): boolean {
  const king = Object.keys(cells).find((c) => cells[c].seat === seat && cells[c].piece === "K");
  const { up, other } = sides(g, seat);
  return !king || !attacked(cells, king, other, -up);
}

function legal(g: RulesState, seat: number): ChessMove[] {
  return Object.keys(g.cells)
    .filter((c) => g.cells[c].seat === seat)
    .flatMap((c) => pseudo(g, c, seat))
    .filter((m) => kingSafe(g, apply(g.cells, m), seat));
}

export function playChess(g: RulesState, move: unknown, seat: number): Played {
  const m = (typeof move === "object" && move !== null ? move : {}) as { from?: unknown; to?: unknown; promo?: unknown };
  if (!valid(m.from) || !valid(m.to) || m.from === m.to) return { refused: "a move is {from, to} on a1..h8" };
  const piece = g.cells[m.from];
  if (!piece || piece.seat !== seat) return { refused: "no piece of yours on that cell" };
  if (m.promo !== undefined && !(typeof m.promo === "string" && "QRBN".includes(m.promo) && m.promo.length === 1)) {
    return { refused: "promo is Q, R, B or N" };
  }
  const tried = pseudo(g, m.from, seat).find((x) => x.to === m.to);
  if (!tried) return { refused: "that piece cannot go there" };
  const cells = apply(g.cells, tried);
  if (!kingSafe(g, cells, seat)) return { refused: "check · move the king" };
  const { up, other } = sides(g, seat);
  if (piece.piece === "P" && fr(m.to)[1] === (up === 1 ? 7 : 0)) cells[m.to] = { seat, piece: (m.promo as string | undefined) ?? "Q" };
  g.cells = cells;
  g.ep = tried.double ?? null;
  g.touched = [...new Set([...(g.touched ?? []), m.from, m.to])];
  g.check = !kingSafe(g, g.cells, other);
  if (legal(g, other).length > 0) return { over: false, next: other, winner: null, again: false };
  const mate = !kingSafe(g, g.cells, other);
  return { over: true, next: other, winner: mate ? seat : null, again: false };
}

/** Whether the side to move stands in check: the board's line «check» (screen 181). */
export function inCheck(g: RulesState, seat: number): boolean {
  return g.rules === "chess" && !kingSafe(g, g.cells, seat);
}
