// Step 8: what a table is made of beyond its routes (chat spec §6, §6.1;
// protocol §4.6). The routes live in routes/tables.ts; this file holds what
// other paths call too — standing up from a table (five paths lead here), the
// overdue turn, the sweeper — so that each rule is written once.
//
// The engine here keeps turn order, the board's version and the three-pass
// rule for every class. The per-class checks of the §6 table (a domino end, a
// closed dot area, a letter not repeated) are not here yet: a move is stored as
// the client sent it, and `illegal_move` is only a shape refusal.

import { queryOrThrow, type Query, transaction } from "./db.ts";
import type { Limit } from "./rate_limit.ts";
import type { Dots } from "./tables_dots.ts";
import { type Deck, deckFor } from "./tables_deck.ts";
import { type Word, wordFor } from "./tables_word.ts";
import type { Grid } from "./tables_grid.ts";
import type { Dice } from "./tables_dice.ts";
import { type Free, freeFor } from "./tables_free.ts";
import type { Physics } from "./tables_physics.ts";
import { type Sea, seaFor } from "./tables_sea.ts";
import { type Poker, pokerFor } from "./tables_poker.ts";
import { log } from "./log.ts";
import { drawFirst, passGame, startState } from "./tables_engine.ts";

const HOUR = 60 * 60 * 1000;

// docs/facts/limits.tsv, by name.
export const MOVE_WINDOW_MS = 5 * 60 * 1000; // table.move.window
export const PAUSE_MS = 30 * 60 * 1000; // screen 98 «up to 30 min · the table waits»
export const STEP_AWAY_MS = 2 * 60 * 1000; // screen 96 «if he's not back in 2 min, you win»
export const PASS_LIMIT = 3; // table.pass.limit
// Ten seconds to say "I am here" to a new game (§6.1; 30 s until 07.12.2026, owner: variant C of T-048).
export const CONFIRM_WINDOW_MS = 10 * 1000; // table.confirm.window
// The ask for a pause (screen 98) keeps its thirty seconds: its own number, not the start's.
export const PAUSE_ASK_MS = 30 * 1000; // limits.tsv table.pause.window
export const IDLE_MINUTES = 60; // table.idle.span
export const TABLE_CREATE_LIMITS: Limit[] = [{ name: "tables-create", max: 4, windowMs: HOUR }]; // tables.create.hour
export const SEAT_LIMITS: Limit[] = [{ name: "seat-attempts", max: 30, windowMs: HOUR }]; // seat.attempts.hour
export const STICKER_LIMITS: Limit[] = [{ name: "table-sticker", max: 6, windowMs: 60_000 }]; // sticker.minute
// Each mark or unmark of solo play writes the table and notifies its stream (review 2026-10-26): a person toggles rarely.
export const SOLO_LIMITS: Limit[] = [{ name: "table-solo", max: 6, windowMs: 60_000 }]; // solo.minute
// A text line (line, application, refusal) costs a model call each (lib/moderator.ts):
// counted per identity like a chat message, chat.messages.minute (60).
export const LINE_LIMITS: Limit[] = [{ name: "table-line", max: 60, windowMs: 60_000 }]; // as chat.messages.minute
export const TICKET_LIMITS: Limit[] = [{ name: "table-ticket", max: 60, windowMs: 60_000 }]; // as chat.messages.minute, a ticket is a socket
export const TICKET_SECONDS = 30; // ticket.lifetime

export const CLASSES = ["grid", "free", "dots", "deck", "dice", "physics", "word"] as const;
export const RADII = [100, 300, 1000, 3000, 10000];

