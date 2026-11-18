// Spots (owner, 30.10.2026; db/094; docs/newdesign4/LOST_SPOTS §2, §4;
// BACKEND_GAPS rows 71, 74, 75, 77, 78): a place with a code of its own — a
// party, a door, a club. No geolocation anywhere: the node never learns where
// a spot is, and entry is by code alone.
//
//   POST   /spots                     the organiser makes one: name (judged as
//                                     a phrase), closed, hours (1..24), cap. The answer
//                                     carries the paper code a poster prints.
//   GET    /spots                     the organiser's own spots, with numbers.
//   GET    /spots/:id                 the organiser: everything and the numbers
//                                     (scans, inside, phrases — never a who);
//                                     a member: name, pinned, ends_at; anybody
//                                     else: "no such spot".
//   PATCH  /spots/:id/pinned          the organiser's pinned message: the first
//                                     line 140 graphemes, the lines after it
//                                     "useful"; judged as a phrase; null clears.
//   POST   /spots/:id/rotate          a new paper code; the old one matches
//                                     nothing, the members inside stay.
//   POST   /spots/:id/close           the organiser ends the spot.
//   POST   /spots/:id/extend          the organiser adds up to 24 hours, never
//                                     past 24 hours ahead; any number of times.
//   GET    /spots/:id/live            the organiser only: the live code of this
//                                     minute (lib/spot_code.ts) and when it ends.
//   GET    /s/:code                   public, no key, limited by address as
//                                     /l/:id: live (the name, counted as a scan)
//                                     or gone. A paper or a live code alike.
//   POST   /spots/join                a signed neighbour with a code, paper or
//                                     live: a membership row, nothing more.
//   GET    /spots/:id/messages        the spot's phrases, members only.
//   POST   /spots/:id/messages        a phrase into the spot, judged as a
//                                     street phrase is; members only.
//   POST   /spots/:id/leave           the row is gone; the organiser cannot.
//   POST   /spots/:id/complaints      "close this spot", counted as a lost's
//                                     complaint is: three counting ones from
//                                     different people close it; 202 always.
//
// Membership is a row (spot, identity), never a list (owner, 30.10): no route
// returns who is inside, the organiser reads count(*). The organiser is a
// member too — the row is written with the spot — so one check, memberOf,
// answers every member route. A stranger's probe learns nothing: every miss
// on a signed route is "no such spot", whatever the reason (unknown id, ended,
// not inside), as routes/lost.ts does for a phrase.

import { route } from "../lib/router.ts";
import { json, readJson } from "../lib/http.ts";
import { query, transaction } from "../lib/db.ts";
import { callerOf, refuse } from "../lib/identity_guard.ts";
import { checkAll, SPOT_COMPLAINT_LIMITS, SPOT_CREATE_LIMITS, SPOT_JOIN_LIMITS, SPOT_MESSAGE_LIMITS, SPOT_ORGANISER_LIMITS, SPOT_PAGE_LIMITS } from "../lib/rate_limit.ts";
import { clientAddress } from "../lib/client_ip.ts";
import { foldLines, hasInvisible } from "../lib/names.ts";
import { LIVE_SPOT, LIVE_SPOTS_MAX, TAKEDOWN_COMPLAINTS } from "../lib/feed_limits.ts";
import { judge, offerOf } from "../lib/moderator.ts";
import { readText } from "../lib/feed_verdict.ts";
import { sunsetHeader } from "../lib/identity_auth.ts";
import { inc } from "../lib/metrics.ts";
import { log } from "../lib/log.ts";
import { liveCode, newPaperCode, parseCode } from "../lib/spot_code.ts";

// Owner 09.11.2026: a spot lives as long as its organiser says, 24 hours at most;
// extended by up to 24 hours at a time, any number of times, never past 24 hours ahead.
export const HOURS_MAX = 24;
const hoursOf = (v: unknown): number | null => Number.isInteger(v) && (v as number) >= 1 && (v as number) <= HOURS_MAX ? v as number : null;
export const CAPS = [50, 300] as const;
// The name: 60 graphemes (SCREENS_spec "Точки"), the DDL's 512 bytes beneath.
export const NAME_MAX_GRAPHEMES = 60;
// A spot phrase is a feed phrase in length (routes/feed.ts).
export const MESSAGE_MAX_GRAPHEMES = 128;
// The pinned message: the first line is what the screen shows big, the lines
// after it are useful (sets, Wi-Fi, water, taxi, rules), each a phrase long.
export const PINNED_FIRST_LINE_GRAPHEMES = 140;
export const PINNED_LINE_GRAPHEMES = 128;
export const PINNED_MAX_LINES = 20;
export const PINNED_MAX_BYTES = 4096;
export const MESSAGES_PAGE = 200;
export { LIVE_SPOTS_MAX, TAKEDOWN_COMPLAINTS };
export const COMPLAINT_MONTHLY_LIMIT = 5;

