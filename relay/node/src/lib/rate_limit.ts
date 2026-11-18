// A limit per address, held in the node's memory.
//
// Why in memory and not in the database: the point of this limiter is to refuse
// a flood, and a flood that costs a database round trip per request has already
// won half the argument. The cost of keeping it local is that N nodes allow N
// times the limit — which for a threshold measured in a handful per hour is
// noise, and for a threshold that mattered would be the wrong design anyway.
//
// Why not the daily key quota that already exists: that quota counts per key,
// and every visitor to a landing shares one key. A bot that burns it in a minute
// does not get refused — it closes signups for everyone for a day. That is not a
// limit, it is a lever for denial of service, and this exists to take it away.

import { log } from "./log.ts";
import { enabled as databaseEnabled, query } from "./db.ts";

interface Bucket {
  hits: number[];
}

// Address -> the timestamps of its recent hits, per named limit.
const buckets = new Map<string, Bucket>();

// Every window ever seen, by limit name. The sweep above decides "expired" per
// bucket, and a bucket belongs to whichever limit named it — using the current
// call's window for all of them would evict a day-long counter on a minute's
// evidence.
const WINDOWS = new Map<string, number>();

// And every ceiling, by the same names. Eviction weighs buckets against their
// own limit, so it needs to know what that limit is for a bucket it is not
// currently checking.
const MAXIMA = new Map<string, number>();

// Left unbounded, the map is itself a way to exhaust the node: one entry per
// address. It used to be cleared wholesale — cheap to rebuild, and one less
// thing to get wrong — until a review panel pointed out on 2026-09-08 what a
// wholesale clear is from outside: whoever fills the map decides when every
// counter on the node resets, including the ones on the waitlist and on notices
// of illegal content. Sweeping the expired entries instead keeps the eviction
// from being a lever.
const MAX_TRACKED = 50_000;

export interface Limit {
  name: string;
  max: number;
  windowMs: number;
}

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

// Two windows rather than one, because they answer different questions. The
// hourly one stops a burst; the daily one stops a patient script that stays just
// under it and grinds all day.
//
// The numbers assume the address is shared. Behind carrier-grade NAT a single
// address can carry a whole cell tower, so a threshold tuned to one person would
// refuse the sixth neighbour on the same operator and look like a broken site.
// Twenty in an hour is no longer "a few people signing up" — it is a script.
export const WAITLIST_LIMITS: Limit[] = [
  { name: "waitlist", max: 20, windowMs: HOUR },
  { name: "waitlist-day", max: 60, windowMs: DAY },
];

// Higher on purpose: refusing a report of illegal content is refusing a legal
// obligation, so the cost of a false refusal here is not an annoyed visitor.
// POST /report/decision: a device asks now and then, at a random moment of a
// session; a guesser asks many times. Kept in memory and never logged
// (dsa/SPEC §6).
export const RECEIPT_LIMITS: Limit[] = [
  { name: "receipt", max: 30, windowMs: HOUR },
];

export const REPORT_LIMITS: Limit[] = [
  { name: "report", max: 10, windowMs: HOUR },
  { name: "report-day", max: 40, windowMs: DAY },
];

// The two routes that answer 200 whatever happens had no per-address limit at
// all, which made them the cheapest way to spend somebody else's storage: no
// key needed on one of them, and on the other a key anyone can read out of a
// landing page. The limit does not change the answer — both routes still say
// "fine" — it decides whether the record is kept.
//
// Counted per address AND key, so a noisy visitor on one storefront cannot mute
// that same address for another. The numbers are generous on purpose: a session
// browsing a few pages is nowhere near them, and behind carrier-grade NAT one
// address can be a whole neighbourhood.
export const PAGEVIEW_LIMITS: Limit[] = [
  { name: "pageview", max: 600, windowMs: HOUR },
  { name: "pageview-day", max: 3000, windowMs: DAY },
];

// Lower, because an honest page reports an error rarely and a broken one
// reports the same error in a loop.
export const CLIENT_ERROR_LIMITS: Limit[] = [
  { name: "client-error", max: 60, windowMs: HOUR },
  { name: "client-error-day", max: 300, windowMs: DAY },
];

