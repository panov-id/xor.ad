// Step 8: tables — a game for a company (chat spec §6, §6.1; protocol §4.6).
//
// A table is not a group chat: it sits next to the feed, it is public, and the
// node sees the board and every line. A person sits at one table at a time;
// setting a table up seats its author and stands them up from the previous one
// in the same transaction. A table is answered only to a live seat — to anyone
// else it is the 404 of a table that does not exist (SEC-4).
//
// Built here: set up, look, sit, stand, speak, move and pass, and the first
// round opened by a `rematch` proposal, liking a table and resigning. Not yet: the socket
// ticket, confirming a new game, draw and undo, congratulating,
// kicking. Lines and the name get the moderator's verdict (lib/moderator.ts:
// the model, or the rules with no model): published at once, or refused 422
// with the reason. Nothing waits for a person.

import { OPEN_FOR } from "../lib/table_sweeper.ts";
import { route } from "../lib/router.ts";
import { json, readJson } from "../lib/http.ts";
import { quantise } from "../lib/feed_geo.ts";
import { query, type Query, transaction } from "../lib/db.ts";
import { type Caller, callerOf, refuse } from "../lib/identity_guard.ts";
import { base64urlToBytes, bytesToBase64url, sha256hex, sunsetHeader } from "../lib/identity_auth.ts";
import { check, checkAll, FEED_READ_LIMITS, GAME_WORD_LIMITS } from "../lib/rate_limit.ts";
import { cursorConfigured, openCursor, sealCursor } from "../lib/cursor.ts";
import { myTables, tablesPage } from "../lib/tables_feed.ts";
import { log } from "../lib/log.ts";
import { drawFirst, SET_SEATS, stepGame, turnAfter } from "../lib/tables_engine.ts";
import { judgeWord } from "../lib/tables_word.ts";
import { readText } from "../lib/feed_verdict.ts";
import { judge, offerOf } from "../lib/moderator.ts";
import { foldLines, hasInvisible } from "../lib/names.ts";
import {
  comeBack, pauseGame, resumeGame,
  applyOverdue, bandBetween, blockedEither, boardFor, CLASSES, CONFIRM_WINDOW_MS, emptyState, PAUSE_ASK_MS, leaveTable, LINE_LIMITS, lockGame, MOVE_WINDOW_MS, RADII, resign, scoreOf, SEAT_LIMITS, SOLO_LIMITS, startRound, STICKER_LIMITS, TABLE_CREATE_LIMITS, tableEvent, TICKET_LIMITS, TICKET_SECONDS, touch, type GameState,
} from "../lib/tables.ts";

// The word of hangman, if the move carries one, and its cap before the model:
// words are 4-12 letters (lib/tables_word.ts), 64 code points is past any of them.
const WORD_MAX = 64;
const wordOf = (move: unknown): string | null => {
  const word = typeof move === "object" && move !== null ? (move as { word?: unknown }).word : undefined;
  return typeof word === "string" ? word : null;
};


const UUID = /^[0-9a-fA-F-]{36}$/;
const STICKER = /^[a-z0-9_-]{1,40}$/;
const graphemes = (text: string) => [...new Intl.Segmenter().segment(text)].length;
// The database holds a name to 256 bytes and a line to 2048 (db/064): 24 or
// 128 graphemes can be more — a family emoji is some 25 bytes — and past the
// CHECK the insert failed as a 503 (verifier of GC2). Refused here instead.
const bytes = (text: string) => new TextEncoder().encode(text).length;
const tooManyBytes = () => refuse("invalid_body", "too long in bytes", 400, { reason: "too_many_bytes" });
const notFound = () => refuse("not_found", "no such table", 404);
const unavailable = (error: unknown) => {
  log("error", "table request failed", { error: String(error) });
  return refuse("unavailable", "the node cannot write right now", 503);
};

interface Seat {
  id: string;
  seat_no: number;
  joined_at: Date;
  playing: boolean;
}

// The caller's live seat at this table, with the table locked; null is the
// 404 whatever the reason — no table, closed, or not seated (SEC-4).
async function seatAt(run: Query, tableId: string, identity: string): Promise<Seat | null> {
  if (!UUID.test(tableId)) return null;
  const [table] = await run(`SELECT 1 FROM tables WHERE id = $1 AND closed_at IS NULL FOR UPDATE`, [tableId]);
  if (!table) return null;
  const [seat] = await run<Seat>(
    `SELECT id, seat_no, joined_at, playing_from IS NOT NULL AS playing FROM table_seats
      WHERE table_id = $1 AND identity = $2 AND left_at IS NULL`,
    [tableId, identity],
  );
  if (!seat) return null;
  await applyOverdue(run, tableId);
  return seat;
}

// A table request: the caller, then a transaction with the caller's live seat.
// A route that already verified the signature passes its caller in, so the
// request is not verified twice.
async function atTable(
  req: Request,
  tableId: string,
  step: (run: Query, caller: Caller, seat: Seat) => Promise<Response>,
  known?: Caller,
): Promise<Response> {
  const caller = known ?? await callerOf(req);
  if (caller instanceof Response) return caller;
  return await transaction(async (run) => {
    const seat = await seatAt(run, tableId, caller.identityId);
    if (!seat) return notFound();
    return await step(run, caller, seat);
  }).catch(unavailable);
}