const ID = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/;
const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });
const countGraphemes = (text: string): number => [...graphemes.segment(text)].length;
const NO_STORE = { "cache-control": "no-store", "referrer-policy": "no-referrer" };
const seconds = (at: Date | null): number | null => at === null ? null : Math.floor(at.getTime() / 1000);
const noSuchSpot = () => refuse("not_found", "no such spot", 404);
const cannotRead = () => refuse("unavailable", "the node cannot read right now", 503);
const cannotWrite = () => refuse("unavailable", "the node cannot write right now", 503);

for (const result of ["created", "read", "pinned", "rotated", "closed", "live", "preview", "joined", "message", "left", "complaint", "taken_down", "missed", "refused"]) {
  inc("relay_spots_total", { result }, 0);
}

type SpotRow = {
  id: string;
  organiser_identity: string;
  name: string;
  closed: boolean;
  ends_at: Date;
  cap: number | null;
  paper_code: string;
  pinned: string | null;
  scans: number;
  created_at: Date;
  inside: number;
  phrases: number;
};

const SPOT_COLUMNS = `s.id, s.organiser_identity, s.name, s.closed, s.ends_at, s.cap, s.paper_code, s.pinned, s.scans, s.created_at,
  (SELECT count(*)::int FROM spot_members m WHERE m.spot_id = s.id) AS inside,
  (SELECT count(*)::int FROM spot_messages p WHERE p.spot_id = s.id) AS phrases`;

// The organiser's view: everything, and numbers — never a who.
function organiserView(row: SpotRow) {
  return {
    id: row.id,
    name: row.name,
    closed: row.closed,
    ends_at: seconds(row.ends_at),
    cap: row.cap,
    paper_code: row.paper_code,
    pinned: row.pinned,
    scans: row.scans,
    inside: row.inside,
    phrases: row.phrases,
    created_at: seconds(row.created_at),
    mine: true,
  };
}

// A member's view: what the door told them and what the organiser pinned. No
// paper code (a member is not a poster), no numbers.
function memberView(row: SpotRow) {
  return { id: row.id, name: row.name, ends_at: seconds(row.ends_at), pinned: row.pinned, mine: false };
}

// One text line the way a phrase is read: folded, trimmed, visible, bounded.
function cleanLine(raw: unknown, max: number, what: string): string | Response {
  if (typeof raw !== "string") return refuse("invalid_body", `${what} is needed`, 400);
  const text = foldLines(raw).trim();
  if (text.length === 0) return refuse("invalid_body", `${what} is needed`, 400);
  if (text.includes("\n")) return refuse("invalid_body", `${what} is one line`, 400);
  if (countGraphemes(text) > max) return refuse("invalid_body", `${what} is ${max} characters at most`, 400);
  if (hasInvisible(text)) return refuse("invalid_body", `${what} has characters nobody can see`, 400);
  return text;
}

// A live spot the organiser owns, by id. Null means "no such spot" to them.
async function mySpot(id: string, organiser: string): Promise<SpotRow | null | undefined> {
  if (!ID.test(id)) return null;
  const rows = await query<SpotRow>(
    `SELECT ${SPOT_COLUMNS} FROM spots s WHERE s.id = $1 AND s.organiser_identity = $2 AND ${LIVE_SPOT}`,
    [id, organiser],
  );
  if (rows === null) return undefined;
  return rows[0] ?? null;
}

// A live spot the caller is inside, by id. The organiser is inside by the
// row written with the spot. Null: "no such spot" to them.
async function memberOf(id: string, identity: string): Promise<SpotRow | null | undefined> {
  if (!ID.test(id)) return null;
  const rows = await query<SpotRow>(
    `SELECT ${SPOT_COLUMNS} FROM spots s
      WHERE s.id = $1 AND ${LIVE_SPOT}
        AND EXISTS (SELECT 1 FROM spot_members m WHERE m.spot_id = s.id AND m.identity = $2)`,
    [id, identity],
  );
  if (rows === null) return undefined;
  return rows[0] ?? null;
}

