// Step 2: publishing a phrase.
//
// Moderation happens before publication (§8.3), and the model alone gives the
// verdict (owner, 05.10, 09.10 and 13.10.2026; lib/moderator.ts). The phrase
// is written waiting, the rules of §8.3 read it in that transaction, and
// after the commit the verdict is given with what they flagged as context:
// published, 200 with its term; refused, 422 with the reason the author sees
// and can write around. The request waits for the model (at most
// MODERATOR_TIMEOUT_MS) rather than answering 202 and deciding later: the
// author gets the verdict where they are looking, and nothing has to carry it
// to them afterwards. With no model wired (MODERATOR_URL unset) the rules
// decide alone: clean or only an offer publishes, any other flag refuses.
// Nothing waits for a person, and there is no person queue.
//
// What is here is the writing side and its four limits (lib/feed_limits.ts).
// The verdict, the delivery, and the geo rounding of the delivery are their own
// pieces.

import { foldLines, hasInvisible } from "../lib/names.ts";
import { route } from "../lib/router.ts";
import { json, readJson } from "../lib/http.ts";
import { transaction } from "../lib/db.ts";
import { stillHere } from "../lib/take_down.ts";
import { callerOf, refuse } from "../lib/identity_guard.ts";
import { legalGate } from "../lib/legal.ts";
import { checkAll, FEED_DENSITY_LIMITS, FEED_READ_LIMITS } from "../lib/rate_limit.ts";
import { sunsetHeader } from "../lib/identity_auth.ts";
import { LIVE_LOST, livePhraseOf, refusalFor, type SendKind } from "../lib/feed_limits.ts";
import { judge, offerOf } from "../lib/moderator.ts";
import {
  EXTEND_MAX,
  EXTEND_SPAN,
  FOUND_SPAN,
  publishPhrase,
  reasonsFor,
  refusePhrase,
  type RuleReason,
} from "../lib/feed_verdict.ts";
import { seesAds } from "../lib/feed_ads.ts";
import { readTopic,type Topic } from "../lib/feed_topic.ts";
import { band, boundingBox, metresBetween, quantise } from "../lib/feed_geo.ts";
import { brandByKey } from "../lib/brand_registry.ts";
import { query } from "../lib/db.ts";
import { inc } from "../lib/metrics.ts";
import { log } from "../lib/log.ts";
import { cursorConfigured, openCursor, sealCursor } from "../lib/cursor.ts";
import { interleave, tablesForFeed } from "../lib/tables_feed.ts";

// 128 graphemes on the node; the DDL's 2048 bytes is the wide net beneath it.
const TEXT_MAX_GRAPHEMES = 128;
const TEXT_MAX_BYTES = 2048;
const RADII = [100, 300, 1000, 3000, 10000];
const MODES = ["alone", "company", "party"];
// What a send may be (db/089): a phrase, or a lost. A 'found' is made from a
// live lost by its author (POST /feed/:id/found), and a send naming it is
// refused like any kind nobody named.
const SEND_KINDS: readonly SendKind[] = ["phrase", "lost", "stray"];

const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });
const countGraphemes = (text: string): number => [...graphemes.segment(text)].length;

interface FeedBody {
  text?: unknown;
  mode?: unknown;
  lat?: unknown;
  lon?: unknown;
  area_radius?: unknown;
  discount_value?: unknown;
  conditions?: unknown;
  lang?: unknown;
  kind?: unknown;
}

// The languages a face speaks (depth/ink/strings.ts LANGUAGES, web/src/locales):
// a phrase is stored in the language of the author's interface (owner,
// 05.10.2026, W17-LG). Anything else — absent, misspelt, a language no face
// has — is "und", which every language filter lets through.
export const PHRASE_LANGS: readonly string[] = [
  "ru", "en", "uk", "be", "kk", "ka", "pl", "fr", "de",
  "es", "el", "hy", "az", "uz", "ky", "tg", "ro",
];

const seconds = (at: Date): number => Math.max(1, Math.ceil((at.getTime() - Date.now()) / 1000));