async function create(req: Request): Promise<Response> {
  const caller = await callerOf(req);
  if (caller instanceof Response) return caller;
  const body = await readJson<Record<string, unknown>>(req);
  if (!body) return refuse("invalid_body", "the body is not json", 400);
  const nonce = typeof body.nonce === "string" ? base64urlToBytes(body.nonce) : null;
  if (!nonce || nonce.length !== 16) return refuse("invalid_body", "nonce must be 16 bytes, base64url", 400);
  const game = body.class ?? body.game;
  if (typeof game !== "string" || !(CLASSES as readonly string[]).includes(game)) {
    return refuse("invalid_body", "class must be one of the seven board classes", 400);
  }
  const set = typeof body.set === "string" && body.set.length >= 1 && body.set.length <= 40 ? body.set : null;
  const seats = Number.isInteger(body.seats) && (body.seats as number) >= 2 && (body.seats as number) <= 6
    ? body.seats as number
    : null;
  const lat = typeof body.lat === "number" && Math.abs(body.lat) <= 90 ? body.lat : null;
  const lon = typeof body.lon === "number" && Math.abs(body.lon) <= 180 ? body.lon : null;
  const radius = RADII.includes(body.area_radius as number) ? body.area_radius as number : null;
  if (set === null || seats === null || lat === null || lon === null || radius === null) {
    return refuse("invalid_body", "set, seats (2–6), lat, lon and area_radius are required", 400);
  }
  // The seats of each class (chat spec §6, the table of classes): two for a
  // grid, dots, dice and the word; up to four for dominoes and physics; up to
  // six for the deck.
  const most = ({ grid: 2, dots: 2, dice: 2, word: 2, free: 4, physics: 4, deck: 6 } as Record<string, number>)[game];
  if (seats > most) return refuse("invalid_body", `a ${game} table seats at most ${most}`, 400);
  // A set may seat fewer than its class (lib/tables_engine.ts SET_SEATS).
  const setMost = set === null ? undefined : SET_SEATS[game]?.[set];
  if (setMost !== undefined && seats > setMost) return refuse("invalid_body", `a ${set} table seats at most ${setMost}`, 400);
  // screen 85 (owner 12.11.2026 «Срок на узле»): open for 30, 60, 120 or 240 minutes; none — while someone sits
  const openFor = body.open_for === undefined || body.open_for === null ? null : body.open_for;
  if (openFor !== null && !(OPEN_FOR as readonly unknown[]).includes(openFor)) {
    return refuse("invalid_body", "open_for is 30, 60, 120 or 240 minutes", 400);
  }
  const name = body.name === undefined || body.name === null ? null : body.name;
  if (name !== null && (typeof name !== "string" || graphemes(name) < 1 || graphemes(name) > 24)) {
    return refuse("invalid_body", "name is up to 24 characters", 400);
  }
  if (typeof name === "string" && bytes(name) > 256) return tooManyBytes();
  if (typeof name === "string" && hasInvisible(name)) {
    return refuse("invalid_body", "the name has characters nobody can see", 400);
  }
  // A table's name gets the moderator's verdict before the table is made
  // (lib/moderator.ts; owner 13.10.2026: the model alone, no person queue):
  // passed, it is the name; refused, the table is not made and the author
  // hears why, 422 `name_refused`, and can choose another name or none.
  // The model is the dearest step, so a request the transaction below would
  // turn away never reaches it: one over the hour's limit (looked at, not
  // counted — the transaction counts) and a repeat of a nonce already used.
  const over = TABLE_CREATE_LIMITS.map((limit) => check(limit, caller.identityId, Date.now(), false)).find((v) => !v.allowed);
  if (over) {
    return refuse("rate_limited", "too many tables this hour", 429, {}, { "retry-after": String(over.retryAfterSeconds) });
  }
  const repeat = typeof name === "string" &&
    ((await query(`SELECT 1 FROM nonces WHERE session_id = $1 AND nonce = $2`, [caller.sessionId, nonce])) ?? []).length > 0;
  if (typeof name === "string" && !repeat) {
    const judgement = await judge({ kind: "table_name", text: name, flags: readText(name) });
    if (!judgement.publish) return refuse("name_refused", judgement.reason, 422, offerOf(judgement));
  }
  const cleanName = typeof name === "string" ? name : null;

  return await transaction<Response>(async (run) => {
    // The nonce first: a repeat gets the table it made (protocol §2).
    const fresh = await run(
      `INSERT INTO nonces (session_id, nonce, route, status, response)
       VALUES ($1, $2, 'POST /tables', 200, 'null'::jsonb) ON CONFLICT DO NOTHING RETURNING nonce`,
      [caller.sessionId, nonce],
    );
    if (fresh.length === 0) {
      const [kept] = await run<{ route: string; response: unknown }>(
        `SELECT route, response FROM nonces WHERE session_id = $1 AND nonce = $2`,
        [caller.sessionId, nonce],
      );
      if (!kept || kept.route !== "POST /tables") {
        return refuse("invalid_body", "this nonce was used on another route", 409);
      }
      return json(kept.response, 201, sunsetHeader());
    }
    const allowed = checkAll(TABLE_CREATE_LIMITS, caller.identityId);
    if (!allowed.allowed) {
      return refuse("rate_limited", "too many tables this hour", 429, {}, {
        "retry-after": String(allowed.retryAfterSeconds),
      });
    }
    // Standing up from the previous table is the first step (§6.1).
    await leaveTable(run, caller.identityId);
    const [table] = await run<{ id: string }>(
      `INSERT INTO tables (brand, game, set, seats, name, name_pending, lat, lon, area_radius, created_by, open_until)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, CASE WHEN $11::int IS NULL THEN NULL ELSE now() + make_interval(mins => $11::int) END) RETURNING id`,
      [caller.brand ?? "unattributed", game, set, seats, cleanName, null, lat, lon, radius, caller.identityId, openFor],
    );
    await run(
      `INSERT INTO table_seats (table_id, identity, seat_no, playing_from) VALUES ($1, $2, 1, now())`,
      [table.id, caller.identityId],
    );
    await run(`INSERT INTO table_games (table_id, class, state) VALUES ($1, $2, $3::text::jsonb)`, [table.id, game, JSON.stringify(emptyState())]);
    const answer = { id: table.id };
    await run(`UPDATE nonces SET response = $3::text::jsonb WHERE session_id = $1 AND nonce = $2`, [caller.sessionId, nonce, JSON.stringify(answer)]);
    return json(answer, 201, sunsetHeader());
  }).catch(unavailable);
}