// The game's state, the same shape for every class: who plays in which order,
// whose turn it is, consecutive passes per seat, and the moves so far. The
// seat numbers are what goes out; an identity never does (§8.11).
export interface GameState {
  order: number[];
  turn: number | null; // index into order; null before the first round
  passes: Record<string, number>;
  board: { seat: number; move?: unknown; pass?: true }[];
  dots?: Dots; // the dots class keeps its field here (lib/tables_dots.ts)
  deck?: Deck; // the deck class: stock and hands, cut per viewer (lib/tables_deck.ts)
  word?: Word; // the text class: the word, shown to its setter only (lib/tables_word.ts)
  grid?: Grid; // checkers, chess: pieces by cell and the con claimed (lib/tables_grid.ts)
  dice?: Dice; // backgammon: the roll of this turn and the con claimed (lib/tables_dice.ts)
  free?: Free; // dominoes: boneyard and hands, cut per viewer (lib/tables_free.ts)
  physics?: Physics; // chapayev: pieces by cell (lib/tables_physics.ts)
  sea?: Sea; // battleship, a grid set: fleets cut per viewer (lib/tables_sea.ts)
  poker?: Poker; // hold'em, a deck set: stock and hands cut per viewer (lib/tables_poker.ts)
  winners?: number[]; // set when the game is over: the seats that won, empty for a draw (lib/tables_engine.ts winnersOf)
  // screen 96 (owner 12.11.2026 «Таймер на узле»): a player of a game of two stood up; back within STEP_AWAY_MS they sit
  // on the same seat, else the other wins (settleGone). The identity stays inside the node: boardFor gives seat and until.
  gone?: { seat: number; identity: string; until: number };
  // screen 98 (owner 12.11.2026 «Как в архиве»): a pause every player agreed to; the turn's clock stands until `until`
  // (ms) or a player resumes, then the turn starts afresh (resumeGame)
  paused?: { by: number; until: number };
}

export const emptyState = (): GameState => ({ order: [], turn: null, passes: {}, board: [] });

// "Each with each" of §8.2, for two identities aliased `a` and `b`: both are
// inside each other's band. The same arithmetic as routes/hidden.ts.
export function bandBetween(a: string, b: string): string {
  const band = (x: string) =>
    `BETWEEN (CASE WHEN ${x}.age <= 20 THEN greatest(13, ${x}.age - 2) ELSE least(21, ${x}.age - 2) END)
         AND (CASE WHEN ${x}.age <= 20 THEN ${x}.age + 2 ELSE 1000 END)`;
  return `(${b}.age ${band(a)} AND ${a}.age ${band(b)})`;
}

// A block either way between two identity expressions.
export const blockedEither = (a: string, b: string) =>
  `EXISTS (SELECT 1 FROM blocks bl WHERE (bl.blocker_identity = ${a} AND bl.blocked_identity = ${b})
                                     OR (bl.blocker_identity = ${b} AND bl.blocked_identity = ${a}))`;

interface GameRow {
  id: string;
  state: GameState;
  seq: number;
  pending: { id: string; kind: string; by: number; until?: number; first?: number; answers?: Record<string, string> } | null;
  turn_due: Date | null;
}

// The table's running game under a row lock, or none.
export async function lockGame(run: Query, tableId: string): Promise<GameRow | null> {
  const [game] = await run<GameRow>(
    `SELECT id, state, seq, pending, turn_due FROM table_games
      WHERE table_id = $1 AND ended_at IS NULL FOR UPDATE`,
    [tableId],
  );
  return game ?? null;
}

// The next turn after `from`, and its term. With fewer than two playing, the
// game is over at once (the owner's decision of 2026-09-18).
function advance(run: Query, game: GameRow, from: Date): Promise<unknown> {
  const s = game.state;
  if (s.order.length < 2) {
    return run(
      `UPDATE table_games SET state = $2::text::jsonb, seq = seq + 1, turn_due = NULL, ended_at = now() WHERE id = $1`,
      [game.id, JSON.stringify(s)],
    );
  }
  s.turn = s.turn === null ? 0 : (s.turn + 1) % s.order.length;
  return run(
    `UPDATE table_games SET state = $2::text::jsonb, seq = seq + 1, turn_due = $3 WHERE id = $1`,
    [game.id, JSON.stringify(s), new Date(from.getTime() + MOVE_WINDOW_MS)],
  );
}