async function publish(req: Request): Promise<Response> {
  const caller = await callerOf(req);
  if (caller instanceof Response) return caller;
  // `required` revisions not accepted: no publishing (§8.2; W13-LN, behind LEGAL_REQUIRED).
  const gate = await legalGate(caller);
  if (gate) return gate;

  const body = await readJson<FeedBody>(req);
  if (!body) return refuse("invalid_body", "the body is not json", 400);

  const text = typeof body.text === "string" ? foldLines(body.text) : body.text;
  if (typeof text !== "string" || text.trim().length < 1) {
    return refuse("invalid_body", "the phrase is missing", 400);
  }
  if (hasInvisible(text)) return refuse("invalid_body", "the phrase has characters nobody can see", 400);
  // Both ceilings, and the refusal says which one — the same rule as a name
  // (§8.3, and db/025 for why the byte one is real rather than decorative).
  if (countGraphemes(text) > TEXT_MAX_GRAPHEMES) {
    return refuse("invalid_body", `the phrase is longer than ${TEXT_MAX_GRAPHEMES} characters`, 400);
  }
  if (new TextEncoder().encode(text).length > TEXT_MAX_BYTES) {
    return refuse(
      "invalid_body",
      `the phrase fits in ${TEXT_MAX_GRAPHEMES} characters but not in ${TEXT_MAX_BYTES} bytes`,
      400,
    );
  }
  if (typeof body.mode !== "string" || !MODES.includes(body.mode)) {
    return refuse("invalid_body", `mode must be one of ${MODES.join(", ")}`, 400);
  }
  if (typeof body.lat !== "number" || typeof body.lon !== "number") {
    return refuse("invalid_body", "lat and lon must be numbers", 400);
  }
  if (!Number.isFinite(body.lat) || body.lat < -90 || body.lat > 90) {
    return refuse("invalid_body", "lat is not a latitude", 400);
  }
  if (!Number.isFinite(body.lon) || body.lon < -180 || body.lon > 180) {
    return refuse("invalid_body", "lon is not a longitude", 400);
  }
  // Five steps and nothing between them: a free integer from 100 to 10000 is
  // 9901 values, which is a near-unique label by itself (§8.3).
  if (typeof body.area_radius !== "number" || !RADII.includes(body.area_radius)) {
    return refuse("invalid_body", `area_radius must be one of ${RADII.join(", ")}`, 400);
  }
  const discount = typeof body.discount_value === "string" ? body.discount_value.slice(0, 200) : null;
  const conditions = typeof body.conditions === "string" ? body.conditions.slice(0, 500) : null;
  // Absent means a phrase, as every send before db/089 was. Anything else
  // must be one of SEND_KINDS — 'found' included in "anything else".
  if (body.kind !== undefined && (typeof body.kind !== "string" || !SEND_KINDS.includes(body.kind as SendKind))) {
    return refuse("invalid_body", `kind must be one of ${SEND_KINDS.join(", ")}`, 400);
  }
  const kind: SendKind = body.kind === undefined ? "phrase" : body.kind as SendKind;

  const id = crypto.randomUUID();
  const published = quantise({ lat: body.lat, lon: body.lon }, body.area_radius);
  // What the rules found, and the name that goes out with the phrase when it
  // is still waiting: both go to the verdict as context (lib/moderator.ts).
  let ruleReasons: RuleReason[] = [];
  let pendingName: string | null = null;
  const answer = await transaction<Response>(async (run) => {
    // The row is locked before anything is read, because the moments are
    // written at the verdict and two parallel sends otherwise both pass the
    // ceiling before either verdict lands (§8.3, review panel 2026-09-14).
    const refusal = await refusalFor(run, caller.identityId, new Date(), kind);
    // After the counters row's lock refusalFor took: a close or a time away
    // that held it has committed by now (lib/take_down.ts).
    const gone = await stillHere(run, caller.identityId, caller.sessionId);
    if (gone) {
      return gone.closed
        ? refuse("unauthorized", "the request is not signed by a live session", 401)
        : refuse("stepped_away", "you are away until the time you chose", 409, {
          until: Math.floor(gone.awayUntil!.getTime() / 1000),
        });
    }
    if (refusal) {
      switch (refusal.kind) {
        case "paused":
          return refuse("rate_limited", "too many refusals; sending is paused", 429, {
            until: Math.floor(refusal.until.getTime() / 1000),
          }, { "retry-after": String(seconds(refusal.until)) });
        case "hold":
          // Not a pause and not a limit: your own phrase is still being read.
          // Seconds, and the client says "checking…" rather than "refused".
          return refuse("refused", "your previous phrase is still being checked", 409, {
            checking: refusal.checking,
          });
        case "hourly":
          return refuse("rate_limited", "four phrases an hour", 429, {
            next_slot: Math.floor(refusal.nextSlot.getTime() / 1000),
          }, { "retry-after": String(seconds(refusal.nextSlot)) });
        case "live":
          return refuse("refused", "four live phrases already", 409, { live: refusal.live });
        case "lost":
          // The one lost slot (db/089): mark the first one found, or wait
          // for its term, before the next.
          return refuse("refused", "one lost notice at a time", 409, { live_lost: refusal.live });
        case "lost_wait":
          return refuse("refused", "the last notice was taken down by complaints", 409, {
            until: Math.floor(refusal.until.getTime() / 1000),
          });
      }
    }

    // `lang` is the language of the author's interface, sent by the face
    // (owner, 05.10.2026, W17-LG), and taken only from the faces' seventeen:
    // the feed's language filter reads it (DATA-22). Until then every phrase
    // was "und" — the verdict never rewrote it, whatever this comment said.
    const lang = typeof body.lang === "string" && PHRASE_LANGS.includes(body.lang) ? body.lang : "und";
    await run(
      // The published centre is computed here, by the same function that will
      // print it, and stored beside the exact one: the delivery compares
      // against the published pair so that nothing a caller can bisect is
      // anything the answer did not already carry (db/027).
      `INSERT INTO feed_messages
         (id, brand, author_identity, text, mode, lang, lat, lon, area_radius,
          lat_published, lon_published, discount_value, conditions, kind)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14)`,
      [
        id,
        caller.brand ?? "unattributed",
        caller.identityId,
        text,
        body.mode,
        lang,
        body.lat,
        body.lon,
        body.area_radius,
        published.lat,
        published.lon,
        discount,
        conditions,
        kind,
      ],
    );
    ruleReasons = await reasonsFor(run, {
      id,
      identityId: caller.identityId,
      text,
      offer: discount !== null || conditions !== null,
    });
    const [who] = await run<{ name_pending: string | null }>(
      `SELECT name_pending FROM identities WHERE id = $1`,
      [caller.identityId],
    );
    pendingName = who?.name_pending ?? null;
    for (const reason of new Set(ruleReasons)) inc("relay_feed_rules_total", { result: "queued", reason });
    // Committed waiting (visible_at NULL) while the verdict is given below:
    // the "one at a time" index holds the author's slot meanwhile, and a crash
    // before the verdict leaves a row the sweeper deletes unread (fail-closed).
    // This 202 never leaves the node; it marks "written, now judge it".
    return json({ id, state: "checking" }, 202, sunsetHeader());
  }).catch((error) => {
    // The unique index is the "one at a time" rule, and losing that race is an
    // ordinary outcome rather than a failure: somebody double-tapped.
    if (String(error).includes("feed_one_waiting")) {
      inc("relay_feed_total", { result: "one_at_a_time" });
      return refuse("refused", "your previous phrase is still being checked", 409, { checking: 1 });
    }
    log("error", "feed publish failed", { error: String(error) });
    inc("relay_feed_total", { result: "storage_failed" });
    return refuse("unavailable", "the node cannot write right now", 503);
  });
  if (answer.status !== 202) return answer;
  // The verdict (lib/moderator.ts): the model's when it is on, the rules'
  // when it is not — every phrase, flagged or not; no person reads one
  // (owner, 05.10, 09.10 and 13.10.2026). The request waits for it, so the
  // author hears 200 with the term or 422 with the reason, never "later".
  const judgement = await judge({ kind: "phrase", text, flags: ruleReasons, name: pendingName }, { phraseId: id });
  if (judgement.by === "model") inc("relay_feed_model_total", { result: judgement.hint?.verdict ?? "unavailable" });
  if (!judgement.publish) return await refuseAfterCommit(id, judgement.reason, judgement.moment, offerOf(judgement));
  const done = await publishPhrase(id, judgement.hint?.topic ?? null);
  if (done.applied && done.visibleAt && done.expiresAt) {
    inc("relay_feed_total", { result: "published" });
    if (judgement.by === "rules") inc("relay_feed_rules_total", { result: "published" });
    // Seconds, as every term this node names (protocol §6).
    return json({
      id,
      state: "published",
      kind,
      visible_at: Math.floor(done.visibleAt.getTime() / 1000),
      expires_at: Math.floor(done.expiresAt.getTime() / 1000),
    }, 200, sunsetHeader());
  }
  // Not applied: the author's name stands refused (§8.2) and a phrase does
  // not go out under it, or the row went meanwhile (a close, the sweeper).
  return await refuseAfterCommit(
    id,
    done.nameRejected ? "the phrase was not published: name" : "the phrase was not published; try again",
    false,
  );
}