async function look(req: Request, tableId: string): Promise<Response> {
  return await atTable(req, tableId, async (run, caller, seat) => {
    const [table] = await run<{ game: string; set: string; seats: number; name: string | null; like_count: number; solo: boolean; lat: number; lon: number; area_radius: number; open_until: number | null }>(
      `SELECT game, set, seats, name, like_count, solo_since IS NOT NULL AS solo, lat, lon, area_radius,
              floor(extract(epoch from open_until))::int AS open_until FROM tables WHERE id = $1`,
      [tableId],
    );
    const [counts] = await run<{ playing: number; watching: number }>(
      `SELECT count(*) FILTER (WHERE playing_from IS NOT NULL)::int AS playing,
              count(*) FILTER (WHERE playing_from IS NULL)::int AS watching
         FROM table_seats WHERE table_id = $1 AND left_at IS NULL`,
      [tableId],
    );
    // No running game: the last one, over, with its final score (screen 19 C).
    const running = await lockGame(run, tableId);
    const [last] = running ? [] : await run<{ state: GameState; seq: number; pending: unknown; turn_due: Date | null }>(
      `SELECT state, seq, pending, NULL::timestamptz AS turn_due FROM table_games
        WHERE table_id = $1 ORDER BY started_at DESC LIMIT 1`,
      [tableId],
    );
    // Who sits where, by seat and name — never the identity (§8.11).
    const seats = await run<{ seat: number; name: string; role: string; away_m: number | null }>(
      `SELECT s.seat_no AS seat, i.name, s.away_m,
              CASE WHEN s.playing_from IS NULL THEN 'watching' ELSE 'playing' END AS role
         FROM table_seats s JOIN identities i ON i.id = s.identity
        WHERE s.table_id = $1 AND s.left_at IS NULL ORDER BY s.seat_no`,
      [tableId],
    );
    // Lines from the moment of sitting down, and none of those the caller hid.
    const lines = await run<{ id: string; seat: number; kind: string; text: string | null; sticker: string | null; refuses_seat: number | null; created_at: number }>(
      `SELECT l.id, l.seat_no AS seat, l.kind, l.text, l.sticker, l.refuses_seat,
              floor(extract(epoch from l.created_at))::int AS created_at FROM table_lines l
        WHERE l.table_id = $1 AND l.visible_at IS NOT NULL AND l.created_at >= $2
          AND NOT EXISTS (SELECT 1 FROM hidden_messages h WHERE h.identity = $3 AND h.table_line_id = l.id)
        ORDER BY l.created_at`,
      [tableId, seat.joined_at, caller.identityId],
    );
    return json({
      id: tableId,
      class: table.game,
      set: table.set,
      name: table.name,
      like_count: table.like_count,
      solo: table.solo,
      playing: counts.playing,
      watching: counts.watching,
      // how many seats the table has (owner 12.11.2026 «Места в виде стола», screens 188/256: the free ones dimmed)
      seat_count: table.seats,
      // screen 85/80: when the table closes by its time (unix seconds), null while it lives as long as someone sits
      open_until: table.open_until,
      // the published centre, the same rounded point the list gives (lib/tables_feed.ts), never the author's place
      centre: quantise({ lat: table.lat, lon: table.lon }, table.area_radius),
      // the radius the table is published on, metres (T-049: «seen within {r}»); the radius, not the place
      area_radius: table.area_radius,
      seat: seat.seat_no,
      is_playing: seat.playing,
      // screen 107 (owner 12.11.2026 «Как в архиве»): beside a player playing alone, a guest's name is not given
      // until the guest is let to play; the guest sees their own
      // and the guest's rounded distance goes only there, beside a player alone
      seats: seats.map(({ away_m, ...s }) =>
        table.solo && s.role === "watching" && s.seat !== seat.seat_no
          ? { ...s, name: "", ...(away_m === null ? {} : { away: away_m }) }
          : s
      ),
      board: boardFor(running ?? last ?? null, await scoreOf(run, tableId), !running && !!last, seat.seat_no, counts.playing),
      lines,
    }, 200, sunsetHeader());
  });
}

async function sit(req: Request, tableId: string): Promise<Response> {
  const caller = await callerOf(req);
  if (caller instanceof Response) return caller;
  const allowed = checkAll(SEAT_LIMITS, caller.identityId);
  if (!allowed.allowed) {
    return refuse("rate_limited", "too many attempts to sit this hour", 429, {}, {
      "retry-after": String(allowed.retryAfterSeconds),
    });
  }
  if (!UUID.test(tableId)) return notFound();
  const me = caller.identityId;
  // screen 107: the guest's distance to the table's published centre, measured on the guest's device (privacy §6),
  // optional; the node never gets the guest's place
  const away = awayOf(await readJson<{ away?: unknown }>(req.clone()));
  return await transaction<Response>(async (run) => {
    const [table] = await run(`SELECT 1 FROM tables WHERE id = $1 AND closed_at IS NULL FOR UPDATE`, [tableId]);
    if (!table) return notFound();
    const [here] = await run<{ table_id: string; seat_no: number }>(
      `SELECT table_id, seat_no FROM table_seats WHERE identity = $1 AND left_at IS NULL`,
      [me],
    );
    if (here && here.table_id === tableId) {
      // the view gives the centre only to a seat, so the device sits, measures, and tells the distance on a second sit
      if (away !== null) await run(`UPDATE table_seats SET away_m = $3 WHERE table_id = $1 AND identity = $2 AND left_at IS NULL`, [tableId, me, away]);
      return json({ seat: here.seat_no }, 200, sunsetHeader());
    }
    // screen 96: the one who stepped away from a game of two sits again within two minutes — on their own seat
    if (!here) {
      const back = await comeBack(run, tableId, me);
      if (back !== null) return json({ seat: back }, 200, sunsetHeader());
    }
    // One's own table, and only to its own seated person: the screen says
    // "you are at …" and stands you up there (C5).
    if (here) return refuse("already_seated", "stand up from your table first", 409, { table: here.table_id });
    // Bands each with each, and no block either way — one answer for both, so
    // the refusal is not an oracle (§6.1).
    const [bar] = await run(
      `SELECT 1 FROM table_seats s JOIN identities o ON o.id = s.identity JOIN identities me ON me.id = $2
        WHERE s.table_id = $1 AND s.left_at IS NULL
          AND (NOT ${bandBetween("me", "o")} OR ${blockedEither("me.id", "o.id")})
        LIMIT 1`,
      [tableId, me],
    );
    if (bar) return refuse("unavailable", "this table is not available", 409);
    const [seat] = await run<{ seat_no: number }>(
      `INSERT INTO table_seats (table_id, identity, seat_no, away_m)
       SELECT $1, $2, coalesce(max(seat_no), 0) + 1, $3 FROM table_seats WHERE table_id = $1
       RETURNING seat_no`,
      [tableId, me, away],
    );
    await tableEvent(run, tableId, "seat");
    return json({ seat: seat.seat_no }, 200, sunsetHeader());
  }).catch(unavailable);
}