// Sign-in links. Two things are being protected and they are not the same one.
//
// SIGN_IN_LIMITS counts the caller's address. The route answers 204 to everything
// and does a storage read per request, so it is cheap to hammer and says nothing
// back. (An earlier version of this comment claimed every request drops an
// object holding an operator's address; it does not — `requestMagicLink` returns
// before minting anything unless the address really belongs to an operator.
// Corrected 2026-09-08 by a review panel; the numbers were never derived from
// that claim.)
//
// SIGN_IN_MAILBOX_LIMITS counts the address being asked for, because rotating
// the caller's IP is free and the harm that survives it is a mail bomb into one
// operator's inbox. Low on purpose: a person signing in asks once, twice if the
// first letter went to spam. Six in an hour is somebody else asking.
export const SIGN_IN_LIMITS: Limit[] = [
  { name: "sign-in", max: 20, windowMs: HOUR },
  { name: "sign-in-day", max: 60, windowMs: DAY },
];

// One window, not two, and deliberately: a daily ceiling on a mailbox is a way
// to keep an operator out of the panel for a day, and the person who wants that
// only needs to know an address that is usually published as a contact point.
// An hour is long enough that a flood is not a flood and short enough that a
// legitimate operator waits minutes rather than until tomorrow.
export const SIGN_IN_MAILBOX_LIMITS: Limit[] = [
  { name: "sign-in-mailbox", max: 6, windowMs: HOUR },
];

// The v1 surface had no per-address limit at all: the only barrier was the daily
// quota, which is per key rather than per caller, cached for ten seconds, counted
// on each node separately, and — the part that matters here — switches off
// entirely when the database is unreachable (lib/quota.ts). So the moment the
// database is unwell, the public API has no ceiling of any kind. This one is in
// memory and keeps working exactly then.
//
// Generous: a client legitimately walks pages and polls. It is a ceiling against
// a flood, not a quota — the quota is the thing that prices ordinary use.
// Registering an identity: 10 an hour and 30 a day per address (2026-09-15,
// SEC-9, `identities.create.*`). Lower than any other public route on purpose —
// an identity is three rows and a sealed share, and a script that mints them all
// day is the shape the limit exists for. Behind carrier-grade NAT thirty a day is
// still several households on one address.
export const IDENTITY_CREATE_LIMITS: Limit[] = [
  { name: "identities", max: 10, windowMs: HOUR },
  { name: "identities-day", max: 30, windowMs: DAY },
];

// Recovery by paper code, per address. The node-wide brake of §8.2 is a
// different mechanism and lives in lib/recovery_misses.ts; this is the ordinary
// public-route ceiling. Ten an hour is generous for a person copying sixteen
// characters off a piece of paper and thin for anything else.
export const RECOVERY_CLAIM_LIMITS: Limit[] = [
  { name: "recovery-claim", max: 10, windowMs: HOUR },
  { name: "recovery-claim-day", max: 30, windowMs: DAY },
];

// Reading the feed, counted per identity rather than per address — §3 keeps
// both, and this is the one that matters here. The fan-out the review panel
// described on 2026-09-21 (P1) uses several identities from one address on
// purpose: the age band is symmetric, so the set of viewers who see a phrase
// is [a-2, a+2] and its midpoint is the author's age. Per-address counting
// would also refuse a household sharing a router, and would not touch the
// attack at all.
//
// 300 an hour: a page is 30 cards, and a person working the feed hard opens
// pages, changes the radius and comes back — a heavy hour of that is well
// under this. A script bisecting a boundary is not. The number is the owner's
// decision of 2026-09-21 by way of this comment; it lives in
// docs/facts/limits.tsv as feed.read.hour.
export const FEED_READ_LIMITS: Limit[] = [
  { name: "feed-read", max: 300, windowMs: HOUR },
];

// The density handle answers a coarser question and gets its own number, which
// the registry has had since 2026-09-15 and nothing enforced until now
// (feed.density.burst): a hundred in a row is a density profile being taken,
// not a person moving a slider.
export const FEED_DENSITY_LIMITS: Limit[] = [
  { name: "feed-density", max: 100, windowMs: HOUR },
];