// docs/facts/limits.tsv: `feed.page.size` (30) and `feed.radius.ceiling` (25 km).
const PAGE_SIZE = 30;
// limits.tsv likes.soon.threshold: from here on a phrase is "about to go".
export const SOON_MINUTES = 65;
const RADIUS_CEILING = 25000;

interface FeedRow {
  id: string;
  text: string;
  mode: string;
  lang: string;
  lat_published: number;
  lon_published: number;
  area_radius: number;
  like_count: number;
  discount_value: string | null;
  conditions: string | null;
  visible_at: Date;
  visible_at_cursor: string;
  soon: boolean;
  liked: boolean;
  match_id: string | null;
  author_age: number;
  kind: "phrase" | "lost" | "found" | "stray";
  topic: Topic | null;
}

// GET /feed — the circles that intersect, and nothing else about anybody.
//
// The viewer names a centre and a radius with the request; §8.3 says the area
// is placed **anywhere**, with no check of where the person actually is and no
// geolocation permission, so there is nothing to store and nothing to verify.
// The contract did not name these parameters until 2026-09-21 — the route
// cannot exist without them, and the same paragraph says the node sees the
// viewing radius, so the omission was an omission.
//
// What a card carries outside: the phrase, its mode, its language, its like
// count, and its centre **rounded to the grid of its own radius**
// (lib/feed_geo.ts). The exact centre never leaves. Nothing about the author
// leaves at all — not an id, not a name, not an age; the age is read to decide
// the band and then dropped.
// The live offers of verified venues whose circle meets the viewer's, newest
// first, as feed cards. The venue's point is published rounded to the grid of
// its radius, as a phrase's is (lib/feed_geo.ts); the distance is measured from
// that published point, so the answer and its condition agree (db/027).
// A phrase refused after its commit: the row goes, the author hears why, 422.
// A refusal that could not be written leaves the row to the queue's sweeper,
// which deletes it unread within moderation.queue.wait — still not published.
async function refuseAfterCommit(id: string, why: string, moment: boolean, extra: { offer?: true } = {}): Promise<Response> {
  try {
    await refusePhrase(id, { moment });
  } catch (error) {
    log("error", "a refused phrase was not removed; the sweeper will", { error: String(error) });
  }
  inc("relay_feed_total", { result: "refused" });
  return refuse("moderation_refused", why, 422, extra);
}

async function venueOffers(brand: string, viewer: { lat: number; lon: number }, radius: number, quota: number) {
  if (quota <= 0) return [];
  const face = await brandByKey(brand);
  if (!face) return [];
  const box = boundingBox(viewer, radius + 10000);
  const rows = await query<{
    id: string; offer_text: string; discount_value: string; conditions: string | null; promo_code: string | null;
    redirect_code: string; link_off: boolean; discount_until: Date; venue_name: string;
    lat: number; lon: number; area_radius: number;
  }>(
    `SELECT o.id, o.offer_text, o.discount_value, o.conditions, o.promo_code, o.redirect_code,
            (o.redirect_disabled_at IS NOT NULL OR o.external_url IS NULL) AS link_off, o.discount_until,
            v.name AS venue_name, v.lat, v.lon, v.area_radius
       FROM offers o JOIN venues v ON v.id = o.venue_id
      WHERE o.brand = $1 AND o.status = 'active' AND o.expires_at > now() AND o.discount_until > now()
        AND v.verification_status = 'verified' AND v.lat IS NOT NULL
        AND v.lat BETWEEN $2 AND $3 AND v.lon BETWEEN $4 AND $5
      ORDER BY o.published_at DESC, o.id
      LIMIT 50`,
    [brand, box.latMin, box.latMax, box.lonMin, box.lonMax],
  ) ?? [];
  const cards = [];
  for (const row of rows) {
    const at = quantise({ lat: row.lat, lon: row.lon }, row.area_radius);
    if (metresBetween(at, viewer) > row.area_radius + radius) continue;
    cards.push({
      kind: "offer",
      id: row.id,
      text: row.offer_text,
      lat: at.lat,
      lon: at.lon,
      area_radius: row.area_radius,
      offer: {
        venue_name: row.venue_name,
        discount_value: row.discount_value,
        conditions: row.conditions,
        discount_until: Math.floor(row.discount_until.getTime() / 1000),
        ...(row.promo_code ? { promo_code: row.promo_code } : {}),
        redirect: `${face.domain}/o/${row.redirect_code}`,
        redirect_disabled: row.link_off,
      },
    });
    if (cards.length >= quota) break;
  }
  return cards;
}