// A seat leaves the game (stood up, three passes, blocked away): out of the
// order; if it was their turn, the turn moves on.
async function dropFromOrder(run: Query, game: GameRow, seat: number, now: Date): Promise<void> {
  const s = game.state;
  const at = s.order.indexOf(seat);
  if (at < 0) return;
  const wasTurn = s.turn === at;
  s.order.splice(at, 1);
  if (s.order.length < 2) {
    await run(
      `UPDATE table_games SET state = $2::text::jsonb, seq = seq + 1, turn_due = NULL, ended_at = now() WHERE id = $1`,
      [game.id, JSON.stringify(s)],
    );
    return;
  }
  if (s.turn !== null && at < s.turn) s.turn -= 1;
  if (!wasTurn) {
    await run(`UPDATE table_games SET state = $2::text::jsonb, seq = seq + 1 WHERE id = $1`, [game.id, JSON.stringify(s)]);
    return;
  }
  // The seat after the leaver now stands at the leaver's index.
  s.turn = at % s.order.length;
  await run(
    `UPDATE table_games SET state = $2::text::jsonb, seq = seq + 1, turn_due = $3 WHERE id = $1`,
    [game.id, JSON.stringify(s), new Date(now.getTime() + MOVE_WINDOW_MS)],
  );
}

// screen 96: the one who stepped away sits again within STEP_AWAY_MS — on their own seat, the game goes on and the
// turn's clock starts afresh. Returns the seat, or null when there is nothing to come back to.
export async function comeBack(run: Query, tableId: string, identity: string): Promise<number | null> {
  const game = await lockGame(run, tableId);
  const gone = game?.state.gone;
  if (!game || !gone || gone.identity !== identity || Date.now() >= gone.until) return null;
  await run(
    `UPDATE table_seats SET left_at = NULL WHERE id = (SELECT id FROM table_seats WHERE table_id = $1 AND identity = $2 AND seat_no = $3
       ORDER BY left_at DESC NULLS LAST LIMIT 1)`,
    [tableId, identity, gone.seat],
  );
  delete game.state.gone;
  const due = game.state.turn === null ? null : new Date(Date.now() + MOVE_WINDOW_MS);
  await run(`UPDATE table_games SET state = $2::text::jsonb, seq = seq + 1, turn_due = $3 WHERE id = $1`, [game.id, JSON.stringify(game.state), due]);
  await tableEvent(run, tableId, "seat");
  await tableEvent(run, tableId, "board");
  return gone.seat;
}

// screen 98: the game stands still — the clock off — until a player resumes or the pause runs out (resumePaused).
export async function pauseGame(run: Query, game: { id: string; state: GameState }, by: number): Promise<void> {
  game.state.paused = { by, until: Date.now() + PAUSE_MS };
  await run(`UPDATE table_games SET state = $2::text::jsonb, seq = seq + 1, turn_due = NULL, pending = NULL WHERE id = $1`, [game.id, JSON.stringify(game.state)]);
}

// screen 98 «Resume»: the pause ends, the turn's clock starts afresh for whoever's turn it is.
export async function resumeGame(run: Query, game: { id: string; state: GameState }): Promise<void> {
  delete game.state.paused;
  const due = game.state.turn === null ? null : new Date(Date.now() + MOVE_WINDOW_MS);
  await run(`UPDATE table_games SET state = $2::text::jsonb, seq = seq + 1, turn_due = $3 WHERE id = $1`, [game.id, JSON.stringify(game.state), due]);
}

// screen 98: pauses past their thirty minutes resume by themselves. Run by the tables' sweep.
export async function resumePaused(): Promise<number> {
  let resumed = 0;
  for (let i = 0; i < 500; i++) {
    const done = await transaction<boolean>(async (run) => {
      const [row] = await run<{ table_id: string }>(
        `SELECT table_id FROM table_games WHERE ended_at IS NULL AND (state->'paused'->>'until')::bigint <= $1
          ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED`,
        [Date.now()],
      );
      if (!row) return false;
      const game = await lockGame(run, row.table_id);
      if (game?.state.paused) {
        await resumeGame(run, game);
        await tableEvent(run, row.table_id, "board");
      }
      return true;
    });
    if (!done) break;
    resumed++;
  }
  return resumed;
}