// ── POST /spots ──────────────────────────────────────────────────────────────

async function create(req: Request): Promise<Response> {
  const caller = await callerOf(req);
  if (caller instanceof Response) return caller;
  const limited = checkAll(SPOT_CREATE_LIMITS, caller.identityId);
  if (!limited.allowed) {
    return refuse("rate_limited", "too many spots this hour", 429, {}, { "retry-after": String(limited.retryAfterSeconds) });
  }
  const body = await readJson<{ name?: unknown; closed?: unknown; hours?: unknown; cap?: unknown }>(req);
  if (!body) return refuse("invalid_body", "a name and hours are needed", 400);
  const name = cleanLine(body.name, NAME_MAX_GRAPHEMES, "name");
  if (name instanceof Response) return name;
  const hours = hoursOf(body.hours);
  if (hours === null) return refuse("invalid_body", `hours must be a whole number from 1 to ${HOURS_MAX}`, 400);
  const closed = body.closed === undefined ? true : body.closed;
  if (typeof closed !== "boolean") return refuse("invalid_body", "closed is true or false", 400);
  const cap = body.cap === undefined || body.cap === null ? null : body.cap;
  if (cap !== null && !CAPS.includes(cap as typeof CAPS[number])) {
    return refuse("invalid_body", `cap is ${CAPS.join(" or ")}, or none`, 400);
  }

  const held = await query<{ n: number }>(
    `SELECT count(*)::int AS n FROM spots WHERE organiser_identity = $1 AND ${LIVE_SPOT}`, [caller.identityId],
  );
  if (held === null) return cannotRead();
  if (held[0].n >= LIVE_SPOTS_MAX) {
    return refuse("refused", `${LIVE_SPOTS_MAX} live spots at most`, 409, { live: held[0].n });
  }

  // The name is judged as a phrase is (LOST_SPOTS §2): it is what every
  // scan of the poster shows to a stranger.
  const judgement = await judge({ kind: "phrase", text: name, flags: readText(name) });
  if (!judgement.publish) {
    inc("relay_spots_total", { result: "refused" });
    return refuse("refused", judgement.reason, 422, offerOf(judgement));
  }

  const id = crypto.randomUUID();
  const paperCode = newPaperCode();
  const written = await transaction<SpotRow | null>(async (run) => {
    // The ceiling inside the transaction too: two creates at once must not
    // both be the third. The organiser's own row is the lock (an aggregate
    // cannot be locked).
    await run(`SELECT 1 FROM identities WHERE id = $1 FOR UPDATE`, [caller.identityId]);
    const [{ n }] = await run<{ n: number }>(
      `SELECT count(*)::int AS n FROM spots WHERE organiser_identity = $1 AND ${LIVE_SPOT}`, [caller.identityId],
    );
    if (n >= LIVE_SPOTS_MAX) return null;
    await run(
      `INSERT INTO spots (id, organiser_identity, brand, name, closed, ends_at, cap, paper_code)
         VALUES ($1, $2, $3, $4, $5, now() + make_interval(hours => $6), $7, $8)`,
      [id, caller.identityId, caller.brand, name, closed, hours, cap, paperCode],
    );
    // The organiser is inside their own spot from the first moment.
    await run(`INSERT INTO spot_members (spot_id, identity) VALUES ($1, $2)`, [id, caller.identityId]);
    const [row] = await run<SpotRow>(`SELECT ${SPOT_COLUMNS} FROM spots s WHERE s.id = $1`, [id]);
    return row;
  }).catch((error) => {
    log("error", "a spot could not be made", { error: String(error) });
    return undefined;
  });
  if (written === undefined) return cannotWrite();
  if (written === null) return refuse("refused", `${LIVE_SPOTS_MAX} live spots at most`, 409);
  inc("relay_spots_total", { result: "created" });
  return json(organiserView(written), 200, sunsetHeader());
}

// ── GET /spots ───────────────────────────────────────────────────────────────

async function mine(req: Request): Promise<Response> {
  const caller = await callerOf(req);
  if (caller instanceof Response) return caller;
  const rows = await query<SpotRow>(
    `SELECT ${SPOT_COLUMNS} FROM spots s WHERE s.organiser_identity = $1 AND ${LIVE_SPOT} ORDER BY s.created_at DESC`,
    [caller.identityId],
  );
  if (rows === null) return cannotRead();
  inc("relay_spots_total", { result: "read" });
  return json({ items: rows.map(organiserView), max: LIVE_SPOTS_MAX }, 200, sunsetHeader());
}