async function deliver(req: Request, url: URL): Promise<Response> {
  const caller = await callerOf(req);
  if (caller instanceof Response) return caller;

  // Counted per identity, not per address (§3 keeps both, and the fan-out this
  // closes is several identities behind one address — review panel 2026-09-21,
  // open-work P1, decided 2026-09-21). Reading the feed had no limit of any kind
  // until now, which is what made walking a boundary by bisection free.
  const allowed = checkAll(FEED_READ_LIMITS, caller.identityId);
  if (!allowed.allowed) {
    inc("relay_feed_total", { result: "rate_limited" });
    return refuse("rate_limited", "too many reads of the feed", 429, {}, {
      "retry-after": String(allowed.retryAfterSeconds),
    });
  }

  const lat = Number(url.searchParams.get("lat"));
  const lon = Number(url.searchParams.get("lon"));
  const radius = Number(url.searchParams.get("radius"));
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    return refuse("invalid_body", "lat is missing or not a latitude", 400);
  }
  if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
    return refuse("invalid_body", "lon is missing or not a longitude", 400);
  }
  // The viewing radius gets no steps (§8.3): it is not published to anybody, so
  // it cannot be a mark. It is still bounded by the ceiling the handle has.
  if (!Number.isFinite(radius) || radius < 100 || radius > RADIUS_CEILING) {
    return refuse("invalid_body", `radius must be between 100 and ${RADIUS_CEILING} metres`, 400);
  }
  const mode = url.searchParams.get("mode");
  if (mode !== null && !MODES.includes(mode)) {
    return refuse("invalid_body", `mode must be one of ${MODES.join(", ")}`, 400);
  }
  // T-043: the topic the node's model set (lib/feed_topic.ts). With one, only phrases of that
  // topic come: a phrase with no topic, a lost, a table and a venue offer are under "All" only.
  let topic: Topic | null;
  try {
    topic = readTopic(url);
  } catch (error) {
    return refuse("invalid_body", (error as Error).message, 400);
  }

  // The cursor is `(visible_at, id)` — a pair, because two phrases published in
  // the same millisecond would otherwise make a page boundary that drops one of
  // them (2026-09-16, DATA-5).
  //
  // The pair only works if its first half survives the round trip, and until
  // 2026-09-21 it did not: the cursor was built from `Date.getTime()`,
  // milliseconds, while `timestamptz` holds microseconds. A phrase published at
  // …500123 came back as …500, and the next page's `(visible_at, id) < (…)`
  // then threw away every row between …500000 and …500123 — rows that had not
  // been shown, on a descending order, silently. The pair was doing its job and
  // its first half was lying. Measured in a container by the review panel's
  // refuter: three rows in one millisecond, page one showed the newest, page
  // two showed the oldest, the middle one existed on neither page.
  //
  // So the cursor carries microseconds since the epoch, as digits, and the
  // query turns them back into an instant with integer arithmetic. Two things
  // it must not be, both measured here on 2026-09-21: not a JavaScript `Date`,
  // which has no microseconds at all; and **not a string that looks like a
  // timestamp**, because postgres.js (the driver until W15-NC, 2026-10-09)
  // converted such a parameter into a `Date` on the way out — a cursor of
  // "…500900Z" arrived at the database as "…500000" and the first version of
  // this fix was undone by its own driver, silently, while looking correct in
  // the source. pg passes the string through, but digits stay: they hold
  // whatever the driver.
  //
  // It travels sealed (lib/cursor.ts, §8.11): in the clear it was the last
  // phrase's publication to the microsecond — with a fixed span, its author's
  // end — and a cursor the pool did not issue is refused.
  if (!cursorConfigured()) return refuse("unavailable", "the node cannot answer right now", 503);
  const after = url.searchParams.get("after");
  let cursorAt: string | null = null;
  let cursorId: string | null = null;
  if (after) {
    const opened = await openCursor("feed", after);
    if (!opened) return refuse("invalid_body", "after is not a cursor from this feed", 400);
    cursorAt = opened.micros;
    cursorId = opened.id;
  }

  const [me] = await query<{ age: number; languages: string[]; filter_age_min: number | null; filter_age_max: number | null }>(
    `SELECT age, languages, filter_age_min, filter_age_max FROM identities WHERE id = $1`,
    [caller.identityId],
  ) ?? [];
  if (!me) return refuse("unavailable", "the node cannot answer right now", 503);

  const mine = band(me.age);
  // The viewer's own filter, clamped into their band: narrower is allowed,
  // wider is not, and the clamp is here rather than in a CHECK because the band
  // depends on the age (§8.3).
  const ageLow = Math.max(mine.low, me.filter_age_min ?? mine.low);
  const ageHigh = mine.high === null
    ? (me.filter_age_max ?? null)
    : Math.min(mine.high, me.filter_age_max ?? mine.high);

  // The band is symmetric: the author must be inside the viewer's band **and**
  // the viewer inside the author's. Written as SQL rather than filtered in
  // memory because it decides which rows are read at all.
  const bandSql = `
    a.age >= $6 AND ($7::int IS NULL OR a.age <= $7)
    AND (
      CASE WHEN a.age <= 20 THEN $5::int BETWEEN greatest(13, a.age - 2) AND a.age + 2
           ELSE $5::int >= least(21, a.age - 2)
      END
    )`;

  // Growing the radius is the answer to an empty screen, and only the radius:
  // an empty feed says nothing — broken, nobody here, or the person narrowed
  // themselves — while the band is never widened, because widening it is the
  // door it exists to close.
  const steps = [radius, ...[1000, 3000, 10000, RADIUS_CEILING].filter((r) => r > radius)];
  let rows: FeedRow[] = [];
  let usedRadius = radius;
  for (const [index, attempt] of steps.entries()) {
    const box = boundingBox({ lat, lon }, attempt + 10000);
    // Two ways of asking the same geometric question, and which one is cheaper
    // depends entirely on whether anybody is there. Measured 2026-09-21 on a
    // million phrases (scripts/measure-feed-geo.sh, numbers in the panel
    // protocol): where phrases are dense the planner ignores the geometry and
    // walks `feed_cursor`, whose order is this query's order, and fills a page
    // in 8 ms — a box scan there is nine times worse, because it has to collect
    // every hit and sort. Where they are sparse that same walk reads the whole
    // table and finds nothing: 468 ms, repeated for every widening, so about
    // two seconds to say "nobody here".
    //
    // The first attempt is the common one and asks with BETWEEN. The widenings
    // happen only after an empty answer — that is, only in the sparse case — so
    // they ask with `<@ box`, which the GiST index of db/029 can serve.
    const geo = index === 0
      ? "f.lat_published BETWEEN $1 AND $2 AND f.lon_published BETWEEN $3 AND $4"
      : "point(f.lon_published, f.lat_published) <@ " +
        "box(point($3::float8, $1::float8), point($4::float8, $2::float8))";
    const found = await query<FeedRow>(
      `SELECT f.id, f.text, f.mode, f.lang, f.lat_published, f.lon_published,
              f.area_radius, f.like_count, f.kind, f.topic,
              (extract(epoch from f.visible_at) * 1000000)::bigint::text
                AS visible_at_cursor,
              f.discount_value, f.conditions, f.visible_at, a.age AS author_age,
              f.expires_at <= now() + (${SOON_MINUTES} * interval '1 minute') AS soon,
              EXISTS (SELECT 1 FROM likes lk
                       WHERE lk.liker_identity = $15::uuid AND lk.feed_message_id = f.id) AS liked,
              -- The viewer's own live match out of this card, and nobody
              -- else's: the join on q names the viewer as a participant, so a
              -- match two other people made stays theirs (screen 52 after a
              -- reload, owner 02.11.2026; the same subquery as GET /likes).
              (SELECT m.id FROM matches m
                 JOIN match_participants p ON p.match_id = m.id AND p.message_id = f.id
                 JOIN match_participants q ON q.match_id = m.id AND q.identity = $15::uuid
                WHERE m.expires_at > now() AND p.identity <> $15::uuid
                LIMIT 1) AS match_id
         FROM feed_messages f
         JOIN identities a ON a.id = f.author_identity
        WHERE ${livePhraseOf("f")}
          AND ${geo}
          AND ${bandSql}
          AND ($8::text IS NULL OR f.mode = $8)
          AND ($16::text IS NULL OR f.topic = $16)
          -- An undetermined language passes every filter, and it has to
          -- until the detector of section 8.14 exists. Every phrase is stored
          -- as und (the insert above says "rewritten at the verdict"; the
          -- verdict rewrites nothing, it touches visible_at and expires_at
          -- only), so a viewer who names a language would otherwise get an
          -- empty feed and an empty density for ever, and the radius growth
          -- would not save them: it grows the radius, not the filter. Nobody
          -- can name one today, there being no route that writes
          -- identities.languages, so this is a mine defused before the first
          -- PATCH of a profile arms it. Review panel, 2026-09-21.
          AND ($9::text[] = '{}' OR f.lang = 'und' OR f.lang = ANY($9))
          -- §8.9: a block hides each one's phrases from the other. Missing until
          -- 030 made the table; the likes review panel (2026-09-21) found it by
          -- the like_count that a blocked like left unmoved.
          AND NOT EXISTS (SELECT 1 FROM blocks b
                           WHERE (b.blocker_identity = $15::uuid AND b.blocked_identity = f.author_identity)
                              OR (b.blocker_identity = f.author_identity AND b.blocked_identity = $15::uuid))
          -- §8.9: what the viewer hid for themselves stays out of their feed only.
          AND NOT EXISTS (SELECT 1 FROM hidden_messages h
                           WHERE h.identity = $15::uuid AND h.feed_message_id = f.id)
          -- What the viewer liked stays in their feed, marked liked (owner,
          -- 15.10.2026: «давай оставлять фразы которые лайкнул, а то не понятно
          -- куда делись»; reverses 17.09.2026). GET /likes is unchanged.
          AND ($10::bigint IS NULL OR (f.visible_at, f.id) <
                (timestamptz 'epoch' + $10::bigint * interval '1 microsecond', $11::uuid))
          -- The circles intersect: the distance between the centres is no more
          -- than the two radii together. Measured with the same constant the
          -- grid uses (lib/feed_geo.ts), so the two cannot drift apart — and
          -- against the **published** centre, not the exact one. The caller
          -- owns the other side of this inequality (their own lat, lon and
          -- radius, at full precision), so measuring from the exact centre
          -- made the boundary a circle around a value that never goes out,
          -- and bisecting the boundary read it back to within metres
          -- (db/027, review panel 2026-09-21).
          AND sqrt(
                pow((f.lat_published - $12) * 111320, 2) +
                pow((f.lon_published - $13) * 111320 * cos(radians((f.lat_published + $12) / 2)), 2)
              ) <= f.area_radius + $14
        ORDER BY f.visible_at DESC, f.id DESC
        LIMIT ${PAGE_SIZE}`,
      [
        box.latMin, box.latMax, box.lonMin, box.lonMax,
        me.age, ageLow, ageHigh,
        mode, me.languages ?? [],
        cursorAt, cursorId,
        lat, lon, attempt,
        caller.identityId,
        topic,
      ],
    ) ?? [];
    usedRadius = attempt;
    if (found.length > 0 || cursorAt) {
      rows = found;
      break;
    }
  }

  const items = rows.map((row) => {
    // The stored pair, not a fresh rounding of the exact one: the query
    // matched on these, so printing anything else would mean the answer and
    // the condition that produced it disagreed (db/027).
    const at = { lat: row.lat_published, lon: row.lon_published };
    return {
      kind: "phrase",
      id: row.id,
      text: row.text,
      mode: row.mode,
      lang: row.lang,
      lat: at.lat,
      lon: at.lon,
      area_radius: row.area_radius,
      like_count: row.like_count,
      // No created_at: the span is fixed, so another person's start to the second
      // is their end to the second (§8.11; the owner's decision of 2026-09-24).
      ...(row.discount_value ? { offer: { discount_value: row.discount_value, conditions: row.conditions } } : {}),
      // A lost or a found (db/089), only when it is one. The card's `kind`
      // above stays "phrase": the faces switch on "offer" and "table" and
      // show everything else as a phrase, so a lost reaches a face that has
      // not heard of it as a phrase rather than as nothing.
      ...(row.kind !== "phrase" ? { notice: row.kind } : {}),
      // What the node's model said the phrase is about (db/099), only when it said one.
      ...(row.topic ? { topic: row.topic } : {}),
      // The last 65 minutes as a word, never as a number: another person's
      // remaining time does not leave the node (§8.11; limits.tsv
      // likes.soon.threshold; flag and not a time — owner, 23.09.2026).
      ...(row.soon ? { soon: true } : {}),
      // The viewer's own like, only when true (owner, 15.10.2026).
      ...(row.liked ? { liked: true } : {}),
      // The live match the viewer is in with this card's author, by id only;
      // the name comes with the inbox, as it does after a like (app
      // feed-card.tsx peerName). Absent when there is none.
      ...(row.match_id ? { match_id: row.match_id } : {}),
      // "Farther than you asked", and only when it is true. The viewer's own
      // setting is not changed by this: an empty screen gets a temporary
      // answer, not a silent edit of somebody's preferences (§8.3).
      ...(usedRadius > radius ? { farther_than_asked: true } : {}),
    };
  });

  // Venue offers (offers spec §7; db/081), on the first page only — a page
  // further down is the same neighbourhood read again. Shown by the face that
  // asks: an offer lives in one storefront's feed, and a face with no brand
  // (the terminal) sees none. The quota is one commercial card per ten
  // phrases on the page, and a neighbour's phrase with a discount spends it
  // too, so with fewer than ten phrases there are no offers at all — "if there
  // are few organic posts, fewer offers, down to none". Each goes after the
  // tenth, twentieth… phrase.
  // Only a regular sees them (T-054, limits.tsv ads.regular.chats): more than ten
  // conversations opened over all time. The count itself stays on the node.
  const regular = cursorAt || topic || !caller.brand ? false : seesAds(
    (await query<{ chats_opened: number }>(
      `SELECT chats_opened FROM identity_stats WHERE identity = $1`,
      [caller.identityId],
    ) ?? [])[0]?.chats_opened ?? 0,
  );
  const offers = !regular || cursorAt || topic || !caller.brand ? [] : await venueOffers(
    caller.brand,
    { lat, lon },
    usedRadius,
    Math.floor(rows.length / 10) - rows.filter((row) => row.discount_value).length,
  );
  const withOffers: unknown[] = [];
  items.forEach((item, index) => {
    withOffers.push(item);
    const slot = Math.floor((index + 1) / 10) - 1;
    if ((index + 1) % 10 === 0 && offers[slot]) withOffers.push(offers[slot]);
  });
  // Tables beside the phrases and offers, on the first page only (§6.1;
  // lib/tables_feed.ts): a quarter of the cards at most — so no more than a
  // third of the phrases — at random. At least one even on a page without
  // phrases: a table with one seated that never makes the feed never gathers
  // its company (§6.1, the order when space is short). Put in after the offers,
  // without touching where they go.
  const tables = cursorAt || topic ? [] : await tablesForFeed(
    caller.identityId,
    { lat, lon },
    usedRadius,
    Math.max(1, Math.min(Math.ceil(PAGE_SIZE / 4), Math.floor(rows.length / 3))),
  );

  const last = rows[rows.length - 1];
  inc("relay_feed_total", { result: "delivered" });
  return json({
    items: interleave(withOffers, tables),
    next: rows.length === PAGE_SIZE && last
      ? await sealCursor("feed", last.visible_at_cursor, last.id)
      : null,
    ...(usedRadius > radius ? { radius_used: usedRadius } : {}),
  }, 200, sunsetHeader());
}