// screen 96: the ones not back in time — the game is over and the one who stayed won. Run by the tables' sweep.
export async function settleGone(): Promise<number> {
  let settled = 0;
  for (let i = 0; i < 500; i++) {
    const done = await transaction<boolean>(async (run) => {
      const [row] = await run<{ table_id: string }>(
        `SELECT table_id FROM table_games WHERE ended_at IS NULL AND (state->'gone'->>'until')::bigint <= $1
          ORDER BY id LIMIT 1 FOR UPDATE SKIP LOCKED`,
        [Date.now()],
      );
      if (!row) return false;
      const game = await lockGame(run, row.table_id);
      if (!game?.state.gone) return true;
      const s = game.state;
      const away = s.gone!.seat;
      delete s.gone;
      s.order = s.order.filter((x) => x !== away);
      s.winners = [...s.order];
      s.turn = null;
      await run(`UPDATE table_games SET state = $2::text::jsonb, seq = seq + 1, turn_due = NULL, ended_at = now() WHERE id = $1`, [game.id, JSON.stringify(s)]);
      for (const w of s.winners) {
        await run(
          `INSERT INTO table_scores (seat_id, points)
           SELECT id, 1 FROM table_seats WHERE table_id = $1 AND seat_no = $2 AND left_at IS NULL
           ON CONFLICT (seat_id) DO UPDATE SET points = table_scores.points + 1, updated_at = now()`,
          [row.table_id, w],
        );
      }
      await tableEvent(run, row.table_id, "board");
      return true;
    });
    if (!done) break;
    settled++;
  }
  return settled;
}

// A round begins: those who applied take the free places, the running game
// ends, the new one starts with everyone playing (moved from routes/tables.ts
// for W14-TC: the expiry of a confirmation starts the round from here).
export async function startRound(run: Query, tableId: string, first?: number): Promise<void> {
  const [table] = await run<{ game: string; set: string; seats: number }>(
    `SELECT game, set, seats FROM tables WHERE id = $1`,
    [tableId],
  );
  const running = await lockGame(run, tableId);
  const since = running
    ? (await run<{ started_at: Date }>(`SELECT started_at FROM table_games WHERE id = $1`, [running.id]))[0].started_at
    : new Date(0);
  if (running) await run(`UPDATE table_games SET ended_at = now(), turn_due = NULL WHERE id = $1`, [running.id]);
  await run(
    `UPDATE table_seats s SET playing_from = now() WHERE s.id IN (
       SELECT s2.id FROM table_seats s2
         JOIN LATERAL (SELECT min(l.created_at) AS at FROM table_lines l
                        WHERE l.table_id = s2.table_id AND l.author_identity = s2.identity
                          AND l.kind = 'application' AND l.created_at >= $3) a ON a.at IS NOT NULL
        WHERE s2.table_id = $1 AND s2.left_at IS NULL AND s2.playing_from IS NULL
          -- Refused in words by a player this round: waits for the next (§6.1).
          AND NOT EXISTS (SELECT 1 FROM table_lines r WHERE r.table_id = $1 AND r.kind = 'refusal'
                             AND r.refuses_seat = s2.seat_no AND r.created_at >= $3)
        ORDER BY a.at
        LIMIT greatest(0, $2 - (SELECT count(*) FROM table_seats
                                 WHERE table_id = $1 AND left_at IS NULL AND playing_from IS NOT NULL)))`,
    [tableId, table.seats, since],
  );
  const players = await run<{ seat_no: number }>(
    `SELECT seat_no FROM table_seats WHERE table_id = $1 AND left_at IS NULL AND playing_from IS NOT NULL
      ORDER BY seat_no LIMIT $2`,
    [tableId, table.seats],
  );
  const seats = players.map((p) => p.seat_no);
  const state = startState(table.game, table.set, seats, seats.length >= 2 ? drawFirst(seats, first) : undefined);
  const playable = state.order.length >= 2;
  await run(
    `INSERT INTO table_games (table_id, class, state, turn_due, ended_at) VALUES ($1, $2, $3::text::jsonb, $4, $5)`,
    [tableId, table.game, JSON.stringify(state), playable ? new Date(Date.now() + MOVE_WINDOW_MS) : null, playable ? null : new Date()],
  );
  // A round started: whoever played alone while waiting plays with people now (§6.2).
  await run(`UPDATE tables SET solo_since = NULL WHERE id = $1`, [tableId]);
  await touch(run, tableId);
  await tableEvent(run, tableId, "board");
  await tableEvent(run, tableId, "seat");
}