// ── GET /spots/:id ───────────────────────────────────────────────────────────

async function read(req: Request, id: string): Promise<Response> {
  const caller = await callerOf(req);
  if (caller instanceof Response) return caller;
  const row = await memberOf(id, caller.identityId);
  if (row === undefined) return cannotRead();
  if (row === null) {
    inc("relay_spots_total", { result: "missed" });
    return noSuchSpot();
  }
  inc("relay_spots_total", { result: "read" });
  const view = row.organiser_identity === caller.identityId ? organiserView(row) : memberView(row);
  return json(view, 200, sunsetHeader());
}

// ── PATCH /spots/:id/pinned ──────────────────────────────────────────────────

// The pinned text, line by line: the first 140 graphemes, each useful line a
// phrase long, PINNED_MAX_LINES lines, PINNED_MAX_BYTES beneath. Blank lines
// between are kept as spacing; blank edges are not.
export function cleanPinned(raw: string): string | Response {
  const text = foldLines(raw).trim();
  if (text.length === 0) return refuse("invalid_body", "pinned is a text, or null to clear it", 400);
  if (new TextEncoder().encode(text).length > PINNED_MAX_BYTES) return refuse("invalid_body", "pinned is too long", 400);
  if (hasInvisible(text)) return refuse("invalid_body", "pinned has characters nobody can see", 400);
  const lines = text.split("\n").map((line) => line.trim());
  if (lines.length > PINNED_MAX_LINES) return refuse("invalid_body", `pinned is ${PINNED_MAX_LINES} lines at most`, 400);
  if (countGraphemes(lines[0]) > PINNED_FIRST_LINE_GRAPHEMES) {
    return refuse("invalid_body", `the first line is ${PINNED_FIRST_LINE_GRAPHEMES} characters at most`, 400);
  }
  for (const line of lines.slice(1)) {
    if (countGraphemes(line) > PINNED_LINE_GRAPHEMES) {
      return refuse("invalid_body", `a useful line is ${PINNED_LINE_GRAPHEMES} characters at most`, 400);
    }
  }
  return lines.join("\n");
}

async function pin(req: Request, id: string): Promise<Response> {
  const caller = await callerOf(req);
  if (caller instanceof Response) return caller;
  const organiserLimited = checkAll(SPOT_ORGANISER_LIMITS, caller.identityId);
  if (!organiserLimited.allowed) return refuse("rate_limited", "too many changes this hour", 429, {}, { "retry-after": String(organiserLimited.retryAfterSeconds) });
  const body = await readJson<{ pinned?: unknown }>(req);
  if (!body || !("pinned" in body)) return refuse("invalid_body", "pinned is a text, or null to clear it", 400);
  let pinned: string | null = null;
  if (body.pinned !== null) {
    if (typeof body.pinned !== "string") return refuse("invalid_body", "pinned is a text, or null to clear it", 400);
    const clean = cleanPinned(body.pinned);
    if (clean instanceof Response) return clean;
    pinned = clean;
  }
  // The spot first, before the model is asked: a probe must not spend its time.
  const spot = await mySpot(id, caller.identityId);
  if (spot === undefined) return cannotRead();
  if (spot === null) {
    inc("relay_spots_total", { result: "missed" });
    return noSuchSpot();
  }
  if (pinned !== null) {
    // Judged as a phrase, whole (LOST_SPOTS §2): every member reads it.
    const judgement = await judge({ kind: "phrase", text: pinned, flags: readText(pinned) });
    if (!judgement.publish) {
      inc("relay_spots_total", { result: "refused" });
      return refuse("refused", judgement.reason, 422, offerOf(judgement));
    }
  }
  const rows = await query<{ pinned: string | null }>(
    `UPDATE spots SET pinned = $3 WHERE id = $1 AND organiser_identity = $2 AND ${LIVE_SPOT} RETURNING pinned`,
    [id, caller.identityId, pinned],
  );
  if (rows === null) return cannotWrite();
  if (!rows[0]) return noSuchSpot();
  inc("relay_spots_total", { result: "pinned" });
  return json({ id, pinned: rows[0].pinned }, 200, sunsetHeader());
}

// ── POST /spots/:id/rotate ───────────────────────────────────────────────────