// DELETE /feed/:id — taking your own phrase down.
//
// Two numbers part company here and §8.3 is explicit about why: **the live slot
// frees at once, the hour's ceiling does not.** The four-live limit is a
// property of the table, so deleting a row frees a slot immediately; the
// four-an-hour limit is held by moments in `identity_stats`, which a deletion
// does not touch — otherwise taking a phrase down, or a step away, would reset
// the hour and the ceiling would mean nothing (2026-09-14).
//
// Only your own. Somebody else's phrase answers exactly as a phrase that never
// existed: a distinguishable refusal would let a stranger probe which ids are
// real.
async function takeDown(req: Request, id: string): Promise<Response> {
  const caller = await callerOf(req);
  if (caller instanceof Response) return caller;
  if (!/^[0-9a-fA-F-]{36}$/.test(id)) {
    return refuse("not_found", "no such phrase", 404);
  }

  const gone = await query<{ id: string }>(
    `DELETE FROM feed_messages
      WHERE id = $1 AND author_identity = $2
      RETURNING id`,
    [id, caller.identityId],
  );
  if (gone === null) return refuse("unavailable", "the node cannot write right now", 503);
  if (gone.length === 0) {
    inc("relay_feed_total", { result: "take_down_missed" });
    return refuse("not_found", "no such phrase", 404);
  }
  inc("relay_feed_total", { result: "taken_down" });
  return new Response(null, { status: 204, headers: sunsetHeader() });
}

