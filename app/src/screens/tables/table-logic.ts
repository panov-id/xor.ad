// The table's frame (sheets w3_table-*): the turn's ring, the title, the two faces at the top, the line under mine,
// and what the foot offers first — the web's Table.tsx rules, moved out of the screen. The game's rules are the
// node's (relay/node/src/lib/tables_*.ts); depth/core/tables.ts turnOf says whose turn and how long.
import { cardParts } from "../../../../depth/core/cards.ts";
import { deckOf } from "../../../../depth/core/tables_deck.ts";
import { pokerOf, pokerView } from "../../../../depth/core/tables_poker.ts";
import { seaOf } from "../../../../depth/core/tables_sea.ts";
import { STICKER_IDS } from "../../../../depth/core/sticker.ts";
import { metresBetween } from "../talks/talks-logic.ts";
import { radiusWord } from "../feed-logic.ts";
import { ROUTES } from "../../router.ts";
import type { InboxChatRow } from "../../../../depth/web-platform/chat/keys.ts";
import { subParts, timeLeft } from "./tables-logic.ts";
import { openApplications, type TableSeat, type TableView, turnOf } from "../../../../depth/core/tables.ts";

// The node's term for a move (docs/facts/limits.tsv table.move.window: 5 minutes, then an automatic pass).
export const MOVE_SECONDS = 5 * 60;

// The ring by the faces: whole minutes left of the move (rounded up — a second left is still a minute), its share of
// the five; none when no clock runs (no game, over, or a turn without a term).
export function moveRing(view: TableView, now = Date.now()): { minutes: number; share: number } | null {
  const left = turnOf(view, now).secondsLeft;
  if (left === null) return null;
  const s = Math.max(0, Math.min(MOVE_SECONDS, left));
  return { minutes: Math.ceil(s / 60), share: s / MOVE_SECONDS };
}

// Screen 100 `game-timer`: the move's last minute as «0:42» and a bar of what is left of the minute; null before it.
export function lastMinute(view: TableView, now = Date.now()): { time: string; left: string } | null {
  const left = turnOf(view, now).secondsLeft;
  if (left === null || left > 60) return null;
  const s = Math.max(0, Math.ceil(left));
  return { time: `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`, left: `${Math.round((s / 60) * 100)}%` };
}

// «Four in a row · Evening at the yard»: the game, then the table's own name when it has one.
export const tableTitle = (game: string, name?: string): string => (name ? `${game} · ${name}` : game);

// The two faces at the top: mine on the left (or, watching, the first player), on the right the one whose turn it is,
// else the next playing seat after the left one.
export function facePair(view: TableView): { left: TableSeat | null; right: TableSeat | null; rest: TableSeat[] } {
  const playing = view.seats.filter((s) => s.role === "playing");
  const left = (view.is_playing ? playing.find((s) => s.seat === view.seat) : undefined) ?? playing[0] ?? null;
  const others = playing.filter((s) => s !== left);
  const turn = view.board && !view.board.over ? others.find((s) => s.seat === view.board!.turn) : undefined;
  const right = turn ?? others[0] ?? null;
  return { left, right, rest: others.filter((s) => s !== right) };
}

export type MeLine = { who: "you" | "name"; name?: string; state: "your-move" | "their-move" | "not-started" | "over" | "watching" };
// The line by the left face: «You · your move», «You · Nino's move», before a game, after it; a watcher sees a name.
export function meLine(view: TableView): MeLine {
  const turn = turnOf(view);
  const face = facePair(view).left;
  const who: MeLine = view.is_playing ? { who: "you", state: "watching" } : { who: "name", name: face?.name, state: "watching" };
  const b = view.board;
  if (!b || b.over) return { ...who, state: b?.over ? "over" : "not-started" };
  if (b.turn === null) return { ...who, state: "not-started" };
  if (turn.mine) return { ...who, state: "your-move" };
  return { ...who, state: view.is_playing ? "their-move" : "watching", ...(view.is_playing ? { name: turn.name ?? undefined } : {}) };
}

// The foot's first action (web Table.tsx): begin (or again, after an end) while playing and nothing is pending; a game
// under way, say (the stickers); my turn without a game under way to say, pass; else the like.
export function firstAction(view: TableView): "start" | "say" | "pass" | "like" {
  const board = view.board;
  const started = !!board && !board.over && board.turn !== null;
  const pending = !!board?.pending;
  if (view.is_playing && !pending && !started) return "start";
  if (view.is_playing && started) return "say";
  if (turnOf(view).mine && started) return "pass";
  return "like";
}

/**
 * A watcher asks into the next round (§6.1: an application; owner 25.10.2026 «когда увидит что есть заявка, то уже вместе
 * будут играть»): offered to a watcher while no round is under way and their own application is not already open.
 * The web had it (web/src/screens/Table.tsx «apply»); app/ lost it, and no guest could ever become a player.
 */
/** «Your turn» (design 25.10 B5): a player waiting on another player's move may nudge them; the node refuses one's own
 *  turn, a watcher and a seat nobody sits in, and keeps the minute (protocol §4.6). */
export function canNudge(view: TableView): boolean {
  const b = view.board;
  if (!view.is_playing || !b || b.over || b.turn === null || b.turn === view.seat) return false;
  return view.seats.some((s) => s.seat === b.turn);
}