// The guest's distance as the device says it: whole hundreds of metres, 100 to 100 km (db/095); anything else is none.
export function awayOf(body: { away?: unknown } | null): number | null {
  const m = body?.away;
  return typeof m === "number" && Number.isInteger(m) && m % 100 === 0 && m >= 100 && m <= 100_000 ? m : null;
}

async function stand(req: Request, tableId: string): Promise<Response> {
  return await atTable(req, tableId, async (run, caller) => {
    await leaveTable(run, caller.identityId);
    return new Response(null, { status: 204, headers: sunsetHeader() });
  });
}

async function speak(req: Request, tableId: string): Promise<Response> {
  // The signature first: the model below is asked only for a live session,
  // never for whoever can reach the node.
  const known = await callerOf(req);
  if (known instanceof Response) return known;
  const body = await readJson<{ kind?: unknown; text?: unknown; sticker?: unknown; seat?: unknown }>(req.clone());
  // A line's verdict, given before the table's transaction since the model
  // may take up to its timeout (lib/moderator.ts; owner 13.10.2026: the model
  // alone, no person queue). Only for a text the checks below would take; one
  // they refuse is refused there, unasked.
  const said = typeof body?.text === "string" ? foldLines(body.text).trim() : "";
  const asks = ["line", "application", "refusal"].includes(body?.kind as string) && said &&
    graphemes(said) <= 128 && bytes(said) <= 2048 && !hasInvisible(said);
  if (asks) {
    // Who may cost a model call: a live seat at an open table, checked without
    // a lock and outside the transaction (the model's timeout must not hold
    // one); the transaction below checks the seat again under its lock. Same
    // 404 as atTable for anyone not seated (SEC-4).
    if (!UUID.test(tableId)) return notFound();
    const seated = await query(
      `SELECT 1 FROM table_seats s JOIN tables t ON t.id = s.table_id
        WHERE s.table_id = $1 AND s.identity = $2 AND s.left_at IS NULL AND t.closed_at IS NULL`,
      [tableId, known.identityId],
    );
    if (seated === null) return unavailable("seat check failed");
    if (seated.length === 0) return notFound();
    const allowed = checkAll(LINE_LIMITS, known.identityId);
    if (!allowed.allowed) {
      return refuse("rate_limited", "too many lines this minute", 429, {}, {
        "retry-after": String(allowed.retryAfterSeconds),
      });
    }
  }
  const judgement = asks ? await judge({ kind: "table_line", text: said, flags: readText(said) }) : null;
  return await atTable(req, tableId, async (run, caller, seat) => {
    const kind = body?.kind;
    if (kind === "sticker") {
      if (typeof body?.sticker !== "string" || !STICKER.test(body.sticker)) {
        return refuse("invalid_body", "sticker must be a catalogue name", 400);
      }
      const allowed = checkAll(STICKER_LIMITS, caller.identityId);
      if (!allowed.allowed) {
        return refuse("rate_limited", "too many stickers this minute", 429, {}, {
          "retry-after": String(allowed.retryAfterSeconds),
        });
      }
      // Our own catalogue: no queue, shown at once (DATA-20).
      const [line] = await run<{ id: string }>(
        `INSERT INTO table_lines (brand, table_id, author_identity, sticker, seat_no, kind, visible_at)
         VALUES ($1, $2, $3, $4, $5, 'sticker', now()) RETURNING id`,
        [caller.brand ?? "unattributed", tableId, caller.identityId, body.sticker, seat.seat_no],
      );
      await touch(run, tableId);
      await tableEvent(run, tableId, "line", line.id);
      return json({ id: line.id }, 200, sunsetHeader());
    }
    if (kind !== "line" && kind !== "application" && kind !== "refusal") {
      return refuse("invalid_body", "kind is line, application, refusal or sticker", 400);
    }
    const text = typeof body?.text === "string" ? foldLines(body.text).trim() : "";
    if (!text || graphemes(text) > 128) return refuse("invalid_body", "text is 1 to 128 characters", 400);
    if (bytes(text) > 2048) return tooManyBytes();
    if (hasInvisible(text)) return refuse("invalid_body", "the line has characters nobody can see", 400);
    if (kind === "refusal" && !seat.playing) return refuse("refused", "only a player refuses", 409);
    // A refusal names the applicant's seat (db/070): an applicant of this round.
    const target = kind === "refusal" ? body?.seat : null;
    if (kind === "refusal") {
      if (!Number.isInteger(target)) return refuse("invalid_body", "a refusal names the applicant's seat", 400);
      const [applicant] = await run(
        `SELECT 1 FROM table_seats s JOIN table_lines l ON l.table_id = s.table_id AND l.author_identity = s.identity
          WHERE s.table_id = $1 AND s.seat_no = $2 AND s.left_at IS NULL AND s.playing_from IS NULL
            AND l.kind = 'application'
            AND l.created_at >= coalesce((SELECT max(started_at) FROM table_games WHERE table_id = $1), '-infinity')
          LIMIT 1`,
        [tableId, target],
      );
      if (!applicant) return refuse("refused", "that seat has not applied this round", 409);
    }
    if (kind === "application") {
      if (seat.playing) return refuse("refused", "you are already playing", 409);
      // One application per game: the game's start is the border (§6.1).
      const [already] = await run(
        `SELECT 1 FROM table_lines l WHERE l.table_id = $1 AND l.author_identity = $2 AND l.kind = 'application'
            AND l.created_at >= coalesce((SELECT max(started_at) FROM table_games WHERE table_id = $1), '-infinity')
          LIMIT 1`,
        [tableId, caller.identityId],
      );
      if (already) return refuse("refused", "one application per game", 409);
    }
    // The verdict given above: published, the line is public at once, 200;
    // refused, nothing is written and the author hears why, 422.
    if (!judgement || judgement.publish !== true) {
      return refuse("moderation_refused", judgement?.reason ?? "the line was not published", 422, offerOf(judgement));
    }
    const [line] = await run<{ id: string }>(
      `INSERT INTO table_lines (brand, table_id, author_identity, text, seat_no, kind, refuses_seat, visible_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, now()) RETURNING id`,
      [caller.brand ?? "unattributed", tableId, caller.identityId, text, seat.seat_no, kind, target ?? null],
    );
    await touch(run, tableId);
    await tableEvent(run, tableId, "line", line.id);
    return json({ id: line.id }, 200, sunsetHeader());
  }, known);
}