// The steps a density answer comes in, and why it is steps (§8.3, 2026-08-26).
//
// The handle on screen 3 says how many people with a live phrase are inside the
// circle, and a number there would be a measuring instrument in a stranger's
// hands: drag the radius, read the count, and the difference tells you about
// one person's area. A step is enough to aim with and too coarse to triangulate.
//
// People, not phrases (open.tsv feed.density.people; P7, 2026-09-26). Each
// person holds up to four live phrases, so three people wrote "about ten"
// while the storefront's header said "few people near you": the handle and
// the header were counting different things. The thresholds stay as they
// were; what is counted under them is distinct authors.
const DENSITY_STEPS: Array<{ upTo: number; step: string }> = [
  { upTo: 0, step: "none" },
  { upTo: 4, step: "few" },
  { upTo: 14, step: "about_ten" },
  { upTo: 99, step: "tens" },
];
// The count stops here, because the answer does. Every step above is decided
// by the time the count reaches the last `upTo` + 1 — a hundred and a million
// both read "hundreds" — so counting further is paying for a number nobody is
// told. Measured 2026-09-21 on a million phrases (scripts/measure-feed-geo.sh):
// the full count in a dense spot took 98.2 ms, the capped one 50.6 ms, and the
// handle is what a slider calls on every move. Derived from the table rather
// than written as 100, so a new step cannot leave the cap behind it.
const DENSITY_CAP = DENSITY_STEPS[DENSITY_STEPS.length - 1].upTo + 1;