// Opening a transfer window. The PIN counter behind it is per device, so an
// address holding many stolen signing keys could open windows without end
// (open-work P2). The paper code's numbers, because it is the same kind of act:
// a person does it once or twice. limits.tsv transfer.invite.hour / .day.
// A like and its take-back, one budget per identity. A brake for a script, never
// a person (owner's decision, 2026-09-21): the review panel of that day showed
// a like/take-back loop holding the author's identity_stats row under lock.
// limits.tsv like.hour.
export const LIKE_LIMITS: Limit[] = [
  { name: "like", max: 300, windowMs: HOUR },
];

// Profile edits, per identity (limits.tsv profile.patch.day, OPS-13).
export const PROFILE_PATCH_LIMITS: Limit[] = [
  { name: "profile_patch", max: 10, windowMs: DAY },
];

// Messages in a chat, per identity (limits.tsv chat.messages.minute, SEC-18).
// Hiding per identity (limits.tsv hidden.hour, OPS-13).
export const HIDDEN_LIMITS: Limit[] = [
  { name: "hidden", max: 60, windowMs: HOUR },
];

// Blocks per identity (limits.tsv blocks.hour, SEC-1).
// limits.tsv reissue.day: paper-code reissues per identity per day (protocol
// §4.1, POST /recovery/reissue). Per node, as the other identity limits here.
export const RECOVERY_REISSUE_LIMITS: Limit[] = [
  { name: "recovery-reissue-day", max: 3, windowMs: DAY },
];

export const BLOCK_LIMITS: Limit[] = [
  { name: "block", max: 20, windowMs: HOUR },
];

export const CHAT_MESSAGE_LIMITS: Limit[] = [
  { name: "chat-message", max: 60, windowMs: 60_000 },
];

export const TRANSFER_INVITE_LIMITS: Limit[] = [
  { name: "transfer-invite", max: 10, windowMs: HOUR },
  { name: "transfer-invite-day", max: 30, windowMs: DAY },
];

// Typing a transfer code, per address. The same numbers as the paper code's
// (chat spec §8.2: "the same as recovery's"), and as the windows an address can
// open (TRANSFER_INVITE_LIMITS): a person types nine characters once, twice
// with a typo. It was sixty an hour, above the node-wide brake's fifty
// (lib/recovery_misses.ts, every miss feeds it): one address alone, unsigned,
// paused code entry for the whole node (review panel 3, S3; B58, 2026-09-26).
// At ten, five addresses are needed to trip it — the brake is for a flood,
// not for one hand (quorum of three: 10 two to one over 20, 30 a day three to
// none over 200). limits.tsv transfer.claim.hour / .day.
export const TRANSFER_CLAIM_LIMITS: Limit[] = [
  { name: "transfer-claim", max: 10, windowMs: HOUR },
  { name: "transfer-claim-day", max: 30, windowMs: DAY },
];

// GET /sessions/:lookup_id — the state both devices poll, in buckets of its
// own (B10, 2026-09-26). It shared the claim's sixty, and two devices behind
// one address polling every five seconds (depth MOVE_POLL_MS) spent them in
// two and a half minutes; after that both screens waited an hour in silence.
// The claim keeps its own ten (B58), and a poll guesses nothing — it needs
// the lookup_id, and a miss is not counted toward the shared pause. 600 an hour is ten windows (the invite
// limit) times two devices times 24 polls in a code's 120 seconds, with room;
// 1500 a day is the thirty windows a day, the same way (quorum of three).
// limits.tsv transfer.state.hour / .day.
export const TRANSFER_STATE_LIMITS: Limit[] = [
  { name: "transfer-state", max: 600, windowMs: HOUR },
  { name: "transfer-state-day", max: 1500, windowMs: DAY },
];

// /o/<code> and its /go: a person following an offer's link is a page view,
// so the page view's numbers, in buckets of their own — a link clicked does not
// spend the page counter's allowance (offers/SPEC_RU.md §6.2, 2026-09-24).
export const OFFER_LINK_LIMITS: Limit[] = PAGEVIEW_LIMITS.map((limit) => ({ ...limit, name: `offer-link-${limit.name}` }));