// Overdue turns become passes, in order, each with its own seq (OPS-12, OPS-3,
// OPS-4); three in a row seat the player as a spectator. An expired proposal
// goes too. Called by every request to the table and by the autopass job.
export async function applyOverdue(run: Query, tableId: string): Promise<void> {
  const game = await lockGame(run, tableId);
  if (!game) return;
  if (game.pending?.until && game.pending.until * 1000 <= Date.now() && game.pending.kind === "pause") {
    // screen 98: a pause nobody agreed to in time is simply not taken — nobody becomes a spectator for it
    await run(`UPDATE table_games SET pending = NULL WHERE id = $1`, [game.id]);
    game.pending = null;
    await tableEvent(run, tableId, "board");
  }
  if (game.pending?.until && game.pending.until * 1000 <= Date.now()) {
    // The window ran out (§6.1, W14-TC): whoever did not say "I am here" is a
    // spectator now — playing_from empty, a way back by an application as for
    // everyone — and the round starts with those who did, when they are two.
    const confirmed = new Set(Object.keys(game.pending.answers ?? {}).map(Number));
    const players = await run<{ seat_no: number }>(
      `SELECT seat_no FROM table_seats WHERE table_id = $1 AND left_at IS NULL AND playing_from IS NOT NULL`,
      [tableId],
    );
    const silent = players.map((p) => p.seat_no).filter((seat) => !confirmed.has(seat));
    if (silent.length > 0) {
      await run(
        `UPDATE table_seats SET playing_from = NULL WHERE table_id = $1 AND seat_no = ANY($2::int[]) AND left_at IS NULL`,
        [tableId, silent],
      );
      await tableEvent(run, tableId, "seat");
    }
    const drawn = game.pending.first;
    await run(`UPDATE table_games SET pending = NULL WHERE id = $1`, [game.id]);
    game.pending = null;
    if (players.length - silent.length >= 2) {
      // the drawn seat may be among the silent now: startRound draws again among those who play
      await startRound(run, tableId, drawn);
      return;
    }
    await tableEvent(run, tableId, "board");
  }
  let due = game.turn_due;
  while (due && due.getTime() <= Date.now() && game.state.turn !== null) {
    const s = game.state;
    const seat = s.order[s.turn!];
    s.board.push({ seat, pass: true });
    s.passes[seat] = (s.passes[seat] ?? 0) + 1;
    // A set that keeps its own turns hears the pass too (lib/tables_engine.ts
    // passGame): the poker seat checks or folds, the durak defender takes.
    const passed = passGame(s, seat);
    for (const scored of passed?.scores ?? []) {
      await run(
        `INSERT INTO table_scores (seat_id, points)
         SELECT id, $3 FROM table_seats WHERE table_id = $1 AND seat_no = $2
         ON CONFLICT (seat_id) DO UPDATE SET points = table_scores.points + $3, updated_at = now()`,
        [tableId, scored.seat, scored.points],
      );
    }
    const nextAt = passed?.next === undefined ? -1 : s.order.indexOf(passed.next);
    if (passed?.over) {
      await run(
        `UPDATE table_games SET state = $2::text::jsonb, seq = seq + 1, turn_due = NULL, ended_at = now() WHERE id = $1`,
        [game.id, JSON.stringify(s)],
      );
    } else if (s.passes[seat] >= PASS_LIMIT) {
      delete s.passes[seat];
      await run(
        `UPDATE table_seats SET playing_from = NULL WHERE table_id = $1 AND seat_no = $2 AND left_at IS NULL`,
        [tableId, seat],
      );
      await dropFromOrder(run, game, seat, due);
      await tableEvent(run, tableId, "seat");
    } else if (nextAt >= 0) {
      s.turn = nextAt;
      await run(
        `UPDATE table_games SET state = $2::text::jsonb, seq = seq + 1, turn_due = $3 WHERE id = $1`,
        [game.id, JSON.stringify(s), new Date(due.getTime() + MOVE_WINDOW_MS)],
      );
    } else {
      await advance(run, game, due);
    }
    // One frame per applied pass: each has its own seq (OPS-12).
    await tableEvent(run, tableId, "board");
    game.seq += 1;
    const [next] = await run<{ turn_due: Date | null; ended: boolean }>(
      `SELECT turn_due, ended_at IS NOT NULL AS ended FROM table_games WHERE id = $1`,
      [game.id],
    );
    if (!next || next.ended) break;
    due = next.turn_due;
  }
}