async function rotate(req: Request, id: string): Promise<Response> {
  const caller = await callerOf(req);
  if (caller instanceof Response) return caller;
  const organiserLimited = checkAll(SPOT_ORGANISER_LIMITS, caller.identityId);
  if (!organiserLimited.allowed) return refuse("rate_limited", "too many changes this hour", 429, {}, { "retry-after": String(organiserLimited.retryAfterSeconds) });
  if (!ID.test(id)) return noSuchSpot();
  const rows = await query<{ paper_code: string }>(
    `UPDATE spots SET paper_code = $3 WHERE id = $1 AND organiser_identity = $2 AND ${LIVE_SPOT} RETURNING paper_code`,
    [id, caller.identityId, newPaperCode()],
  );
  if (rows === null) return cannotWrite();
  if (!rows[0]) {
    inc("relay_spots_total", { result: "missed" });
    return noSuchSpot();
  }
  inc("relay_spots_total", { result: "rotated" });
  return json({ id, paper_code: rows[0].paper_code }, 200, sunsetHeader());
}

// ── POST /spots/:id/close ────────────────────────────────────────────────────

async function close(req: Request, id: string): Promise<Response> {
  const caller = await callerOf(req);
  if (caller instanceof Response) return caller;
  const organiserLimited = checkAll(SPOT_ORGANISER_LIMITS, caller.identityId);
  if (!organiserLimited.allowed) return refuse("rate_limited", "too many changes this hour", 429, {}, { "retry-after": String(organiserLimited.retryAfterSeconds) });
  if (!ID.test(id)) return noSuchSpot();
  const rows = await query<{ closed_at: Date }>(
    `UPDATE spots SET closed_at = now() WHERE id = $1 AND organiser_identity = $2 AND ${LIVE_SPOT} RETURNING closed_at`,
    [id, caller.identityId],
  );
  if (rows === null) return cannotWrite();
  if (!rows[0]) {
    inc("relay_spots_total", { result: "missed" });
    return noSuchSpot();
  }
  inc("relay_spots_total", { result: "closed" });
  return json({ id, closed_at: seconds(rows[0].closed_at) }, 200, sunsetHeader());
}

// ── POST /spots/:id/extend ────────────────────────────────────────────────

// Owner 09.11.2026: the organiser adds up to 24 hours at a time, any number of
// times; the end never lies more than 24 hours ahead of now.
async function extend(req: Request, id: string): Promise<Response> {
  const caller = await callerOf(req);
  if (caller instanceof Response) return caller;
  const organiserLimited = checkAll(SPOT_ORGANISER_LIMITS, caller.identityId);
  if (!organiserLimited.allowed) return refuse("rate_limited", "too many changes this hour", 429, {}, { "retry-after": String(organiserLimited.retryAfterSeconds) });
  if (!ID.test(id)) return noSuchSpot();
  const body = await readJson<{ hours?: unknown }>(req);
  const hours = hoursOf(body?.hours);
  if (hours === null) return refuse("invalid_body", `hours must be a whole number from 1 to ${HOURS_MAX}`, 400);
  const rows = await query<{ ends_at: Date }>(
    `UPDATE spots SET ends_at = least(ends_at + make_interval(hours => $3), now() + make_interval(hours => ${HOURS_MAX}))
      WHERE id = $1 AND organiser_identity = $2 AND ${LIVE_SPOT} RETURNING ends_at`,
    [id, caller.identityId, hours],
  );
  if (rows === null) return cannotWrite();
  if (!rows[0]) return noSuchSpot();
  inc("relay_spots_total", { result: "extended" });
  return json({ id, ends_at: seconds(rows[0].ends_at) }, 200, sunsetHeader());
}

// ── GET /spots/:id/live ──────────────────────────────────────────────────────

async function live(req: Request, id: string): Promise<Response> {
  const caller = await callerOf(req);
  if (caller instanceof Response) return caller;
  const spot = await mySpot(id, caller.identityId);
  if (spot === undefined) return cannotRead();
  if (spot === null) {
    inc("relay_spots_total", { result: "missed" });
    return noSuchSpot();
  }
  const code = await liveCode(spot.id);
  if (code === null) return refuse("unavailable", "this node has no key for live codes", 503);
  inc("relay_spots_total", { result: "live" });
  return json({ id: spot.id, code: code.code, expires_at: code.expires_at }, 200, { ...sunsetHeader(), ...NO_STORE });
}