async function move(req: Request, tableId: string): Promise<Response> {
  // The signature first: the model below is asked only for a live session.
  const known = await callerOf(req);
  if (known instanceof Response) return known;
  const raw = await req.clone().text();
  let body: { seq?: unknown; move?: unknown; pass?: unknown } | null = null;
  try {
    body = JSON.parse(raw);
  } catch { /* refused below */ }
  // The model is the dear step: only a seated caller, a word of a sane length
  // and inside the hour's limit reach it (security plan row 12, 16.11.2026).
  if (body && body.pass !== true && wordOf(body.move) !== null) {
    if ([...wordOf(body.move)!].length > WORD_MAX) return refuse("illegal_move", "the word is too long", 409, { reason: "shape" });
    const seated = await transaction((run) => seatAt(run, tableId, known.identityId)).catch(() => null);
    if (!seated) return notFound();
    const allowed = checkAll(GAME_WORD_LIMITS, known.identityId);
    if (!allowed.allowed) {
      return refuse("rate_limited", "too many words this hour", 429, {}, { "retry-after": String(allowed.retryAfterSeconds) });
    }
  }
  // A hangman word is published text: the moderator's verdict first (lib/tables_word.ts).
  const wordRefused = body && body.pass !== true ? await judgeWord(body.move) : null;
  return await atTable(req, tableId, async (run, _caller, seat) => {
    if (!body || !Number.isInteger(body.seq)) return refuse("invalid_body", "seq is required", 400);
    if (wordRefused !== null) return refuse("moderation_refused", wordRefused.reason, 422, offerOf(wordRefused));
    const pass = body.pass === true;
    if (!pass && (body.move === undefined || body.move === null || JSON.stringify(body.move).length > 1024)) {
      return refuse("illegal_move", "a move is a value up to 1 KiB", 409, { reason: "shape" });
    }
    const game = await lockGame(run, tableId);
    const [{ set: tableSet }] = await run<{ set: string }>(`SELECT set FROM tables WHERE id = $1`, [tableId]);
    if (!game || game.state.turn === null) return refuse("not_your_turn", "no game is running", 409);
    if (game.state.paused) return refuse("paused", "the game is paused", 409);
    const hash = await sha256hex(new TextEncoder().encode(raw));
    // The same body at the version it was made against answers the same board
    // (DATA-24, SEC-11); any other stale version is refused.
    const [last] = await run<{ last_move_hash: string | null }>(
      `SELECT last_move_hash FROM table_games WHERE id = $1`,
      [game.id],
    );
    if (body.seq === game.seq - 1 && last?.last_move_hash === hash) {
      return json({ board: boardFor(game, {}, false, seat.seat_no) }, 200, sunsetHeader());
    }
    if (body.seq !== game.seq) return refuse("stale_seq", "the board has moved on", 409, { seq: game.seq });
    const s = game.state;
    const turn = game.state.turn!;
    if (!seat.playing || s.order[turn] !== seat.seat_no) return refuse("not_your_turn", "not your turn", 409);
    const step = stepGame(s, tableSet, body.move, pass, seat.seat_no);
    if ("refused" in step) {
      return refuse("illegal_move", "the move breaks the class's rules", 409, { reason: step.refused });
    }
    const { over, shown } = step;
    for (const scored of step.scores) {
      await run(
        `INSERT INTO table_scores (seat_id, points)
         SELECT id, $3 FROM table_seats WHERE table_id = $1 AND seat_no = $2
         ON CONFLICT (seat_id) DO UPDATE SET points = table_scores.points + $3, updated_at = now()`,
        [tableId, scored.seat, scored.points],
      );
    }
    s.board.push(pass ? { seat: seat.seat_no, pass: true } : { seat: seat.seat_no, move: shown });
    if (pass) s.passes[seat.seat_no] = (s.passes[seat.seat_no] ?? 0) + 1;
    else delete s.passes[seat.seat_no];
    s.turn = turnAfter(s, turn, step);
    const due = over ? null : new Date(Date.now() + MOVE_WINDOW_MS);
    const [after] = await run<{ seq: number }>(
      `UPDATE table_games SET state = $2::text::jsonb, seq = seq + 1, last_move_hash = $3, turn_due = $4,
              ended_at = CASE WHEN $5 THEN now() END
        WHERE id = $1 RETURNING seq`,
      [game.id, JSON.stringify(s), hash, due, over],
    );
    // The move in words, seen by everyone seated (§6, 09.09.2026); the engine
    // writes it, so it needs no queue.
    const [said] = await run<{ id: string }>(
      `INSERT INTO table_lines (brand, table_id, author_identity, text, seat_no, kind, visible_at)
       SELECT brand, id, NULL, $2, $3, 'move', now() FROM tables WHERE id = $1 RETURNING id`,
      [tableId, pass ? `seat ${seat.seat_no} passed` : `seat ${seat.seat_no} moved`, seat.seat_no],
    );
    await touch(run, tableId);
    await tableEvent(run, tableId, "line", said.id);
    await tableEvent(run, tableId, "board");
    return json(
      { board: boardFor({ ...game, seq: after.seq, turn_due: due }, await scoreOf(run, tableId), over, seat.seat_no) },
      200,
      sunsetHeader(),
    );
  }, known);
}