export function densityStep(count: number): string {
  for (const { upTo, step } of DENSITY_STEPS) if (count <= upTo) return step;
  return "hundreds";
}

// GET /feed/density — the same circle and the same band as the feed, answered
// as a step.
//
// It reads what the feed would deliver rather than everything in the circle: a
// handle that promised company and then showed an empty screen because the band
// cut it would be worse than no handle.
async function density(req: Request, url: URL): Promise<Response> {
  const caller = await callerOf(req);
  if (caller instanceof Response) return caller;

  // The number the registry has carried since 2026-09-15 and nothing enforced:
  // feed.density.burst, a hundred in a row being a density profile rather than
  // a person. Per identity, for the same reason the feed's is.
  const allowed = checkAll(FEED_DENSITY_LIMITS, caller.identityId);
  if (!allowed.allowed) {
    inc("relay_feed_total", { result: "density_rate_limited" });
    return refuse("rate_limited", "too many density questions", 429, {}, {
      "retry-after": String(allowed.retryAfterSeconds),
    });
  }

  const lat = Number(url.searchParams.get("lat"));
  const lon = Number(url.searchParams.get("lon"));
  const radius = Number(url.searchParams.get("radius"));
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    return refuse("invalid_body", "lat is missing or not a latitude", 400);
  }
  if (!Number.isFinite(lon) || lon < -180 || lon > 180) {
    return refuse("invalid_body", "lon is missing or not a longitude", 400);
  }
  if (!Number.isFinite(radius) || radius < 100 || radius > RADIUS_CEILING) {
    return refuse("invalid_body", `radius must be between 100 and ${RADIUS_CEILING} metres`, 400);
  }

  const [me] = await query<{ age: number; languages: string[] }>(
    `SELECT age, languages FROM identities WHERE id = $1`,
    [caller.identityId],
  ) ?? [];
  if (!me) return refuse("unavailable", "the node cannot answer right now", 503);

  const mine = band(me.age);
  const box = boundingBox({ lat, lon }, radius + 10000);
  const counted = await query<{ n: string }>(
    // The inner query stops at DENSITY_CAP distinct authors; the outer one
    // counts what it got. Distinct authors, not rows (feed.density.people): a
    // person with four live phrases in the circle is one person here. Note what
    // was *not* changed, and why: the box form that rescued the sparse feed does
    // nothing for this handle — it has no ORDER BY, so there is no cursor walk
    // to escape, and on the same million rows the box was slower here (93.9 ms
    // against 81.8). Measured rather than copied across.
    `SELECT count(*)::text AS n FROM (
       SELECT DISTINCT f.author_identity
       FROM feed_messages f
       JOIN identities a ON a.id = f.author_identity
      WHERE ${livePhraseOf("f")}
        AND f.lat_published BETWEEN $1 AND $2 AND f.lon_published BETWEEN $3 AND $4
        AND a.age >= $6 AND ($7::int IS NULL OR a.age <= $7)
        AND (
          CASE WHEN a.age <= 20 THEN $5::int BETWEEN greatest(13, a.age - 2) AND a.age + 2
               ELSE $5::int >= least(21, a.age - 2)
          END
        )
        -- Same reason as the feed's: an unknown language passes, or the
        -- handle would say "nobody here" to everyone who chose one (db note
        -- above, review panel 2026-09-21).
        AND ($8::text[] = '{}' OR f.lang = 'und' OR f.lang = ANY($8))
        -- §8.9: a block hides each one's phrases from the other. Missing until
        -- 030 made the table; the likes review panel (2026-09-21) found it by
        -- the like_count that a blocked like left unmoved.
        AND NOT EXISTS (SELECT 1 FROM blocks b
                       WHERE (b.blocker_identity = $12::uuid AND b.blocked_identity = f.author_identity)
                        OR (b.blocker_identity = f.author_identity AND b.blocked_identity = $12::uuid))
        -- What the viewer hid is not in their feed, so it is not in their
        -- "who is here" either: otherwise the handle says "a few" over a feed
        -- that is empty for them (review panel 23.09.2026). Liked phrases stay
        -- in the feed since 15.10.2026, so they count here too.
        AND NOT EXISTS (SELECT 1 FROM hidden_messages h
                         WHERE h.identity = $12::uuid AND h.feed_message_id = f.id)
        -- The published centre here too: the handle answers a coarser question
        -- than the feed, but its none/few boundary is still a yes-or-no about
        -- one circle, and a yes-or-no about the exact centre is the same
        -- oracle in cheaper clothes (db/027).
        AND sqrt(
              pow((f.lat_published - $9) * 111320, 2) +
              pow((f.lon_published - $10) * 111320 * cos(radians((f.lat_published + $9) / 2)), 2)
            ) <= f.area_radius + $11
      LIMIT ${DENSITY_CAP}
    ) AS capped`,
    [
      box.latMin, box.latMax, box.lonMin, box.lonMax,
      me.age, mine.low, mine.high,
      me.languages ?? [],
      lat, lon, radius,
      caller.identityId,
    ],
  );
  if (counted === null) return refuse("unavailable", "the node cannot answer right now", 503);

  inc("relay_feed_total", { result: "density" });
  // The count itself never leaves. That is the whole decision.
  return json({ step: densityStep(Number(counted[0]?.n ?? 0)) }, 200, sunsetHeader());
}