// ── GET /s/:code ─────────────────────────────────────────────────────────────

// A live spot by a code, paper or live. Null for a bad code, an unknown one
// and an ended spot alike; undefined when the database did not answer.
async function spotByCode(raw: string): Promise<SpotRow | null | undefined> {
  const parsed = await parseCode(raw);
  if (parsed.kind === "bad") return null;
  const rows = parsed.kind === "paper"
    ? await query<SpotRow>(`SELECT ${SPOT_COLUMNS} FROM spots s WHERE s.paper_code = $1 AND ${LIVE_SPOT}`, [parsed.code])
    : await query<SpotRow>(`SELECT ${SPOT_COLUMNS} FROM spots s WHERE s.id = $1 AND ${LIVE_SPOT}`, [parsed.spotId]);
  if (rows === null) return undefined;
  return rows[0] ?? null;
}

async function preview(req: Request, code: string): Promise<Response> {
  // The address alone (routes/lost.ts page): the route takes no key.
  const verdict = checkAll(SPOT_PAGE_LIMITS, `${clientAddress(req).ip}|spot-page`);
  if (!verdict.allowed) {
    return json({ error: "rate_limited", retry_after: verdict.retryAfterSeconds }, 429,
      { "retry-after": String(verdict.retryAfterSeconds), ...NO_STORE });
  }
  const spot = await spotByCode(code);
  if (spot === undefined) return refuse("unavailable", "the node cannot read right now", 503, {}, NO_STORE);
  inc("relay_spots_total", { result: "preview" });
  // One answer for an unknown code, a rotated-away one and an ended spot:
  // "gone", with nothing to learn from it (the screen "spot-gone").
  if (spot === null) return json({ state: "gone" }, 200, NO_STORE);
  // A scan is a number for the organiser, never a who: no address, no key.
  await query(`UPDATE spots SET scans = scans + 1 WHERE id = $1`, [spot.id]);
  return json({ state: "live", name: spot.name, ends_at: seconds(spot.ends_at) }, 200, NO_STORE);
}

// ── POST /spots/join ─────────────────────────────────────────────────────────

async function join(req: Request): Promise<Response> {
  const caller = await callerOf(req);
  if (caller instanceof Response) return caller;
  const limited = checkAll(SPOT_JOIN_LIMITS, caller.identityId);
  if (!limited.allowed) {
    return refuse("rate_limited", "too many codes this hour", 429, {}, { "retry-after": String(limited.retryAfterSeconds) });
  }
  const body = await readJson<{ code?: unknown }>(req);
  if (!body || typeof body.code !== "string") return refuse("invalid_body", "a code is needed", 400);
  const spot = await spotByCode(body.code);
  if (spot === undefined) return cannotRead();
  if (spot === null) {
    inc("relay_spots_total", { result: "missed" });
    return noSuchSpot();
  }
  // The spot's row is the lock (review-panel 09.11: under READ COMMITTED two
  // joins at once both counted 49 of 50); the INSERT's own statement then sees
  // the other's row. Already inside is fine — the same row, no change.
  const rows = await transaction<{ joined: boolean }[]>(async (run) => {
    await run(`SELECT 1 FROM spots WHERE id = $1 FOR UPDATE`, [spot.id]);
    return await run<{ joined: boolean }>(
    `INSERT INTO spot_members (spot_id, identity)
       SELECT s.id, $2 FROM spots s
        WHERE s.id = $1 AND ${LIVE_SPOT}
          AND (s.cap IS NULL
               OR EXISTS (SELECT 1 FROM spot_members m WHERE m.spot_id = s.id AND m.identity = $2)
               OR (SELECT count(*) FROM spot_members m WHERE m.spot_id = s.id) < s.cap)
       ON CONFLICT (spot_id, identity) DO UPDATE SET joined_at = spot_members.joined_at
       RETURNING true AS joined`,
    [spot.id, caller.identityId],
    );
  }).catch((error) => {
    log("error", "a spot could not be joined", { error: String(error) });
    return null;
  });
  if (rows === null) return cannotWrite();
  if (!rows[0]) {
    inc("relay_spots_total", { result: "refused" });
    return refuse("refused", "this spot is full", 409);
  }
  inc("relay_spots_total", { result: "joined" });
  const fresh = await memberOf(spot.id, caller.identityId);
  if (!fresh) return cannotRead();
  return json(fresh.organiser_identity === caller.identityId ? organiserView(fresh) : memberView(fresh), 200, sunsetHeader());
}