// A new round: applicants take the free places in the order they applied
// (§6.1, "silence admits by the number of places"), the running game ends,
// and a fresh one starts with the players in seat order.

async function propose(req: Request, tableId: string): Promise<Response> {
  const body = await readJson<{ kind?: unknown }>(req.clone());
  return await atTable(req, tableId, async (run, _caller, seat) => {
    if (!seat.playing) return refuse("refused", "only a player proposes", 409);
    if (body?.kind !== "rematch" && body?.kind !== "pause" && body?.kind !== "resume") {
      return refuse("invalid_body", "rematch, pause or resume; draw and undo are not yet", 400);
    }
    const game = await lockGame(run, tableId);
    // screen 98: any player ends a pause at once, no asking
    if (body.kind === "resume") {
      if (!game?.state.paused) return refuse("not_paused", "the game is not paused", 409);
      await resumeGame(run, game);
      await tableEvent(run, tableId, "board");
      return json({ state: "resumed" }, 200, sunsetHeader());
    }
    if (game?.pending) return refuse("pending_exists", "a proposal is already open", 409);
    if (body.kind === "pause") {
      if (!game || game.state.turn === null) return refuse("not_running", "no game is running", 409);
      if (game.state.paused) return refuse("paused", "the game is already paused", 409);
      const id = crypto.randomUUID();
      const asked = { id, kind: "pause", by: seat.seat_no, answers: { [seat.seat_no]: "accept" }, until: Math.floor((Date.now() + PAUSE_ASK_MS) / 1000) };
      await run(`UPDATE table_games SET pending = $2::text::jsonb WHERE id = $1`, [game.id, JSON.stringify(asked)]);
      await tableEvent(run, tableId, "board");
      return json({ id }, 200, sunsetHeader());
    }
    const id = crypto.randomUUID();
    const seated = await run<{ seat_no: number }>(
      `SELECT seat_no FROM table_seats WHERE table_id = $1 AND left_at IS NULL AND playing_from IS NOT NULL ORDER BY seat_no`,
      [tableId],
    );
    // Alone at the table there is nobody to ask: the round starts.
    if (seated.length <= 1) {
      await startRound(run, tableId);
      return json({ id }, 200, sunsetHeader());
    }
    // T-048: who moves first is drawn now, so the screen can say it while the others get ready (poker: the blinds).
    const [kind] = await run<{ game: string; set: string }>(`SELECT game, set FROM tables WHERE id = $1`, [tableId]);
    const first = kind.game === "deck" && kind.set === "poker" ? undefined : drawFirst(seated.map((p) => p.seat_no));
    const pending = {
      id, kind: "rematch", by: seat.seat_no, answers: { [seat.seat_no]: "accept" },
      until: Math.floor((Date.now() + CONFIRM_WINDOW_MS) / 1000),
      ...(first === undefined ? {} : { first }),
    };
    if (game) await run(`UPDATE table_games SET pending = $2::text::jsonb WHERE id = $1`, [game.id, JSON.stringify(pending)]);
    else {
      const [t] = await run<{ game: string }>(`SELECT game FROM tables WHERE id = $1`, [tableId]);
      await run(
        `INSERT INTO table_games (table_id, class, state, pending) VALUES ($1, $2, $3::text::jsonb, $4::text::jsonb)`,
        [tableId, t.game, JSON.stringify(emptyState()), JSON.stringify(pending)],
      );
    }
    return json({ id }, 200, sunsetHeader());
  });
}

async function answer(req: Request, tableId: string, pid: string): Promise<Response> {
  const body = await readJson<{ answer?: unknown }>(req.clone());
  return await atTable(req, tableId, async (run, _caller, seat) => {
    if (!seat.playing) return refuse("refused", "only a player answers", 409);
    const game = await lockGame(run, tableId);
    const pending = game?.pending as { id: string; first?: number; answers: Record<string, string> } | null;
    if (!game || !pending || pending.id !== pid) return refuse("not_found", "no such proposal", 404);
    if (body?.answer === "decline") {
      await run(`UPDATE table_games SET pending = NULL WHERE id = $1`, [game.id]);
      return json({ state: "declined" }, 200, sunsetHeader());
    }
    if (body?.answer !== "accept") return refuse("invalid_body", "answer is accept or decline", 400);
    pending.answers[seat.seat_no] = "accept";
    const players = await run<{ seat_no: number }>(
      `SELECT seat_no FROM table_seats WHERE table_id = $1 AND left_at IS NULL AND playing_from IS NOT NULL`,
      [tableId],
    );
    if (players.every((p) => pending.answers[p.seat_no] === "accept") && (pending as { kind?: string }).kind === "pause") {
      await pauseGame(run, game, (pending as unknown as { by: number }).by);
      await tableEvent(run, tableId, "board");
      return json({ state: "paused" }, 200, sunsetHeader());
    }
    if (players.every((p) => pending.answers[p.seat_no] === "accept")) {
      await run(`UPDATE table_games SET pending = NULL WHERE id = $1`, [game.id]);
      await startRound(run, tableId, pending.first);
      return json({ state: "started" }, 200, sunsetHeader());
    }
    await run(`UPDATE table_games SET pending = $2::text::jsonb WHERE id = $1`, [game.id, JSON.stringify(pending)]);
    return json({ state: "waiting" }, 200, sunsetHeader());
  });
}