/** The foot of the table by its state (owner 27.10.2026, «Прототип + ввод»): a proposal to answer, the start or the next
 *  round (*-wait, *-over), the con by agreement, a watcher's application, else the sticker strip (table.html). */
export type Foot = "ask" | "start" | "con" | "apply" | "stickers";
export function footOf(at: { proposed: boolean; first: ReturnType<typeof firstAction>; con: boolean; apply: boolean }): Foot {
  if (at.proposed) return "ask";
  if (at.first === "start") return "start";
  if (at.con) return "con";
  if (at.apply) return "apply";
  return "stickers";
}

/** table.html, table-over.html: the players' input row sits under the strip while the round runs or waits to start;
 *  a round over has its two buttons only (door, another round), and a watcher never types. */
export function footInput(view: TableView): boolean {
  return view.is_playing && !view.board?.over;
}

/** T-050 «Show messages on the board»: the choice kept on the device; only "off" hides them, nothing stored shows them. */
export function floatOnOf(stored: string | null): boolean {
  return stored !== "off";
}

/** Screens 90/91 «Confirm moves» (owner 12.11: on every board): the person's choice kept on the device wins; with none,
 *  a narrow screen asks first, as the archive's phone does, and a wide one sends at once. */
export function confirmMovesOn(stored: string | null, narrow: boolean): boolean {
  return stored === "on" ? true : stored === "off" ? false : narrow;
}

/** Screen 91 «Zoomed in · drag to move around» (owner 12.11b «Все доски»: the magnifier on the big ones): the boards of
 *  64 cells and more get it; the board grows ZOOM times and the person drags it, a small map shows where they are. */
export const ZOOM = 2;
export const zoomable = (klass: string, set: string): boolean => klass === "grid" && ["checkers", "chess", "reversi", "battleship"].includes(set);
// The seen part of the board as shares of it (0–1), for the small map's frame.
export function zoomFrame(left: number, top: number, view: { w: number; h: number }, content: { w: number; h: number }) {
  const share = (a: number, b: number) => (b > 0 ? Math.min(1, Math.max(0, a / b)) : 0);
  const w = share(view.w, content.w);
  const h = share(view.h, content.h);
  return { x: Math.min(1 - w, share(left, content.w)), y: Math.min(1 - h, share(top, content.h)), w, h };
}

/** The confirm screen asks only while its move still stands: a pass on my turn of a running round, giving up while I play
 *  in one (the node's giveUp checks the seat alone, relay/node/src/routes/tables.ts:587, so the app must not send it late). */
export function sureStill(what: "pass" | "resign", view: TableView): boolean {
  const b = view.board;
  const running = view.is_playing && !!b && !b.over && b.turn !== null;
  return what === "pass" ? running && b!.turn === view.seat : running;
}

export type MenuTile = "pass" | "resign" | "pause" | "newgame" | "nudge" | "stickers" | "like" | "stand";
/** table-more.html, in its order: «Pass» and «Give up» wide on top, then «Your turn», «Like», «Leave» (the door, last).
 *  Pass is for the one whose move it is, give up for a player of a running round, the nudge while the other side owes it. */
// «stickers» (screen 101) opens the stickers sheet over the board: a player's, not a watcher's
export function menuTiles(at: { canPass: boolean; canResign: boolean; canNudge: boolean; canSticker?: boolean; canPause?: boolean; canNewGame?: boolean }): MenuTile[] {
  const tiles: MenuTile[] = [];
  if (at.canPass) tiles.push("pass");
  if (at.canResign) tiles.push("resign");
  if (at.canPause) tiles.push("pause"); // screen 87/98: the archive's «Pause», asked of the other players
  if (at.canNewGame) tiles.push("newgame"); // owner 29.11: «New game» proposes a rematch (the node takes it: tables.ts propose)
  if (at.canNudge) tiles.push("nudge");
  if (at.canSticker) tiles.push("stickers");
  tiles.push("like", "stand");
  return tiles;
}

/** *-over sheets: the accent banner over the board (crown, the round's end, the players' score chips). The title is the
 *  node's `winners` (owner 12.11.2026 «Победитель от узла», archive «You won / Nikos won / A draw», screens 94/95/174);
 *  without it (a resign, an old node) the round's end. */
export type OverTitle = { key: "app.table.won_you" | "app.table.won_by" | "app.table.won_draw" | "table.over"; name?: string };
export function overTitle(view: TableView): OverTitle {
  const winners = view.board?.winners;
  if (!Array.isArray(winners)) return { key: "table.over" };
  if (winners.length === 0) return { key: "app.table.won_draw" };
  if (winners.includes(view.seat)) return { key: "app.table.won_you" };
  const name = winners.map((w) => view.seats.find((s) => s.seat === w)?.name ?? "?").join(" · ");
  return { key: "app.table.won_by", name };
}
export function overBanner(view: TableView): { names: string; chips: Array<{ seat: number; n: number }>; title: OverTitle } | null {
  const board = view.board;
  if (!board?.over) return null;
  const playing = view.seats.filter((s) => s.role === "playing").sort((a, b) => a.seat - b.seat);
  // a game that keeps no score (hangman, chess) sends {}: no chips rather than a false «0 : 0»
  const scored = Object.keys(board.score ?? {}).length > 0;
  return { names: playing.map((s) => s.name).join(" · "), chips: scored ? playing.map((s) => ({ seat: s.seat, n: board.score[String(s.seat)] ?? 0 })) : [], title: overTitle(view) };
}