// /l/<id>: the public page of a lost, read without a key — a page view, in
// buckets of its own, as an offer's link is (routes/lost.ts).
export const LOST_PAGE_LIMITS: Limit[] = PAGEVIEW_LIMITS.map((limit) => ({ ...limit, name: `lost-page-${limit.name}` }));
// Per identity: "I saw it" marks and complaints on lost notices. A person
// writes a handful; a script writes a page.
export const LOST_SEEN_LIMITS: Limit[] = [{ name: "lost-seen", max: 20, windowMs: HOUR }];
// Anonymous marks by address: the anonymous key hashes headers the caller sets, so a new
// User-Agent is a new key (review panel 02.11). A shared address gets room for a house.
export const LOST_ANON_ADDRESS_LIMITS: Limit[] = [{ name: "lost-anon-address", max: 30, windowMs: HOUR }];
// A mark from somebody not signed in (routes/lost.ts, POST /l/:id/seen): the
// bucket is the daily hash of address, browser and language, not an identity.
// Three refusals by the verdict in a day close the marks — only the marks; the
// page itself stays readable — for 24 hours by that hash (owner, 02.11.2026).
// Counted here, in the limiter's own table, rather than in a table of its own.
export const LOST_ANON_REFUSALS: Limit = { name: "lost-anon-refusals", max: 3, windowMs: DAY };
export const LOST_COMPLAINT_LIMITS: Limit[] = [{ name: "lost-complaint", max: 10, windowMs: HOUR }];

// Spots (routes/spots.ts, db/094). /s/<code> is the public preview a poster's
// QR opens, read without a key: a page view by address, in buckets of its own.
export const SPOT_PAGE_LIMITS: Limit[] = PAGEVIEW_LIMITS.map((limit) => ({ ...limit, name: `spot-page-${limit.name}` }));
// Per identity. A code is tried at a door, not guessed: ten letters of a
// 31-letter alphabet make a guess hopeless at any rate, the limit is for the
// node's time. Creating is rarer than joining and is charged before the body
// is read, so a form retried on its mistakes still has room; a message is a
// phrase's pace.
export const SPOT_CREATE_LIMITS: Limit[] = [{ name: "spot-create", max: 10, windowMs: HOUR }];
export const SPOT_JOIN_LIMITS: Limit[] = [{ name: "spot-join", max: 20, windowMs: HOUR }];
export const SPOT_MESSAGE_LIMITS: Limit[] = [{ name: "spot-message", max: 30, windowMs: HOUR }];
// Organiser writes (pin is judged by the moderator, extend/rotate/close touch the spot row): 09.11 security lens.
export const SPOT_ORGANISER_LIMITS: Limit[] = [{ name: "spot-organiser", max: 60, windowMs: HOUR }];
export const SPOT_COMPLAINT_LIMITS: Limit[] = [{ name: "spot-complaint", max: 10, windowMs: HOUR }];

// A hangman word asks the model (lib/tables_word.ts): per identity, so a seated
// player cannot run the moderator's bill (security plan row 12, 16.11.2026).
export const GAME_WORD_LIMITS: Limit[] = [{ name: "game-word", max: 30, windowMs: HOUR }];

// The /chat upgrade, by address and before the ticket's query: without it every
// upgrade with a made-up ticket was a database round trip (security plan row
// 11, 16.11.2026). A live client opens a few rooms and reconnects after a drop.
export const CHAT_UPGRADE_LIMITS: Limit[] = [
  { name: "chat-upgrade", max: 60, windowMs: 60_000 },
  { name: "chat-upgrade-hour", max: 600, windowMs: HOUR },
];

export const V1_LIMITS: Limit[] = [
  { name: "v1", max: 1200, windowMs: HOUR },
  { name: "v1-day", max: 20000, windowMs: DAY },
];