// Resigning (§6): a one-sided declaration with no result — the seat stops
// playing and stays at the table as a spectator; a game of two is over.
export async function resign(run: Query, tableId: string, seat: number): Promise<void> {
  await run(`UPDATE table_seats SET playing_from = NULL WHERE table_id = $1 AND seat_no = $2 AND left_at IS NULL`, [
    tableId,
    seat,
  ]);
  const game = await lockGame(run, tableId);
  if (game) await dropFromOrder(run, game, seat, new Date());
}

// leave_table(identity) of §6.1 — a transaction step, not a database object
// (DATA-3): left_at and NOTIFY seat_left; the leaver's proposal goes; a
// playing leaver leaves the order; the last one out closes the table.
// Returns the table left, or null if the identity sat nowhere.
export async function leaveTable(run: Query, identity: string): Promise<string | null> {
  const [seat] = await run<{ table_id: string; seat_no: number; playing: boolean }>(
    `UPDATE table_seats SET left_at = now() WHERE identity = $1 AND left_at IS NULL
     RETURNING table_id, seat_no, playing_from IS NOT NULL AS playing`,
    [identity],
  );
  if (!seat) return null;
  // "<table>:<seat>:<identity>": the relay closes that identity's room of the
  // table 4005 (protocol §4.4). The identity stays inside the node.
  await run(`SELECT pg_notify('seat_left', $1)`, [`${seat.table_id}:${seat.seat_no}:${identity}`]);
  const game = await lockGame(run, seat.table_id);
  if (game) {
    if (game.pending?.by === seat.seat_no) {
      await run(`UPDATE table_games SET pending = NULL WHERE id = $1`, [game.id]);
    }
    // screen 96: one of two players stood up — the game waits STEP_AWAY_MS for them, the turn's clock stopped
    const s = game.state;
    if (seat.playing && s.order.length === 2 && s.order.includes(seat.seat_no) && !s.gone) {
      s.gone = { seat: seat.seat_no, identity, until: Date.now() + STEP_AWAY_MS };
      await run(`UPDATE table_games SET state = $2::text::jsonb, seq = seq + 1, turn_due = NULL WHERE id = $1`, [game.id, JSON.stringify(s)]);
    } else if (seat.playing) await dropFromOrder(run, game, seat.seat_no, new Date());
  }
  await run(
    `UPDATE tables SET closed_at = now() WHERE id = $1 AND closed_at IS NULL
        AND NOT EXISTS (SELECT 1 FROM table_seats WHERE table_id = $1 AND left_at IS NULL)`,
    [seat.table_id],
  );
  // Nobody playing is left to play alone (§6.2): the mark goes with the last player.
  await run(
    `UPDATE tables SET solo_since = NULL WHERE id = $1 AND solo_since IS NOT NULL
        AND NOT EXISTS (SELECT 1 FROM table_seats WHERE table_id = $1 AND left_at IS NULL AND playing_from IS NOT NULL)`,
    [seat.table_id],
  );
  await tableEvent(run, seat.table_id, "seat");
  if (seat.playing) await tableEvent(run, seat.table_id, "board");
  return seat.table_id;
}