/** desktop-1440 4-tables/table.svg: the talk at the table in the right column — what was said and the stickers, mine at the
 *  right; moves, applications and refusals stay out (the foot and the guest card speak for them). The last `max`, oldest first. */
export type TalkLine = { id: string; mine: boolean; name: string; text?: string; sticker?: string };
export function talkLines(view: TableView, max = 6): TalkLine[] {
  const nameOf = (seat: number) => view.seats.find((s) => s.seat === seat)?.name ?? "?";
  return view.lines.filter((l) => l.kind === "line" || l.kind === "sticker").slice(-max)
    .map((l) => ({ id: l.id, mine: l.seat === view.seat, name: nameOf(l.seat), ...(l.kind === "sticker" ? { sticker: l.sticker } : { text: l.text }) }));
}

export function canApply(view: TableView): "apply" | "applied" | null {
  if (view.is_playing) return null;
  const board = view.board;
  if (board && !board.over && board.turn !== null) return null;
  return openApplications(view).some((l) => l.seat === view.seat) ? "applied" : "apply";
}

// ── four in a row (relay/node/src/lib/tables_reversi.ts playFour): 7 columns a..g, 6 rows, a piece falls ──
export type Grid = { cells: Record<string, { seat: number; piece: string }>; rules?: string };
export type Stand = "mine" | "theirs" | "free";
// A board's state as the node gives it (Board.state at a table, the game's state in a talk): each game reads its part.
export type BoardState = Record<string, unknown> | null | undefined;
export const gridOf = (state: BoardState): Grid | null => {
  const g = (state as { grid?: Grid } | null | undefined)?.grid;
  return g && typeof g === "object" && g.cells ? g : null;
};

// Whether the node has a game laid out: a round under way (someone's turn) or over, with its class's part in the state. A table
// before its first round has a board too, but a blank one (relay/node/src/lib/tables.ts emptyState), and so has a round that ended
// for want of a second player: there the screen shows the game's picture instead.
const PARTS = ["dots", "deck", "word", "grid", "dice", "free", "physics", "sea", "poker"];
export const laidOut = (board: TableView["board"]): boolean => {
  if (!board || (!board.over && board.turn === null)) return false;
  return PARTS.some((part) => !!board.state?.[part]);
};
const standOf = (g: Grid, id: string, seat: number): Stand => (g.cells[id] ? (g.cells[id].seat === seat ? "mine" : "theirs") : "free");

// Columns left to right, each its cells top (row 6) to bottom (row 1), and whether a piece still goes in (its top free).
export function fourColumns(g: Grid, seat: number): Array<{ column: string; open: boolean; cells: Stand[] }> {
  return [..."abcdefg"].map((column) => ({
    column,
    open: !g.cells[`${column}6`],
    cells: [6, 5, 4, 3, 2, 1].map((r) => standOf(g, `${column}${r}`, seat)),
  }));
}

// The stickers as the sheets' chips run (w3_table-*: hi, coffee, deal first), then the rest of the catalogue in its order.
const FIRST = ["hi", "coffee", "deal"];
export const STICKER_CHIPS: string[] = [...FIRST.filter((id) => (STICKER_IDS as readonly string[]).includes(id)), ...STICKER_IDS.filter((id) => !FIRST.includes(id))];

// ── dots (relay/node/src/lib/tables_dots.ts, depth/core/tables.ts dotsOf): n×n boxes, an edge "h:r:c" above box r,c or
// "v:r:c" left of it; a box names the seat that closed it ──
export type DotsLayout = {
  n: number;
  edges: Array<{ id: string; dir: "h" | "v"; r: number; c: number; taken: boolean }>;
  boxes: Array<{ r: number; c: number; stand: Exclude<Stand, "free"> }>;
};
export const dotsStateOf = (state: BoardState): { n: number; edges: string[]; boxes: Record<string, number> } | null => {
  const d = (state as { dots?: { n: number; edges: string[]; boxes: Record<string, number> } } | null | undefined)?.dots;
  return d && typeof d.n === "number" && Array.isArray(d.edges) ? d : null;
};
export function dotsLayout(dots: { n: number; edges: string[]; boxes: Record<string, number> }, seat: number): DotsLayout {
  const taken = new Set(dots.edges);
  const edges: DotsLayout["edges"] = [];
  for (let r = 0; r <= dots.n; r++) for (let c = 0; c < dots.n; c++) edges.push({ id: `h:${r}:${c}`, dir: "h", r, c, taken: taken.has(`h:${r}:${c}`) });
  for (let r = 0; r < dots.n; r++) for (let c = 0; c <= dots.n; c++) edges.push({ id: `v:${r}:${c}`, dir: "v", r, c, taken: taken.has(`v:${r}:${c}`) });
  const boxes = Object.entries(dots.boxes).map(([at, owner]) => {
    const [r, c] = at.split(":").map(Number);
    return { r, c, stand: owner === seat ? "mine" as const : "theirs" as const };
  });
  return { n: dots.n, edges, boxes };
}