export interface Verdict {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

// An IPv6 caller counts by its /64 (review panel 4, К6, B76; quorum 3:0,
// 2026-09-26). A host is handed a whole /64 and picks any address in it, so a
// bucket per full address was a bucket per request for one machine: B58's ten
// codes an hour per address, meant to keep one hand off the node-wide transfer
// brake, cost nothing to step around. A /64 is what one subscriber gets
// (RFC 6177), the IPv6 counterpart of the shared address these limits already
// tolerate. Only the bucket's name: the address itself — logged, compared on
// the admin sign-in — stays whole. The key is an address, or an address and
// `|<suffix>` (callerBucket, offer links), or an identity id, or a mailbox; only
// a leading part that parses as an address is touched. Boundary: a host with
// several /64s — a /48 from a cloud — still has one bucket per /64, the cost
// of a few IPv4 addresses, which the claim ceiling's own comment already prices.
//
// One host, one bucket, however a header spells it (B92, B99): an IPv4 host is
// its dotted address — trimmed, without leading zeros, and out of IPv6 when it
// rides there mapped, translated, compatible or through NAT64, dotted or in
// hex. B92 kept mapped and compatible whole in their own spelling, a bucket per
// spelling of one host; translated and NAT64 in hex fell to the /64 rule and
// shared 0:0:0:0 or 64:ff9b:0:0 with every IPv4 host written that way.
export function bucketAddress(address: string): string {
  const cut = address.indexOf("|");
  const head = cut === -1 ? address : address.slice(0, cut);
  const host = hostKey(head);
  return host === null ? address : host + (cut === -1 ? "" : address.slice(cut));
}

// The bucket of one address: dotted IPv4, or an IPv6 /64 as "a:b:c:d::/64";
// null when the text is no address, and it is then its own key.
function hostKey(text: string): string | null {
  let s = text.trim().toLowerCase();
  if (s.startsWith("[") && s.endsWith("]")) s = s.slice(1, -1);
  const zone = s.indexOf("%");
  if (zone !== -1) s = s.slice(0, zone);
  const v4 = dotted(s);
  if (v4 !== null) return v4.join(".");
  const value = ipv6(s);
  if (value === null) return null;
  const inside = embeddedIPv4(value);
  if (inside !== null) return inside;
  return `${value.slice(0, 4).map((v) => v.toString(16)).join(":")}::/64`;
}

// Four decimal octets, leading zeros read as decimal: for a bucket the only
// question is which host, and "010" in a header means ten, not eight.
function dotted(s: string): number[] | null {
  const parts = s.split(".");
  if (parts.length !== 4 || parts.some((p) => !/^[0-9]{1,3}$/.test(p))) return null;
  const octets = parts.map(Number);
  return octets.every((o) => o <= 255) ? octets : null;
}

// Eight 16-bit groups, "::" expanded wherever it stands (RFC 4291 §2.2), a
// dotted IPv4 tail read as the last two (§2.2, form 3).
function ipv6(s: string): number[] | null {
  if (!s.includes(":")) return null;
  const lastColon = s.lastIndexOf(":");
  if (s.slice(lastColon + 1).includes(".")) {
    // The dotted tail as the two groups it stands for, then parsed as hex.
    const four = dotted(s.slice(lastColon + 1));
    if (four === null) return null;
    s = `${s.slice(0, lastColon + 1)}${((four[0] << 8) | four[1]).toString(16)}:${((four[2] << 8) | four[3]).toString(16)}`;
  }
  if (!/^[0-9a-f:]+$/.test(s)) return null;
  const halves = s.split("::");
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(":") : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  const missing = 8 - left.length - right.length;
  if (halves.length === 1 ? missing !== 0 : missing < 1) return null;
  const groups = [...left, ...new Array<string>(halves.length === 2 ? missing : 0).fill("0"), ...right];
  if (groups.some((g) => g.length === 0 || g.length > 4)) return null;
  return groups.map((g) => parseInt(g, 16));
}

// The IPv4 host an IPv6 address carries, dotted, or null:
//   mapped      ::ffff:0:0/96        RFC 4291 §2.5.5.2
//   translated  ::ffff:0:0:0/96      RFC 2765 §2.1
//   compatible  ::/96, not :: or ::1 RFC 4291 §2.5.5.1 (deprecated, still spelled)
//   NAT64       64:ff9b::/96         RFC 6052 §2.1
// Folded as IPv6, each shared one /64 with every other IPv4 host written that
// way (review panel 5, S4/P1; B92, B99).
function embeddedIPv4(v: number[]): string | null {
  const zero = (from: number, to: number) => v.slice(from, to).every((x) => x === 0);
  const mapped = zero(0, 5) && v[5] === 0xffff;
  const translated = zero(0, 4) && v[4] === 0xffff && v[5] === 0;
  const compatible = zero(0, 6) && (v[6] !== 0 || v[7] > 1);
  const nat64 = v[0] === 0x64 && v[1] === 0xff9b && zero(2, 6);
  if (!(mapped || translated || compatible || nat64)) return null;
  return [v[6] >> 8, v[6] & 0xff, v[7] >> 8, v[7] & 0xff].join(".");
}

export function check(limit: Limit, address: string, now = Date.now(), record = true): Verdict {
  if (buckets.size > MAX_TRACKED) {
    // Two passes, and neither of them is a wholesale clear.
    //
    // First the expired: a bucket whose every hit is outside its own window
    // holds nothing worth keeping.
    let swept = 0;
    for (const [name, held] of buckets) {
      const window = WINDOWS.get(name.slice(0, name.indexOf(":"))) ?? limit.windowMs;
      if (held.hits.every((at) => at <= now - window)) {
        buckets.delete(name);
        swept += 1;
      }
    }

    // Then, if the map is still full, the quietest — fewest hits first. A flood
    // is made of buckets with one hit each; a caller who is actually at their
    // limit has the most hits in the map and is evicted last. Clearing wholesale
    // did the opposite: it freed exactly the counters worth keeping, and let
    // whoever filled the map choose when that happened.
    if (buckets.size > MAX_TRACKED) {
      // Fullness, not raw hits — and this is the second version of this line.
      //
      // Sorting by `hits.length` compared buckets across limits, and the limits
      // are not comparable: `report` allows ten an hour, `pageview` six hundred.
      // A bucket at its report limit holds ten hits and a half-idle pageview
      // bucket holds twenty, so flooding /pageview evicted every Article 16
      // counter first — the same prize `buckets.clear()` used to hand out, just
      // more slowly. Fullness is the share of a bucket's own limit, so "about to
      // be refused" means the same number whatever the limit. Caught by a review
      // panel on 2026-09-08, hours after the eviction replaced the clear.
      const fullness = (name: string, held: Bucket): number => {
        const max = MAXIMA.get(name.slice(0, name.indexOf(":"))) ?? limit.max;
        return held.hits.length / max;
      };
      const byWeight = [...buckets.entries()].sort((a, b) => {
        const spread = fullness(a[0], a[1]) - fullness(b[0], b[1]);
        // Ties go to whoever was quiet longest: a bucket nobody has touched
        // recently is cheaper to lose than one still being written to.
        if (spread !== 0) return spread;
        return (a[1].hits[a[1].hits.length - 1] ?? 0) - (b[1].hits[b[1].hits.length - 1] ?? 0);
      });
      const target = buckets.size - Math.floor(MAX_TRACKED / 2);
      for (let i = 0; i < target && i < byWeight.length; i++) {
        buckets.delete(byWeight[i][0]);
        swept += 1;
      }
      log("warn", "rate limiter evicted the emptiest buckets", { tracked: buckets.size, swept });
    } else {
      log("info", "rate limiter swept expired buckets", { tracked: buckets.size, swept });
    }
  }

  WINDOWS.set(limit.name, limit.windowMs);
  MAXIMA.set(limit.name, limit.max);
  const key = `${limit.name}:${bucketAddress(address)}`;
  const bucket = buckets.get(key) ?? { hits: [] };
  const cutoff = now - limit.windowMs;
  const hits = bucket.hits.filter((at) => at > cutoff);

  if (hits.length >= limit.max) {
    buckets.set(key, { hits });
    const oldest = hits[0];
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((oldest + limit.windowMs - now) / 1000)),
    };
  }

  // `record = false` asks without spending: checkAll needs every window's answer
  // before any of them is charged.
  if (!record) return { allowed: true, remaining: limit.max - hits.length - 1, retryAfterSeconds: 0 };
  hits.push(now);
  buckets.set(key, { hits });
  if (byAddress(address)) remember(key, now);
  return { allowed: true, remaining: limit.max - hits.length, retryAfterSeconds: 0 };
}