// The autopass job (`table_autopass`, every 30 seconds): every overdue game,
// each in its own transaction so one bad table does not hold the rest.
export async function autopass(): Promise<number> {
  const due = await queryOrThrow<{ table_id: string }>(
    `SELECT table_id FROM table_games
      WHERE ended_at IS NULL
        AND (turn_due <= now() OR (pending->>'until')::bigint <= extract(epoch FROM now())::bigint)
      LIMIT 500`,
  );
  for (const { table_id } of due) {
    await transaction((run) => applyOverdue(run, table_id)).catch((error) =>
      log("error", "autopass failed", { error: String(error) })
    );
  }
  return due.length;
}

// The sweeper of §6.1, one operator: closed tables and tables silent for an
// hour go, and their seats, lines, games, scores and hidden rows with them by
// cascade. In batches, as the other sweepers.
export async function pruneTables(): Promise<number> {
  let total = 0;
  for (let batch = 0; batch < 100; batch++) {
    const [row] = await queryOrThrow<{ count: string }>(
      `WITH doomed AS (
         SELECT id FROM tables
          WHERE closed_at IS NOT NULL OR last_move_at < now() - interval '${IDLE_MINUTES} minutes'
          LIMIT 1000
       ), gone AS (DELETE FROM tables WHERE id IN (SELECT id FROM doomed) RETURNING 1)
       SELECT count(*)::text AS count FROM gone`,
    );
    const went = Number(row?.count ?? 0);
    total += went;
    if (went < 1000) break;
  }
  return total;
}

// Whom `{table, seat}` names, for POST /blocks (§8.9, protocol §4.8): the
// identity at that live seat, only if the caller sits at the same table and it
// is not the caller. Null otherwise, and the block route answers 204 anyway.
// Whether two identities sit at one table right now. A block made from the
// feed or a chat still parts them there (§6.1: whatever the block came from,
// the blocker stands up; X1, 27.09.2026).
export async function atOneTable(run: Query, me: string, other: string): Promise<boolean> {
  const [row] = await run(
    `SELECT 1 FROM table_seats mine JOIN table_seats theirs ON theirs.table_id = mine.table_id
      WHERE mine.identity = $1 AND mine.left_at IS NULL AND theirs.identity = $2 AND theirs.left_at IS NULL`,
    [me, other],
  );
  return !!row;
}

export async function seatedOther(run: Query, me: string, tableId: string, seatNo: number): Promise<string | null> {
  const [row] = await run<{ other: string }>(
    `SELECT o.identity AS other FROM table_seats o
       JOIN table_seats mine ON mine.table_id = o.table_id AND mine.identity = $1 AND mine.left_at IS NULL
      WHERE o.table_id = $2 AND o.seat_no = $3 AND o.left_at IS NULL AND o.identity <> $1`,
    [me, tableId, seatNo],
  );
  return row?.other ?? null;
}

// A line the caller may hide (POST /hidden {line}, screen 19): published, at
// the table they sit at, said since they sat down, and not their own.
export const HIDEABLE_LINE = `SELECT l.id FROM table_lines l
    JOIN table_seats s ON s.table_id = l.table_id AND s.identity = $1 AND s.left_at IS NULL
   WHERE l.id = $2 AND l.visible_at IS NOT NULL AND l.created_at >= s.joined_at
     AND l.kind IN ('line', 'application', 'refusal')
     AND l.author_identity IS DISTINCT FROM $1`;

// The board as this seat may see it. No class here keeps a hand yet, so
// nothing is cut; when one does, this is the one place that cuts it (§6.1).
// The table's score by seat: it lives on the seat and outlasts games (§6.1,
// table_scores); only live seats — the one who left does not take it along.
export async function scoreOf(run: Query, tableId: string): Promise<Record<string, number>> {
  const rows = await run<{ seat_no: number; points: number }>(
    `SELECT s.seat_no, sc.points FROM table_scores sc JOIN table_seats s ON s.id = sc.seat_id
      WHERE s.table_id = $1 AND s.left_at IS NULL`,
    [tableId],
  );
  return Object.fromEntries(rows.map((r) => [String(r.seat_no), r.points]));
}