// ── GET /spots/:id/messages ──────────────────────────────────────────────────

type MessageRow = { id: string; text: string; created_at: Date; mine: boolean };

async function messages(req: Request, id: string): Promise<Response> {
  const caller = await callerOf(req);
  if (caller instanceof Response) return caller;
  const spot = await memberOf(id, caller.identityId);
  if (spot === undefined) return cannotRead();
  if (spot === null) {
    inc("relay_spots_total", { result: "missed" });
    return noSuchSpot();
  }
  // No author goes out — only whether a line is one's own, as the feed does.
  const rows = await query<MessageRow>(
    `SELECT id, text, created_at, author_identity = $2 AS mine FROM spot_messages
      WHERE spot_id = $1 ORDER BY created_at DESC LIMIT ${MESSAGES_PAGE}`,
    [spot.id, caller.identityId],
  );
  if (rows === null) return cannotRead();
  inc("relay_spots_total", { result: "read" });
  return json({
    id: spot.id,
    pinned: spot.pinned,
    items: rows.map((row) => ({ id: row.id, text: row.text, created_at: seconds(row.created_at), mine: row.mine === true })),
  }, 200, sunsetHeader());
}

// ── POST /spots/:id/messages ─────────────────────────────────────────────────

async function post(req: Request, id: string): Promise<Response> {
  const caller = await callerOf(req);
  if (caller instanceof Response) return caller;
  const limited = checkAll(SPOT_MESSAGE_LIMITS, caller.identityId);
  if (!limited.allowed) {
    return refuse("rate_limited", "too many messages this hour", 429, {}, { "retry-after": String(limited.retryAfterSeconds) });
  }
  const body = await readJson<{ text?: unknown }>(req);
  const text = cleanLine(body?.text, MESSAGE_MAX_GRAPHEMES, "text");
  if (text instanceof Response) return text;
  // Membership before the model: a probe with random ids must not spend it.
  const spot = await memberOf(id, caller.identityId);
  if (spot === undefined) return cannotRead();
  if (spot === null) {
    inc("relay_spots_total", { result: "missed" });
    return noSuchSpot();
  }
  const judgement = await judge({ kind: "phrase", text, flags: readText(text) });
  if (!judgement.publish) {
    inc("relay_spots_total", { result: "refused" });
    return refuse("refused", judgement.reason, 422, offerOf(judgement));
  }
  const messageId = crypto.randomUUID();
  // Membership and life in the INSERT itself: the spot may have closed, or
  // the member left, while the model was reading.
  const rows = await query<{ created_at: Date }>(
    `INSERT INTO spot_messages (id, spot_id, author_identity, text)
       SELECT $1, s.id, $3, $4 FROM spots s
        WHERE s.id = $2 AND ${LIVE_SPOT}
          AND EXISTS (SELECT 1 FROM spot_members m WHERE m.spot_id = s.id AND m.identity = $3)
       RETURNING created_at`,
    [messageId, spot.id, caller.identityId, text],
  );
  if (rows === null) return cannotWrite();
  if (!rows[0]) {
    inc("relay_spots_total", { result: "missed" });
    return noSuchSpot();
  }
  inc("relay_spots_total", { result: "message" });
  return json({ id: messageId, spot_id: spot.id, text, created_at: seconds(rows[0].created_at), mine: true }, 200, sunsetHeader());
}

// ── POST /spots/:id/leave ────────────────────────────────────────────────────

async function leave(req: Request, id: string): Promise<Response> {
  const caller = await callerOf(req);
  if (caller instanceof Response) return caller;
  const spot = await memberOf(id, caller.identityId);
  if (spot === undefined) return cannotRead();
  if (spot === null) {
    inc("relay_spots_total", { result: "missed" });
    return noSuchSpot();
  }
  // The organiser's row is the spot's: closing is the way out for them.
  if (spot.organiser_identity === caller.identityId) return refuse("refused", "the organiser closes the spot instead", 409);
  const rows = await query(`DELETE FROM spot_members WHERE spot_id = $1 AND identity = $2`, [spot.id, caller.identityId]);
  if (rows === null) return cannotWrite();
  inc("relay_spots_total", { result: "left" });
  return new Response(null, { status: 204, headers: sunsetHeader() });
}

// ── POST /spots/:id/complaints ───────────────────────────────────────────────