// ── The address limits outlive the process (db/079; roadmap §1) ──
//
// The decision stays in memory and synchronous: a request is never held for a
// write, and the limits keep working when the database does not — the reason
// the v1 ceiling lives here at all. What changes is that a counted hit on an
// address bucket is also written, behind the answer, and a node that starts
// reads the last day back (loadRateLimits). So a new container no longer
// starts every address from nought. Limits by identity or by mailbox stay in
// memory only, as protocol §5 says; a key counts as an address when its
// leading part parses as one — the same test bucketAddress already makes.
//
// Boundary, named: nodes of a pool read each other's hits only when they
// start, not while they run — each still counts on its own between starts.
const PERSIST_WINDOW_HOURS = 25; // the longest window is a day
// Written in batches, one statement a quarter-second: a row per request cost
// ~4 ms of the database each (2000 took 8.3 s, measured 27.09.2026), and a
// flood queued writes without bound. The buffer is bounded too — past it the
// oldest unwritten hits are dropped, which costs only what a restart would.
const FLUSH_MS = 250;
const PENDING_MAX = 20_000;
let pending: { key: string; at: number }[] = [];
let flushing: Promise<void> | null = null;
let timer: number | null = null;
let saidWriteFailed = false;
let saidDropped = false;
// Writing starts when the node reads the hits back on start (main.ts calls
// loadRateLimits): a process that never started a node — a test of one
// route — keeps its limits in memory and leaves no timer or write behind.
let persisting = false;