// ── hangman (relay/node/src/lib/tables_word.ts wordFor): the setter sets a word, the other guesses a letter at a time;
// six misses end a round. The node gives the mask ("_" a hidden letter), the letters tried and the set's alphabet ──
export type Word = { setter: number; set?: string | null; alphabet?: string[] | null; word: string | null; mask: string | null; guessed: string[]; misses: number };
export const wordOf = (state: BoardState): Word | null => {
  const w = (state as { word?: Word } | null | undefined)?.word;
  const text = (v: unknown) => v === null || v === undefined || typeof v === "string";
  return w && typeof w === "object" && Array.isArray(w.guessed) && text(w.mask) && text(w.word) ? { ...w, word: w.word ?? null, mask: w.mask ?? null } : null;
};
const QWERTY = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
const EN = "abcdefghijklmnopqrstuvwxyz";
// The keyboard: English as the sheet lays it (QWERTY); any other alphabet in its own order, ten to a row. A set
// without an alphabet (the old "hangman") takes English letters.
export function keyRows(alphabet: string[] | null | undefined): string[][] {
  const own = Array.isArray(alphabet) ? [...new Set(alphabet.filter((l): l is string => typeof l === "string" && l !== ""))] : [];
  const letters = own.length ? own : [...EN];
  if (letters.join("") === EN) return QWERTY.map((r) => [...r]);
  const rows: string[][] = [];
  for (let i = 0; i < letters.length; i += 10) rows.push(letters.slice(i, i + 10));
  return rows;
}
export type HangmanView = { mode: "set" | "guess" | "wait"; slots: Array<string | null>; rows: Array<Array<{ letter: string; used: boolean }>>; misses: number };
export function hangmanView(w: Word, seat: number, myTurn: boolean): HangmanView {
  const mode = w.mask === null ? (w.setter === seat && myTurn ? "set" : "wait") : (w.setter !== seat && myTurn ? "guess" : "wait");
  const shown = w.word ?? w.mask;   // the setter sees the word whole
  const slots = shown === null ? [] : [...shown].map((c) => (c === "_" ? null : c));
  const used = new Set(w.guessed);
  return { mode, slots, rows: keyRows(w.alphabet).map((r) => r.map((letter) => ({ letter, used: used.has(letter) }))), misses: w.misses };
}

// ── reversi (relay/node/src/lib/tables_reversi.ts playReversi): 8×8, a move {to} must turn at least one of the other's
// pieces. The hints are the node's own rule read on this side (its `turned`); the node still decides on the move ──
const FILES8 = "abcdefgh";
const DIRS8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
function turns(g: Grid, f: number, r: number, seat: number): number {
  if (g.cells[`${FILES8[f]}${r + 1}`]) return 0;
  let n = 0;
  for (const [df, dr] of DIRS8) {
    let run = 0, x = f + df, y = r + dr;
    while (x >= 0 && x < 8 && y >= 0 && y < 8) {
      const p = g.cells[`${FILES8[x]}${y + 1}`];
      if (!p) { run = 0; break; }
      if (p.seat === seat) break;
      run++; x += df; y += dr;
    }
    if (x < 0 || x > 7 || y < 0 || y > 7) run = 0;
    n += run;
  }
  return n;
}
// The 64 cells, rank 8 on top and a1 bottom left (as the board is set), each with who stands on it and whether a piece
// of mine there would turn one of theirs.
export function reversiCells(g: Grid, seat: number): Array<{ id: string; stand: Stand; legal: boolean }> {
  const out: Array<{ id: string; stand: Stand; legal: boolean }> = [];
  for (let r = 7; r >= 0; r--) for (let f = 0; f < 8; f++) {
    const id = `${FILES8[f]}${r + 1}`;
    out.push({ id, stand: standOf(g, id, seat), legal: turns(g, f, r, seat) > 0 });
  }
  return out;
}