export function boardFor(
  game: { state: GameState; seq: number; pending: unknown; turn_due: Date | null } | null,
  score: Record<string, number> = {},
  over = false,
  viewer: number | null = null,
  playing = 0,
) {
  if (!game) return null;
  const s = game.state;
  // The proposal as the screen shows it (§6.1): `until`, and "confirmed N of
  // M" — except with two at the table, where the count would say whether the
  // one other person is at the screen (decided 2026-09-10, W14-TC).
  const raw = game.pending as { answers?: Record<string, string> } | null;
  const pending = raw && playing > 2
    ? { ...raw, confirmed: Object.values(raw.answers ?? {}).filter((a) => a === "accept").length, of: playing }
    : raw;
  // The contract's Board (docs/api/openapi.yaml): whose turn by seat, the
  // turn's term as expires_at; score by seat from table_scores. What is
  // hidden is cut here and nowhere else (§6.1): a hand but one's own, the
  // stock but its size, a word but to its setter — `viewer` is the seat asking.
  const state: Record<string, unknown> = { order: s.order, moves: s.board };
  if (s.dots) state.dots = s.dots;
  if (s.deck) state.deck = deckFor(s.deck, viewer);
  if (s.word) state.word = wordFor(s.word, viewer);
  if (s.grid) state.grid = s.grid;
  if (s.dice) state.dice = s.dice;
  if (s.free) state.free = freeFor(s.free, viewer);
  if (s.physics) state.physics = s.physics;
  if (s.sea) state.sea = seaFor(s.sea, viewer);
  if (s.poker) state.poker = pokerFor(s.poker, viewer);
  // screen 96: who stepped away and until when (unix seconds) — never who they are
  // screen 98: the pause and its end (unix seconds); screen 97: lapsed turns by seat, of PASS_LIMIT
  if (s.paused) state.paused = { by: s.paused.by, until: Math.floor(s.paused.until / 1000) };
  state.passes = s.passes;
  if (s.gone) state.gone = { seat: s.gone.seat, until: Math.floor(s.gone.until / 1000) };
  return {
    seq: game.seq,
    state,
    turn: s.turn === null ? null : s.order[s.turn] ?? null,
    score,
    over,
    // who won, from the node (owner 12.11.2026): null while playing, [] a draw
    winners: over ? s.winners ?? null : null,
    expires_at: game.turn_due ? Math.floor(new Date(game.turn_due).getTime() / 1000) : null,
    pending: pending ?? null,
  };
}

// The board as a frame carries it (protocol §4.4 `board`): the running game,
// or the last one over, with the table's score — what GET /tables/:id answers.
export async function boardNow(run: Query, tableId: string, viewer: number | null = null) {
  const running = await lockGame(run, tableId);
  const [last] = running ? [] : await run<{ state: GameState; seq: number; pending: unknown; turn_due: Date | null }>(
    `SELECT state, seq, pending, NULL::timestamptz AS turn_due FROM table_games
      WHERE table_id = $1 ORDER BY started_at DESC LIMIT 1`,
    [tableId],
  );
  const [{ playing }] = await run<{ playing: number }>(
    `SELECT count(*)::int AS playing FROM table_seats WHERE table_id = $1 AND left_at IS NULL AND playing_from IS NOT NULL`,
    [tableId],
  );
  return boardFor(running ?? last ?? null, await scoreOf(run, tableId), !running && !!last, viewer, playing);
}

// Frames for a table's rooms (chat/relay.ts): `NOTIFY table_event` with
// "<table>|board", "<table>|seat" or "<table>|line|<line id>". The relay reads
// the state itself, so the notice stays far under Postgres's 8000 bytes
// whatever the board holds. Sent inside the writing transaction: it arrives
// on commit and not at all on a rollback.
// The table was moved at: its hour of silence counts from here (pruneTables).
export const touch = (run: Query, tableId: string) =>
  run(`UPDATE tables SET last_move_at = now() WHERE id = $1`, [tableId]);

export const tableEvent = (run: Query, tableId: string, kind: "board" | "seat" | "line", id = "") =>
  run(`SELECT pg_notify('table_event', $1)`, [`${tableId}|${kind}${id ? `|${id}` : ""}`]);