// POST /feed/:id/extend — the author pushes a lost's end out by EXTEND_SPAN,
// at most EXTEND_MAX times (owner, 30.10.2026; db/089). Only a lost, only
// live, only one's own: anybody else's, or an id that is not one, answers as a
// phrase that never existed, as the take-down does — a distinguishable
// refusal would let a stranger probe which ids are real and which are lost.
// One UPDATE holds every condition, so two taps cannot both count.
async function extend(req: Request, id: string): Promise<Response> {
  const caller = await callerOf(req);
  if (caller instanceof Response) return caller;
  if (!/^[0-9a-fA-F-]{36}$/.test(id)) return refuse("not_found", "no such phrase", 404);

  const rows = await query<{ expires_at: Date; extend_count: number; extended: boolean; kind: "lost" | "stray" }>(
    `WITH done AS (
       UPDATE feed_messages
          SET expires_at = expires_at + interval '${EXTEND_SPAN}', extend_count = extend_count + 1
        WHERE id = $1 AND author_identity = $2 AND ${LIVE_LOST} AND extend_count < ${EXTEND_MAX}
        RETURNING expires_at, extend_count, kind
     )
     SELECT expires_at, extend_count, true AS extended, kind FROM done
     UNION ALL
     SELECT expires_at, extend_count, false AS extended, kind FROM feed_messages
      WHERE id = $1 AND author_identity = $2 AND ${LIVE_LOST} AND NOT EXISTS (SELECT 1 FROM done)`,
    [id, caller.identityId],
  );
  if (rows === null) return refuse("unavailable", "the node cannot write right now", 503);
  const [row] = rows;
  if (!row) {
    inc("relay_feed_total", { result: "extend_missed" });
    return refuse("not_found", "no such phrase", 404);
  }
  if (!row.extended) {
    // One's own live lost, and the three extensions are spent.
    inc("relay_feed_total", { result: "extend_spent" });
    return refuse("refused", `a lost notice is extended at most ${EXTEND_MAX} times`, 409, {
      extend_count: row.extend_count,
    });
  }
  inc("relay_feed_total", { result: "extended" });
  return json({
    id,
    kind: row.kind,
    expires_at: Math.floor(row.expires_at.getTime() / 1000),
    extend_count: row.extend_count,
  }, 200, sunsetHeader());
}

// POST /feed/:id/found — the author closes a lost: the row becomes a found
// and stays FOUND_SPAN more, so the neighbours who were looking stop (owner,
// 30.10.2026; db/089). A found keeps the lost slot for its day
// (LOST_SLOT), so the next loss waits for it. The same answers as /extend: only a live lost
// of one's own is found; everything else is "no such phrase".
async function found(req: Request, id: string): Promise<Response> {
  const caller = await callerOf(req);
  if (caller instanceof Response) return caller;
  if (!/^[0-9a-fA-F-]{36}$/.test(id)) return refuse("not_found", "no such phrase", 404);

  const rows = await query<{ expires_at: Date }>(
    `UPDATE feed_messages
        SET kind = 'found', expires_at = now() + interval '${FOUND_SPAN}'
      WHERE id = $1 AND author_identity = $2 AND ${LIVE_LOST}
      RETURNING expires_at`,
    [id, caller.identityId],
  );
  if (rows === null) return refuse("unavailable", "the node cannot write right now", 503);
  if (rows.length === 0) {
    inc("relay_feed_total", { result: "found_missed" });
    return refuse("not_found", "no such phrase", 404);
  }
  inc("relay_feed_total", { result: "found" });
  return json({
    id,
    kind: "found",
    expires_at: Math.floor(rows[0].expires_at.getTime() / 1000),
  }, 200, sunsetHeader());
}

route("DELETE", "/feed/:id", (c) => takeDown(c.req, c.params.id));
route("POST", "/feed/:id/extend", (c) => extend(c.req, c.params.id));
route("POST", "/feed/:id/found", (c) => found(c.req, c.params.id));
route("GET", "/feed/density", (c) => density(c.req, c.url));

route("POST", "/feed", (c) => publish(c.req));
route("GET", "/feed", (c) => deliver(c.req, c.url));

export { deliver, density, PAGE_SIZE, publish, RADIUS_CEILING, takeDown, TEXT_MAX_BYTES, TEXT_MAX_GRAPHEMES };