// Liking a table without sitting (§6.1, 17.09.2026): only a table the caller
// could sit at — open, someone seated, bands each with each, no block either
// way; anything else is the 404 of a table that does not exist.
async function like(req: Request, tableId: string): Promise<Response> {
  const caller = await callerOf(req);
  if (caller instanceof Response) return caller;
  if (!UUID.test(tableId)) return notFound();
  const me = caller.identityId;
  return await transaction<Response>(async (run) => {
    const [open] = await run(
      `SELECT 1 FROM tables t WHERE t.id = $1 AND t.closed_at IS NULL
          AND EXISTS (SELECT 1 FROM table_seats s WHERE s.table_id = t.id AND s.left_at IS NULL)
          AND NOT EXISTS (SELECT 1 FROM table_seats s JOIN identities o ON o.id = s.identity JOIN identities me ON me.id = $2
                           WHERE s.table_id = t.id AND s.left_at IS NULL
                             AND (NOT ${bandBetween("me", "o")} OR ${blockedEither("me.id", "o.id")}))
        FOR UPDATE OF t`,
      [tableId, me],
    );
    if (!open) return notFound();
    const added = await run(
      `INSERT INTO table_likes (table_id, identity) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING 1`,
      [tableId, me],
    );
    if (added.length > 0) await run(`UPDATE tables SET like_count = like_count + 1 WHERE id = $1`, [tableId]);
    return json({ state: "liked" }, 200, sunsetHeader());
  }).catch(unavailable);
}

async function unlike(req: Request, tableId: string): Promise<Response> {
  const caller = await callerOf(req);
  if (caller instanceof Response) return caller;
  if (UUID.test(tableId)) {
    const done = await transaction(async (run) => {
      const gone = await run(`DELETE FROM table_likes WHERE table_id = $1 AND identity = $2 RETURNING 1`, [
        tableId,
        caller.identityId,
      ]);
      if (gone.length > 0) await run(`UPDATE tables SET like_count = like_count - 1 WHERE id = $1`, [tableId]);
      return true;
    }).catch((error) => unavailable(error));
    if (done instanceof Response) return done;
  }
  return new Response(null, { status: 204, headers: sunsetHeader() });
}

async function giveUp(req: Request, tableId: string): Promise<Response> {
  return await atTable(req, tableId, async (run, _caller, seat) => {
    if (!seat.playing) return refuse("refused", "only a player resigns", 409);
    await resign(run, tableId, seat.seat_no);
    const [said] = await run<{ id: string }>(
      `INSERT INTO table_lines (brand, table_id, author_identity, text, seat_no, kind, visible_at)
       SELECT brand, id, NULL, $2, $3, 'move', now() FROM tables WHERE id = $1 RETURNING id`,
      [tableId, `seat ${seat.seat_no} resigned`, seat.seat_no],
    );
    await touch(run, tableId);
    await tableEvent(run, tableId, "line", said.id);
    await tableEvent(run, tableId, "board");
    await tableEvent(run, tableId, "seat");
    return new Response(null, { status: 204, headers: sunsetHeader() });
  });
}

// POST /tables/:id/nudge — «your turn» (design 25.10 B5; protocol §4.6): a seated person nudges the one whose turn it
// is, and the nudge reaches that person's chats list room and table room as a `nudge` frame (chat/relay.ts). One a
// minute per table (limits.tsv tables.nudge.seconds), kept in tables.nudged_at so every node counts the same minute.
// Not one's own turn: a nudge to oneself is refused. Who is nudged never leaves the node.
export const NUDGE_SECONDS = 60; // limits.tsv tables.nudge.seconds

async function nudge(req: Request, tableId: string): Promise<Response> {
  return await atTable(req, tableId, async (run, _caller, seat) => {
    if (!seat.playing) return refuse("refused", "only a player nudges", 409);
    const game = await lockGame(run, tableId);
    if (!game || game.state.turn === null) return refuse("not_your_turn", "no game is running", 409);
    if (game.state.paused) return refuse("paused", "the game is paused", 409);
    const turnSeat = game.state.order[game.state.turn];
    if (turnSeat === seat.seat_no) return refuse("refused", "it is your own turn", 409);
    const [present] = await run<{ ok: boolean }>(
      `SELECT true AS ok FROM table_seats WHERE table_id = $1 AND seat_no = $2 AND left_at IS NULL`, [tableId, turnSeat]);
    // the turn's seat is empty: nobody to nudge, and the table's minute is not spent on it
    if (!present) return refuse("refused", "nobody sits in that seat", 409);
    const [stamped] = await run<{ ok: boolean }>(
      `UPDATE tables SET nudged_at = now()
        WHERE id = $1 AND (nudged_at IS NULL OR nudged_at <= now() - interval '${NUDGE_SECONDS} seconds')
       RETURNING true AS ok`,
      [tableId],
    );
    if (!stamped) {
      const [left] = await run<{ s: number }>(
        `SELECT GREATEST(1, ceil(extract(epoch from nudged_at + interval '${NUDGE_SECONDS} seconds' - now())))::int AS s
           FROM tables WHERE id = $1`,
        [tableId],
      );
      return refuse("rate_limited", "this table was nudged a moment ago", 429, {}, { "retry-after": String(left?.s ?? NUDGE_SECONDS) });
    }
    await run(
      `SELECT pg_notify('inbox_frame', ts.identity::text || '|' || $3)
         FROM table_seats ts WHERE ts.table_id = $1 AND ts.seat_no = $2 AND ts.left_at IS NULL`,
      [tableId, turnSeat, JSON.stringify({ type: "nudge", data: { table: tableId, seat: seat.seat_no } })],
    );
    return new Response(null, { status: 204, headers: sunsetHeader() });
  });
}