// A bucket named by an address, and not by a key id the caller chose. The key
// in `<ip>|<id>` (callerBucket) is checked for shape only — the limiter is
// asked before anything resolves it — so a made-up id per request was a fresh
// bucket per request, and each one two rows kept for a day: one address grew
// the table without bound, 1500 requests, 3000 rows, no 429 (X2, FX2,
// 27.09.2026). Those buckets stay in memory, as every bucket did before db/079;
// the fixed suffixes — keyless, malformed, offer-link — are the caller's
// address alone and are written.
const KEY_SUFFIX = /\|ak_(pub|live)_/;

function byAddress(address: string): boolean {
  const cut = address.indexOf("|");
  if (KEY_SUFFIX.test(address)) return false;
  return hostKey(cut === -1 ? address : address.slice(0, cut)) !== null;
}

function remember(key: string, at: number): void {
  if (!persisting || !databaseEnabled()) return;
  pending.push({ key, at });
  if (pending.length > PENDING_MAX) {
    pending = pending.slice(pending.length - PENDING_MAX);
    if (!saidDropped) {
      saidDropped = true;
      log("warn", "rate-limit hits dropped before writing: the buffer is full", { max: PENDING_MAX });
    }
  }
  if (timer === null) {
    timer = setTimeout(() => {
      timer = null;
      flush();
    }, FLUSH_MS);
    // A batch waiting to be written does not keep a process alive by itself.
    Deno.unrefTimer(timer);
  }
}

function flush(): Promise<void> {
  if (flushing) return flushing;
  if (pending.length === 0) return Promise.resolve();
  const batch = pending;
  pending = [];
  flushing = query(
    `INSERT INTO rate_limit_hits (bucket, at) SELECT * FROM unnest($1::text[], $2::timestamptz[])`,
    [batch.map((hit) => hit.key), batch.map((hit) => new Date(hit.at).toISOString())],
  ).then((done) => {
    if (done === null && !saidWriteFailed) {
      saidWriteFailed = true;
      log("warn", "rate-limit hits were not written; the limits hold in memory until the node restarts");
    }
  }).finally(() => {
    flushing = null;
  });
  return flushing;
}

// Tests, and the shutdown path: every hit counted so far has landed.
export async function hitsWritten(): Promise<void> {
  if (timer !== null) {
    clearTimeout(timer);
    timer = null;
  }
  while (flushing || pending.length > 0) await (flushing ?? flush());
}