// Counted as a lost's complaint is (routes/lost.ts): it counts when the
// complainant's first accepted phrase came out on a UTC day no later than the
// day before yesterday and before the spot's day, when this person has not
// complained about this spot before, and when the month's counting complaints
// are under the limit. 202 whatever happened — an unknown id, an ended spot,
// one's own, the third — so a complainant learns neither whether the id is
// real nor whether theirs was the one.
async function complain(req: Request, id: string): Promise<Response> {
  const caller = await callerOf(req);
  if (caller instanceof Response) return caller;
  if (!ID.test(id)) return noSuchSpot();
  const limited = checkAll(SPOT_COMPLAINT_LIMITS, caller.identityId);
  if (!limited.allowed) {
    return refuse("rate_limited", "too many complaints this hour", 429, {}, { "retry-after": String(limited.retryAfterSeconds) });
  }
  const outcome = await transaction<"none" | "kept" | "taken_down">(async (run) => {
    // The lock first: two complaints at once must not both miss the third.
    // Owner 09.11.2026: members only (a stranger who read the id off the door screen
    // is answered alike and leaves no row), and a complaint counts by the day the
    // person came in, not the spot's day, so a week-long or open spot can be taken down.
    const [spot] = await run<{ id: string; created_at: Date }>(
      `SELECT s.id, m.joined_at AS created_at FROM spots s
         JOIN spot_members m ON m.spot_id = s.id AND m.identity = $2
        WHERE s.id = $1 AND s.organiser_identity <> $2 AND ${LIVE_SPOT}
          FOR UPDATE OF s`,
      [id, caller.identityId],
    );
    if (!spot) return "none";
    const [made] = await run<{ counts: boolean }>(
      `INSERT INTO spot_complaints (spot_id, user_id, counts)
         SELECT $1, $2, coalesce(
           (SELECT first_published_at <= (now() AT TIME ZONE 'UTC')::date - 2
                   AND first_published_at < ($3::timestamptz AT TIME ZONE 'UTC')::date
              FROM identity_stats WHERE identity = $2), false)
           AND (SELECT count(*) FROM spot_complaints
                 WHERE user_id = $2 AND counts
                   AND created_at >= date_trunc('month', now() AT TIME ZONE 'UTC') AT TIME ZONE 'UTC') < $4
       ON CONFLICT DO NOTHING RETURNING counts`,
      [spot.id, caller.identityId, spot.created_at, COMPLAINT_MONTHLY_LIMIT],
    );
    if (!made?.counts) return "kept";
    const [{ n }] = await run<{ n: number }>(
      `SELECT count(*)::int AS n FROM spot_complaints WHERE spot_id = $1 AND counts`, [spot.id],
    );
    if (n < TAKEDOWN_COMPLAINTS) return "kept";
    // Closed, not deleted: the row and its complaints stay as the record of why.
    await run(`UPDATE spots SET closed_at = now() WHERE id = $1 AND ${LIVE_SPOT}`, [spot.id]);
    return "taken_down";
  }).catch((error) => {
    log("error", "a spot complaint failed", { error: String(error) });
    return null;
  });
  if (outcome === null) return cannotWrite();
  inc("relay_spots_total", { result: outcome === "taken_down" ? "taken_down" : "complaint" });
  return json({ state: "received" }, 202, sunsetHeader());
}

route("POST", "/spots", (c) => create(c.req));
route("GET", "/spots", (c) => mine(c.req));
route("POST", "/spots/join", (c) => join(c.req));
route("POST", "/spots/:id/extend", (c) => extend(c.req, c.params.id));
route("GET", "/spots/:id", (c) => read(c.req, c.params.id));
route("PATCH", "/spots/:id/pinned", (c) => pin(c.req, c.params.id));
route("POST", "/spots/:id/rotate", (c) => rotate(c.req, c.params.id));
route("POST", "/spots/:id/close", (c) => close(c.req, c.params.id));
route("GET", "/spots/:id/live", (c) => live(c.req, c.params.id));
route("GET", "/s/:code", (c) => preview(c.req, c.params.code));
route("GET", "/spots/:id/messages", (c) => messages(c.req, c.params.id));
route("POST", "/spots/:id/messages", (c) => post(c.req, c.params.id));
route("POST", "/spots/:id/leave", (c) => leave(c.req, c.params.id));
route("POST", "/spots/:id/complaints", (c) => complain(c.req, c.params.id));