// POST /tables/:id/ticket — a one-time ticket for the table's socket (protocol
// §4.6, §4.4), only from a live seat (SEC-4), thirty seconds (SEC-15). The
// room it opens carries `line`, `board` and `seat` frames and is closed 4005
// when the seat is lost (chat/relay.ts).
async function ticket(req: Request, tableId: string): Promise<Response> {
  return await atTable(req, tableId, async (run, caller) => {
    const allowed = checkAll(TICKET_LIMITS, caller.identityId);
    if (!allowed.allowed) {
      return refuse("rate_limited", "too many tickets this minute", 429, {}, {
        "retry-after": String(allowed.retryAfterSeconds),
      });
    }
    const token = bytesToBase64url(crypto.getRandomValues(new Uint8Array(32)));
    await run(
      `INSERT INTO socket_tickets (token_hash, session, table_id, expires_at)
       VALUES ($1, $2, $3, now() + interval '${TICKET_SECONDS} seconds')`,
      [await sha256hex(new TextEncoder().encode(token)), caller.sessionId, tableId],
    );
    return json({ ticket: token, expires_in: TICKET_SECONDS }, 200, sunsetHeader());
  });
}

// GET /tables — the tables near the viewer, a page at a time (П18; who sees
// which, lib/tables_feed.ts). The place and the radius are the feed's and are
// checked as there; reads count against the feed's own limit, because a list
// of tables answers the same question about a place the feed does.
const LIST_PAGE = 30;
const LIST_RADIUS_CEILING = 25000;

// Playing alone while waiting (§6.2, owner 2026-10-25): the seated person who
// plays at a table with no round under way marks it, so neighbours see "playing
// alone" and may sit down and apply; the node keeps the moment only — the
// puzzle stays on the device. A round under way refuses 409; a round starting
// clears the mark (startRound). Taking it off is always allowed.
async function solo(req: Request, tableId: string, on: boolean): Promise<Response> {
  return await atTable(req, tableId, async (run, caller, seat) => {
    const allowed = checkAll(SOLO_LIMITS, caller.identityId);
    if (!allowed.allowed) {
      return refuse("rate_limited", "too many marks of playing alone this minute", 429, {}, {
        "retry-after": String(allowed.retryAfterSeconds),
      });
    }
    if (on) {
      if (!seat.playing) return refuse("not_playing", "only a player plays alone at a table", 409);
      const running = await lockGame(run, tableId);
      if (running && running.state.order.length >= 2) return refuse("game_running", "a round is under way", 409);
    }
    await run(`UPDATE tables SET solo_since = ${on ? "coalesce(solo_since, now())" : "NULL"} WHERE id = $1`, [tableId]);
    await tableEvent(run, tableId, "seat");
    return new Response(null, { status: 204, headers: sunsetHeader() });
  });
}

async function list(req: Request): Promise<Response> {
  const caller = await callerOf(req);
  if (caller instanceof Response) return caller;
  const allowed = checkAll(FEED_READ_LIMITS, caller.identityId);
  if (!allowed.allowed) {
    return refuse("rate_limited", "too many reads of the feed", 429, {}, {
      "retry-after": String(allowed.retryAfterSeconds),
    });
  }
  const url = new URL(req.url);
  const lat = Number(url.searchParams.get("lat"));
  const lon = Number(url.searchParams.get("lon"));
  const radius = Number(url.searchParams.get("radius"));
  if (url.searchParams.get("lat") === null || !Number.isFinite(lat) || lat < -90 || lat > 90) {
    return refuse("invalid_body", "lat is missing or not a latitude", 400);
  }
  if (url.searchParams.get("lon") === null || !Number.isFinite(lon) || lon < -180 || lon > 180) {
    return refuse("invalid_body", "lon is missing or not a longitude", 400);
  }
  // Whole metres, as the openapi says (verifier of P18: a fraction slipped through).
  if (!Number.isInteger(radius) || radius < 100 || radius > LIST_RADIUS_CEILING) {
    return refuse("invalid_body", `radius must be whole metres between 100 and ${LIST_RADIUS_CEILING}`, 400);
  }
  if (!cursorConfigured()) return refuse("unavailable", "the node cannot answer right now", 503);
  const after = url.searchParams.get("after");
  let from: { micros: string; id: string } | null = null;
  if (after) {
    from = await openCursor("tables", after);
    if (!from) return refuse("invalid_body", "after is not a cursor from this list", 400);
  }
  const page = await tablesPage(caller.identityId, { lat, lon }, radius, from, LIST_PAGE);
  if (!page) return refuse("unavailable", "the node cannot answer right now", 503);
  // One's own tables (П18b), on the first page only, wherever they stand.
  const mine = from ? null : await myTables(caller.identityId);
  if (!from && !mine) return refuse("unavailable", "the node cannot answer right now", 503);
  return json({
    items: page.cards,
    next: page.more && page.last ? await sealCursor("tables", page.last.micros, page.last.id) : null,
    ...(mine ? { mine } : {}),
  }, 200, sunsetHeader());
}

route("GET", "/tables", (c) => list(c.req));
route("POST", "/tables", (c) => create(c.req));
route("POST", "/tables/:id/ticket", (c) => ticket(c.req, c.params.id));
route("POST", "/tables/:id/like", (c) => like(c.req, c.params.id));
route("DELETE", "/tables/:id/like", (c) => unlike(c.req, c.params.id));
route("POST", "/tables/:id/resign", (c) => giveUp(c.req, c.params.id));
route("POST", "/tables/:id/nudge", (c) => nudge(c.req, c.params.id));
route("GET", "/tables/:id", (c) => look(c.req, c.params.id));
route("POST", "/tables/:id/seat", (c) => sit(c.req, c.params.id));
route("DELETE", "/tables/:id/seat", (c) => stand(c.req, c.params.id));
route("POST", "/tables/:id/solo", (c) => solo(c.req, c.params.id, true));
route("DELETE", "/tables/:id/solo", (c) => solo(c.req, c.params.id, false));
route("POST", "/tables/:id/lines", (c) => speak(c.req, c.params.id));
route("POST", "/tables/:id/moves", (c) => move(c.req, c.params.id));
route("POST", "/tables/:id/proposals", (c) => propose(c.req, c.params.id));
route("POST", "/tables/:id/proposals/:pid", (c) => answer(c.req, c.params.id, c.params.pid));