// ── checkers and chess (relay/node/src/lib/tables_grid.ts playGrid): a move is {from, to}; the node checks that `from`
// holds a piece of mine and `to` none of mine — whether the move is legal beyond that stays with the people ──
export type Square = { id: string; tint: boolean; stand: Stand; letter: string };
// The 64 squares, rank 8 on top; tinted where file and rank differ in parity — the squares checkers men stand on
// (relay newGrid: a1, c1 …), as the sheets draw them; a chess piece shows its letter (a pawn and a checkers man none).
export function squares(g: Grid, seat: number): Square[] {
  const out: Square[] = [];
  for (let r = 7; r >= 0; r--) for (let f = 0; f < 8; f++) {
    const id = `${FILES8[f]}${r + 1}`;
    const p = g.cells[id];
    out.push({ id, tint: (f + r) % 2 === 0, stand: standOf(g, id, seat), letter: p && typeof p.piece === "string" && p.piece !== "P" && p.piece !== "M" ? p.piece : "" });
  }
  return out;
}
// What the other side just did, read off the old and the new grid: their piece that left a square is `from`, the square
// theirs now stands on that was empty is `to`, my pieces that are gone are `taken`. Reversi and four in a row lose no
// piece of theirs, so just {to}; a flip changes a square's owner but is no new square. A new piece of mine, no new piece
// of theirs, or no change — null (not their move).
export type TheirMove = { from?: string; to: string; taken: string[] };
export function theirMove(prev: Grid | null, next: Grid | null, seat: number): TheirMove | null {
  if (!prev || !next) return null;
  const added = Object.keys(next.cells).filter((id) => !prev.cells[id]);
  if (added.some((id) => next.cells[id].seat === seat)) return null;
  const to = added.find((id) => next.cells[id].seat !== seat);
  if (!to) return null;
  const left = Object.keys(prev.cells).filter((id) => !next.cells[id]);
  const from = left.find((id) => prev.cells[id].seat !== seat);
  const taken = left.filter((id) => prev.cells[id].seat === seat);
  return from ? { from, to, taken } : { to, taken };
}
// A move held for «Confirm move», named: «d4 → f6», a jump over a piece adds «, takes e5» (`takes` is the word in the
// language); {to} the square, {column} the column; any other game's move is not named (empty).
export function heldWords(m: unknown, grid: Grid | null, takes: string): string {
  const mv = (m && typeof m === "object" ? m : {}) as { from?: unknown; to?: unknown; column?: unknown };
  const sq = (v: unknown) => (typeof v === "string" && /^[a-h][1-8]$/.test(v) ? v : null);
  const to = sq(mv.to);
  if (to) {
    const from = sq(mv.from);
    if (!from) return to;
    const df = FILES8.indexOf(to[0]) - FILES8.indexOf(from[0]), dr = Number(to[1]) - Number(from[1]);
    const over = Math.abs(df) === 2 && Math.abs(dr) === 2 ? `${FILES8[FILES8.indexOf(from[0]) + df / 2]}${Number(from[1]) + dr / 2}` : null;
    return over && grid?.cells[over] ? `${from} → ${to}, ${takes} ${over}` : `${from} → ${to}`;
  }
  return typeof mv.column === "string" && /^[a-g]$/.test(mv.column) ? mv.column : "";
}
// A tap on the board: on a piece of mine it picks that piece (again: drops it); with one picked, any other square that
// is not mine is the move; anything else does nothing.
export function tapSquare(g: Grid, seat: number, picked: string | null, at: string): { picked: string | null; move?: { from: string; to: string } } {
  const mine = g.cells[at]?.seat === seat;
  if (mine) return { picked: picked === at ? null : at };
  if (picked) return { picked: null, move: { from: picked, to: at } };
  return { picked: null };
}

// ── backgammon (relay/node/src/lib/tables_dice.ts, tables_portes.ts): the node rolls, keeps the men and checks a turn
// {move: [{from, to}…]} by Portes (owner 12.11.2026 «нарды на узле»). `points[i]` is point i+1 from seat order[0]'s side,
// plus for its men, minus for the other's; order[1] sees the board turned (its point p is the node's 25 − p) ──
export type Portes = { points: number[]; bar: [number, number]; off: [number, number] };
export type Dice = { rolled: [number, number] | null; claim: number | null; board?: Portes };
export type PortesStep = { from: number | "bar"; to: number | "off" };
// The seats in the order of the sides: the node's own `order`. It puts the one drawn to start at its head (tables_engine.ts
// startState), so [2, 1] is as usual as [1, 2]; the seats by number stand in only for a state with no order (T-082.7.13).
export const sidesOf = (state: BoardState, seats?: number[]): number[] | undefined => {
  const order = state?.order;
  return Array.isArray(order) && order.length > 0 ? (order as number[]) : seats;
};
// My side on the node's board: 0 for the first seat of the order, 1 for the second.
export const sideOf = (seats: number[] | undefined, seat: number): 0 | 1 => (seats?.indexOf(seat) === 1 ? 1 : 0);
// A point as I see it ↔ the node's point.
export const nodePoint = (side: 0 | 1, mine: number): number => (side === 0 ? mine : 25 - mine);
// My men (+) and theirs (−) on a point as I number it.
export const menAt = (b: Portes, side: 0 | 1, mine: number): number => b.points[nodePoint(side, mine) - 1] * (side === 0 ? 1 : -1);
// The archive's board (screen 206, svg 330×520): the bar strip right, points in columns, top row from 0 down to 228.8,
// bottom row from 520 up to 291.2. «Your half» is six columns (my points 1–12), «whole board» twelve (1–24).
export const BG_W = 282.8;
export const bgLayout = (whole: boolean): { point: number; col: number; top: boolean }[] => {
  const cols = whole ? 12 : 6;
  const out: { point: number; col: number; top: boolean }[] = [];
  for (let c = 0; c < cols; c++) out.push({ point: cols - c, col: c, top: false }, { point: cols + 1 + c, col: c, top: true });
  return out;
};
export const diceOf = (state: BoardState): Dice | null => {
  const d = (state as { dice?: Dice } | null | undefined)?.dice;
  return d && typeof d === "object" && "rolled" in d ? d : null;
};
// A die's pips on its 3×3 (0 top left … 8 bottom right), as dice are drawn.
const PIPS: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
export const pipsOf = (face: number): number[] => PIPS[face] ?? [];
// What the dice ask of me: in my turn, to roll while nothing fell, else to say the move is made; out of turn nothing.
export const diceStep = (d: Dice, myTurn: boolean): "roll" | "moved" | null => (!myTurn ? null : d.rolled ? "moved" : "roll");