// On start: the last day of address hits back into the buckets, and the rows
// past any window swept. A node that cannot read starts from nought, as before,
// and says so.
export async function loadRateLimits(now = Date.now()): Promise<number> {
  if (!databaseEnabled()) return 0;
  persisting = true;
  await query(`DELETE FROM rate_limit_hits WHERE at < now() - make_interval(hours => $1)`, [PERSIST_WINDOW_HOURS]);
  const rows = await query<{ bucket: string; at: Date }>(
    `SELECT bucket, at FROM rate_limit_hits WHERE at > now() - make_interval(hours => $1) ORDER BY at`,
    [PERSIST_WINDOW_HOURS],
  );
  if (rows === null) {
    log("warn", "rate-limit hits could not be read; the address limits start from nought");
    return 0;
  }
  for (const row of rows) {
    const at = row.at.getTime();
    if (at > now) continue;
    const held = buckets.get(row.bucket) ?? { hits: [] };
    held.hits.push(at);
    buckets.set(row.bucket, held);
  }
  return rows.length;
}

// The sweep of rows past every window, for the scheduled job: without it the
// table grows by every counted request between restarts.
export async function sweepRateLimitHits(): Promise<number | null> {
  if (!databaseEnabled()) return 0;
  const gone = await query<{ n: number }>(
    `WITH gone AS (DELETE FROM rate_limit_hits WHERE at < now() - make_interval(hours => $1) RETURNING 1)
     SELECT count(*)::int AS n FROM gone`,
    [PERSIST_WINDOW_HOURS],
  );
  return gone?.[0]?.n ?? null;
}

// Every window must allow it; the first refusal is the one reported, because
// that is the one the caller has to wait out.
export function checkAll(limits: Limit[], address: string, now = Date.now()): Verdict {
  // Asked first, charged after: a hit recorded in the hourly window before the
  // daily one refused was a slot spent on a request that never went through,
  // and the next attempt was refused by the hour — Retry-After jumped from a
  // day to an hour (loop quorum, 2026-09-24).
  for (const limit of limits) {
    const verdict = check(limit, address, now, false);
    if (!verdict.allowed) return verdict;
  }
  let allowed: Verdict = { allowed: true, remaining: Number.MAX_SAFE_INTEGER, retryAfterSeconds: 0 };
  for (const limit of limits) {
    const verdict = check(limit, address, now);
    // Report the tightest remaining, so a caller that surfaces it tells the truth
    // about which window runs out first.
    if (verdict.remaining < allowed.remaining) allowed = verdict;
  }
  return allowed;
}

// A caller named `<ip>|<key id>` (callerBucket). The key id is checked for shape
// only, so a made-up id per request was a fresh bucket per request: one address
// with a hundred invented keys had a hundred limits (security plan row 10,
// 16.11.2026). The address now has a ceiling of its own over all its keyed
// buckets, CALLER_CEILING times one key's limit, so several tenants behind one
// NAT keep their own buckets up to it. Both are asked first and charged only
// together: a refusal by either spends nothing.
export const CALLER_CEILING = 4;
// Key ids the node has seen resolve (lib/tenant.ts, routes/v1.ts). The shared
// ceiling is for ids nobody vouched for: four made-up ids on a carrier NAT
// address must not 429 the real tenants behind it (review panel 17.11.2026).
// Bounded: cleared whole when full, so a key is at worst re-vouched by its
// next good request; a revoked id keeps only its own bucket.
const vouched = new Set<string>();
const VOUCHED_MAX = 10_000;

export function vouchKey(id: string): void {
  if (vouched.size >= VOUCHED_MAX) vouched.clear();
  vouched.add(id);
}

export function checkCaller(limits: Limit[], bucket: string, now = Date.now()): Verdict {
  const cut = bucket.indexOf("|");
  if (cut === -1 || !KEY_SUFFIX.test(bucket)) return checkAll(limits, bucket, now);
  if (vouched.has(bucket.slice(cut + 1))) return checkAll(limits, bucket, now);
  const ceiling = limits.map((l) => ({ ...l, name: `${l.name}-keys`, max: l.max * CALLER_CEILING }));
  const shared = `${bucket.slice(0, cut)}|keys`;
  for (const limit of ceiling) {
    const verdict = check(limit, shared, now, false);
    if (!verdict.allowed) return verdict;
  }
  const own = checkAll(limits, bucket, now);
  if (!own.allowed) return own;
  for (const limit of ceiling) check(limit, shared, now);
  return own;
}

// For tests, and for nothing else: a limiter that cannot be reset is a limiter
// whose tests depend on each other.
export function reset(): void {
  buckets.clear();
  vouched.clear();
}