// ── dominoes (relay/node/src/lib/tables_free.ts playFree, freeFor): the line as laid ("a:b" left to right), my hand whole,
// the others' and the boneyard as counts. A bone goes to an end one of its halves matches (the first anywhere) ──
export type FreeView = { hands: Record<string, string[] | { count: number }>; boneyard: { count: number }; line: string[] };
export const freeOf = (state: BoardState): FreeView | null => {
  const f = (state as { free?: FreeView } | null | undefined)?.free;
  return f && Array.isArray(f.line) && f.hands ? f : null;
};
const halves = (bone: string): [number, number] => bone.split(":").map(Number) as [number, number];
export type DominoView = {
  line: Array<{ bone: string; a: number; b: number; double: boolean }>;
  hand: Array<{ bone: string; a: number; b: number; ends: Array<"left" | "right"> }>;
  draw: boolean;
};
export function dominoView(f: FreeView, seat: number): DominoView {
  const line = f.line.map((bone) => { const [a, b] = halves(bone); return { bone, a, b, double: a === b }; });
  const left = line.length ? line[0].a : null, right = line.length ? line[line.length - 1].b : null;
  const mine = Array.isArray(f.hands[String(seat)]) ? (f.hands[String(seat)] as string[]) : [];
  const hand = mine.map((bone) => {
    const [a, b] = halves(bone);
    const ends: Array<"left" | "right"> = line.length === 0 ? ["right"] : [
      ...(a === left || b === left ? ["left" as const] : []),
      ...(a === right || b === right ? ["right" as const] : []),
    ];
    return { bone, a, b, ends };
  });
  return { line, hand, draw: (f.boneyard?.count ?? 0) > 0 && hand.every((h) => h.ends.length === 0) };
}

// ── the con by agreement (relay/node/src/lib/tables_grid.ts playCon; checkers, chess, backgammon — the games whose rules
// stay with the people): in turn, «the game is mine» ({con: "won"}); the other agrees with {con: "agree"} as their next
// move, any other move of theirs drops the claim. The node keeps `claim` on the grid's or the dice's state ──
export type ConStep = { offer: "claim" | "agree" | null; waiting: boolean };
export function conStep(state: BoardState, seat: number, myTurn: boolean): ConStep {
  const st = state as { grid?: { claim?: number | null; rules?: string }; dice?: { claim?: number | null } } | null | undefined;
  const holder = st?.grid && !st.grid.rules ? st.grid : st?.dice ?? null;
  if (!holder || !("claim" in holder)) return { offer: null, waiting: false };
  const claim = holder.claim ?? null;
  if (claim === seat) return { offer: null, waiting: true };
  if (!myTurn) return { offer: null, waiting: false };
  return { offer: claim === null ? "claim" : "agree", waiting: false };
}

// A board elsewhere (a talk's game, chat-game.tsx GameBoard): it takes a move only in my turn; out of it, over, nothing.
export const movesIn = <M>(turn: "mine" | "theirs" | "over", onMove: M): M | undefined => (turn === "mine" ? onMove : undefined);

// desktop-1440 tables-full.svg: after the node turns a new table away for the hour (POST /tables 429 rate_limited), the list
// says so on top until the hour is out. The mark lives on the device only; the node stays the judge.
export const TABLES_FULL_KEY = "xor.tables.full";
export const TABLES_FULL_S = 3600;
/** The moment (ms) the list may stop saying «no more tables this hour», from a refusal's retry-after (seconds) or the hour. */
export const fullUntil = (now: number, retryAfter?: number | null): number => now + 1000 * (retryAfter && retryAfter > 0 ? retryAfter : TABLES_FULL_S);
/** The note shows while its moment is ahead; a broken or missing mark says nothing. */
export const fullShown = (until: unknown, now: number): boolean => typeof until === "number" && Number.isFinite(until) && until > now;

// Screens 160/184/252 (archive: «You ready», «Nikos, 44 getting ready»): a seat's line on the start screen. No proposal
// yet → no line; the seat that proposed or accepted → ready; any other playing seat → getting ready.
export type StartPending = { by?: number; answers?: Record<string, string>; first?: number; until?: number } | null | undefined;
export const seatReady = (pending: StartPending, seat: number): "ready" | "getting" | null =>
  !pending ? null : pending.by === seat || pending.answers?.[String(seat)] === "accept" ? "ready" : "getting";

type Say = (key: string, vars?: Record<string, string | number>) => string;

// Screen 160 «You start · chosen at random» (T-048.4): the node draws the first mover when the start opens and puts the seat
// number in pending.first (rematch only, never poker). «Mine» is first === my seat. No lot (or a seat nobody sits on) — no line.
export function startLot(pending: StartPending, mySeat: number, nameOf: (seat: number) => string | undefined, say: Say): { has: boolean; a: string; b: string } {
  const none = { has: false, a: "", b: "" };
  const first = pending?.first;
  if (typeof first !== "number") return none;
  if (first === mySeat) return { has: true, a: say("app.start.me_first"), b: say("app.start.random") };
  const name = nameOf(first);
  return name ? { has: true, a: say("app.start.first_is", { name }), b: say("app.start.random") } : none;
}

// The start window's countdown (T-048.5): pending.until is unix seconds; whoever has not pressed «Ready» when it ends watches
// (§6.1 W14-TC, the round starts with two ready or more). At or past the end the line says the time is up.
export function startCount(pending: StartPending, nowSec: number, say: Say): { has: boolean; text: string } {
  const until = pending?.until;
  if (typeof until !== "number") return { has: false, text: "" };
  const left = Math.ceil(until - nowSec);
  return { has: true, text: left <= 0 ? say("app.start.over") : say("app.start.count", { n: left }) };
}

// At the end of the window the node notices the term only when the table is asked (or by its task every 30 s): the client asks
// itself, and again every REFETCH_EVERY seconds while the pending is still there.
export const REFETCH_EVERY = 3;
export const shouldRefetch = (pending: StartPending, nowSec: number, lastAskSec: number | null): boolean =>
  typeof pending?.until === "number" && nowSec >= pending.until && (lastAskSec === null || nowSec - lastAskSec >= REFETCH_EVERY);

// Screen 231 reversi-turn (archive «3 good moves»): on my move the other chip counts the squares I may take — reversiCells'
// legal ones; none (I pass) or no grid → 0, and the chip says nothing.
export const reversiChoices = (state: BoardState, seat: number): number => {
  const g = gridOf(state);
  return g ? reversiCells(g, seat).filter((c) => c.legal).length : 0;
};

// The rule of the move under the other chip on my move (screens 165 dots, 239 four, 223 chapayev, 231 reversi «N good
// moves», 197 hangman «guess a letter» — the guesser only, the setter thinking a word (199) gets none). null: no hint.
export const MOVE_HINT_KEYS: Partial<Record<string, string>> = { dots: "app.table.hint_dots", four: "app.table.hint_four", chapayev: "app.table.hint_chapayev", hangman: "app.table.hint_hangman" };
export type MoveHint = { key: string; args?: Record<string, string | number> };
/** Screens 188 durak / 256 poker «Waiting for 2 more players»: the seats still free, from the node's `seat_count`
 *  (owner 12.11.2026 «Места в виде стола»); an older node without it — none counted. */
export function freeSeats(view: TableView): number {
  const playing = view.seats.filter((s) => s.role === "playing").length;
  return Math.max(0, (view.seat_count ?? playing) - playing);
}

/** Screen 167 «Other tables nearby · 6 open within 1 km» (owner 12.11.2026 «И столы, и счёт»): from the first page of
 *  GET /tables around my place, this table left out; a further page makes it «6+». None around — null, the plain line. */
export function nearbyCount(page: { items: unknown[]; next?: string | null } | null, tableId: string): string | null {
  if (!page) return null;
  const n = page.items.filter((t) => (t as { id?: unknown } | null)?.id !== tableId).length;
  return n === 0 ? null : page.next ? `${n}+` : String(n);
}

export function moveHint(game: string, state: BoardState, seat: number): MoveHint | null {
  // 173 checkers «you must take», 181 chess «check · move the king»: the node's flags for the side to move (tables_rules.ts)
  const grid = (state as { grid?: { must?: boolean; check?: boolean } } | null | undefined)?.grid;
  if (game === "checkers") return grid?.must ? { key: "app.table.hint_must_take" } : null;
  if (game === "chess") return grid?.check ? { key: "app.table.hint_check" } : null;
  if (game === "reversi") { const n = reversiChoices(state, seat); return n > 0 ? { key: "app.table.hint_reversi", args: { n } } : null; }
  // 206 tavli: after the roll, the dice — «you rolled 5 · 3»; before it the foot's «roll» says it
  if (game === "backgammon") { const r = diceOf(state)?.rolled; return r ? { key: "app.table.hint_backgammon", args: { a: r[0], b: r[1] } } : null; }
  // 247 battleship: shooting — «your shot»; placing the fleet (250) has its own line on the board
  if (game === "battleship") return seaOf(state as Record<string, unknown> | null | undefined)?.phase === "shoot" ? { key: "app.table.hint_battleship" } : null;
  // 257 poker: owing chips — «call 40 or raise» (what a call costs, never more than my stack); nothing owed, no line
  if (game === "poker") {
    const p = pokerOf(state as Record<string, unknown> | null | undefined);
    const v = p ? pokerView(p, seat, true) : null;
    if (!v || !v.acts || v.toCall <= 0) return null;
    // the raise is there only when my chips with my bet reach the least raise (boards-poker: «+» is off below it)
    const me = v.seats.find((s) => s.mine);
    const canRaise = !!me && me.chips + me.bet >= v.minRaise;
    return { key: canRaise ? "app.table.hint_poker" : "app.table.hint_poker_call", args: { n: v.toCall } };
  }
  // 189: the defender with an unbeaten card on the table — «beat the 9♥ or take» (the first card still to beat)
  if (game === "durak") {
    const d = deckOf(state as Record<string, unknown> | null | undefined);
    const open = d && d.defender === seat ? (d.table ?? []).find((p) => p.beat === null) : undefined;
    const c = open ? cardParts(open.attack) : null;
    return c ? { key: "app.table.hint_durak", args: { card: `${c.rank}${SUIT_MARK[c.suit]}` } } : null;
  }
  // 215: the archive draws one case only — a bone of mine that fits both ends; one end or a draw from the pile has no
  // line in the archive (BRIEF_REWORK question 215), so no hint there
  if (game === "dominoes") {
    const f = (state as { free?: FreeView } | null | undefined)?.free;
    const both = f && f.line.length ? dominoView(f, seat).hand.find((h) => h.ends.length === 2) : undefined;
    return both ? { key: "app.table.hint_dominoes", args: { bone: `${both.a}·${both.b}` } } : null;
  }
  if (game === "hangman") {
    const w = (state as { word?: { setter?: number; mask?: string | null } } | null | undefined)?.word;
    if (!w || w.setter === seat || w.mask === null || w.mask === undefined) return null;
  }
  const key = MOVE_HINT_KEYS[game];
  return key ? { key } : null;
}

const SUIT_MARK: Record<string, string> = { S: "♠", H: "♥", D: "♦", C: "♣" };

// SCREENS_spec 574 «наплывает снизу… растворяется (анимация 6 с)»: the newest line from another seat floats over the board once
export const FLOAT_MS = 6000;
export function floatLine(view: TableView, seen: string | null): TalkLine | null {
  const last = talkLines(view, 1)[0];
  return last && !last.mine && last.id !== seen ? last : null;
}

// Screen 107 (owner 12.11.2026 «Как в архиве»): the guest's distance to the table's published centre, measured here
// (privacy §6: on the device, from one's own point), rounded up to whole hundreds, 100 m to 100 km; none without a
// chosen place (owner 06.11.2026) or a centre.
export function guestAway(place: { lat: number; lon: number; chosen: boolean }, centre: { lat: number; lon: number } | undefined): number | null {
  if (!place.chosen || !centre) return null;
  const m = Math.max(100, Math.ceil(metresBetween(place, centre) / 100) * 100);
  return m <= 100_000 ? m : null;
}

// screen 96 (owner 12.11.2026 «Таймер на узле»): the other player stood up mid-game; the node waits two minutes for them
// (relay lib/tables.ts STEP_AWAY_MS) and gives the seat and the end of the wait. Null for the one who stepped away and once over.
export function goneOf(board: { over?: boolean; state?: Record<string, unknown> } | null | undefined, seat: number | null | undefined): { seat: number; until: number } | null {
  const g = board?.state?.gone as { seat?: unknown; until?: unknown } | undefined;
  if (!board || board.over || !g || typeof g.seat !== "number" || typeof g.until !== "number" || g.seat === seat) return null;
  return { seat: g.seat, until: g.until };
}

// screen 102 (owner 12.11.2026 «Показывать число»): the watcher's pill says how many watch, the node's `watching`
// count; never who. Without a count the plain line.
export function watchLine(watching: number | null | undefined, say: (key: string, vars?: Record<string, string | number>) => string): string {
  return typeof watching === "number" && watching > 0 ? say("app.table.watching_n", { n: watching }) : say("app.table.watching");
}

// screen 98 (owner 12.11.2026 «Как в архиве»): the pause every player agreed to, from the node (`state.paused`, unix
// seconds); null while the game runs or once it is over.
export function pausedOf(board: { over?: boolean; state?: Record<string, unknown> } | null | undefined): { by: number; until: number } | null {
  const p = board?.state?.paused as { by?: unknown; until?: unknown } | undefined;
  if (!board || board.over || !p || typeof p.by !== "number" || typeof p.until !== "number") return null;
  return { by: p.by, until: p.until };
}

// screen 97 «Nikos ran out of time · the move passed to you · 1 of 3 passes»: the last move was a pass and the node
// counts that seat's passes in a row (`state.passes`, relay PASS_LIMIT 3 makes them a spectator). Null otherwise.
export const PASS_LIMIT = 3;
export function passedOf(board: { over?: boolean; state?: Record<string, unknown> } | null | undefined): { seat: number; n: number } | null {
  if (!board || board.over) return null;
  const moves = board.state?.moves as Array<{ seat: number; pass?: boolean }> | undefined;
  const last = moves?.[moves.length - 1];
  const n = (board.state?.passes as Record<string, number> | undefined)?.[String(last?.seat)];
  if (!last?.pass || typeof n !== "number" || n < 1) return null;
  return { seat: last.seat, n };
}

type SayLine = (key: string, values?: Record<string, string | number>) => string;

/** Screen 172 under «Waiting for a neighbour»: «seen within 1 km · open 1 h 40 min» — the table's circle (area_radius) and the
 *  time to its end (open_until, as the list says it); a part the node did not send is left out, none at all — empty. */
export function waitLine(view: TableView, nowSeconds: number, say: SayLine): string {
  const r = view.area_radius && view.area_radius > 0 ? radiusWord(view.area_radius) : null;
  const left = timeLeft(view.open_until, nowSeconds);
  return subParts([
    r && say("app.table.seen_within", { r: say(r.key, { n: r.n }) }),
    left && say(left.h === 0 ? "app.table.open_m" : left.m === 0 ? "app.table.open_h" : "app.table.open_hm", left),
  ]);
}

/** The table's address a neighbour opens (router.ts ROUTES.table: `/table/<id>`). */
export const tableLink = (origin: string, id: string): string => `${origin.replace(/\/+$/, "")}${ROUTES.table}/${encodeURIComponent(id)}`;

/** The words that carry the table into a talk: its name and the link (put in the field, the person sends it). */
export const inviteText = (say: SayLine, title: string, link: string): string => say("app.table.invite_text", { title, link });

/** The talks the Invite sheet offers: the inbox's open conversations, in its order (a match or an offer is not a talk yet). */
export const inviteChats = (items: ReadonlyArray<Record<string, unknown>>): InboxChatRow[] =>
  items.filter((i) => i.kind === "chat" && i.state !== "ended") as unknown as InboxChatRow[];
