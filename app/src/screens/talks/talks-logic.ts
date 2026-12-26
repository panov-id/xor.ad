import type { InboxChatRow } from "../../../../depth/web-platform/chat/keys.ts";
// w3_inbox's rules, kept out of the screen: offers to talk (the strip on top) and talks (the rows below) from one
// GET /inbox?since page (web Inbox.tsx), what is new since the last look, and the ring — the minutes a talk has
// before an hour of silence ends it (§8.12: «a talk fades after an hour of silence»).
export interface OfferRow {
  kind: "match"; id: string; name: string; age: number;
  waiting_for_you: boolean; arrived_since?: boolean; answered_since?: boolean;
}
export interface TalkRow {
  kind: "chat"; id: string; name: string; age: number; state: "open" | "ended";
  chat_expires_at: number; my_span?: number; opened_since?: boolean; pending_messages?: number; last_activity_at?: number;
}
type Say = (key: string, values?: Record<string, string | number>) => string;
export type Row = OfferRow | TalkRow | { kind: string };

export const SILENCE = 60 * 60;

export function splitInbox(rows: Row[]): { offers: OfferRow[]; talks: TalkRow[] } {
  return {
    offers: rows.filter((r): r is OfferRow => r.kind === "match"),
    talks: rows.filter((r): r is TalkRow => r.kind === "chat"),
  };
}

// The web's marks (Inbox.tsx marksOf): an offer arrived or answered, a talk opened or with lines waiting.
export function isFresh(r: OfferRow | TalkRow): boolean {
  return r.kind === "match" ? Boolean(r.arrived_since || r.answered_since) : Boolean(r.opened_since || (r.pending_messages ?? 0) > 0);
}

// An ended talk has no ring; an open one the whole minutes left (never 0 while it lives), its share of the hour.
export function ringOf(t: TalkRow, now: number): { minutes: number; share: number } | null {
  if (t.state === "ended") return null;
  const left = Math.max(0, Math.min(SILENCE, t.chat_expires_at - now));
  if (left === 0) return null;
  return { minutes: Math.ceil(left / 60), share: left / SILENCE };
}

// The line under a talk's name: lines waiting for me first, then an ended talk, then an open one. Short words, not the
// web's span line (Inbox.tsx «goes out after 1 h of your silence»): the line runs one row under the name, and the
// ring beside it already tells the minutes.
export function lineOf(t: TalkRow, say: Say): string {
  if ((t.pending_messages ?? 0) > 0) return say("web.inbox.waits_you");
  return say(t.state === "ended" ? "app.talks.closed" : "app.talks.open");
}

// ── w3_likes: what I am in on (GET /likes, the node's routes/likes.ts) ──
export interface LikedRow {
  id: string; text: string; mode: string; lang?: string; lat?: number; lon?: number; like_count: number;
  state: "liked" | "matched"; liked_at: number; soon?: boolean; offer?: { discount_value: string };
}

// Metres between two points on the sphere (haversine; the earth's mean radius).
export function metresBetween(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const rad = Math.PI / 180, R = 6_371_000;
  const dLat = (b.lat - a.lat) * rad, dLon = (b.lon - a.lon) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

// A distance as the feed says one (web.feed.m / web.feed.km): metres to the ten under a kilometre (never 0 — a phrase
// next door is 10 m), kilometres with one decimal under ten, whole ones above.
export function distanceWord(m: number): { key: "web.feed.m" | "web.feed.km"; n: number } {
  if (m < 995) return { key: "web.feed.m", n: Math.max(10, Math.round(m / 10) * 10) };
  const km = m / 1000;
  return { key: "web.feed.km", n: km < 9.95 ? Math.round(km * 10) / 10 : Math.round(km) };
}

// Screens 110 and 111: «Eleni, 34 · 350 m». The distance is measured from my stored place to their phrase's published
// place, as the feed tile does (feed-logic.ts tileMetres); without either the line is the name and age alone.
// Owner 06.11.2026: no chosen place, no distance (the fallback point would give a made-up number).
export function matchWho(row: MatchRow, at: { lat: number; lon: number; chosen?: boolean } | null, say: Say): { who: string; far: string } {
  return { who: `${row.name}, ${row.age}`, far: farWord(at, row.phrase.lat, row.phrase.lon, say) };
}
/** The distance words from my place to a published centre (screens 110/111, the likes list); "" with no point or no chosen place. */
export function farWord(at: { lat: number; lon: number; chosen?: boolean } | null, lat: number | undefined, lon: number | undefined, say: Say): string {
  if (!at || at.chosen === false || typeof lat !== "number" || typeof lon !== "number") return "";
  const w = distanceWord(metresBetween(at, { lat, lon }));
  return say(w.key, { n: w.n });
}

// Screen 111's five quick chips (archive kypros-phone.html, owner 06.11): a tap puts ready words into the field and the
// person sends them; the words are the chat's stickers, «Play» the chat's game chip.
export const WAIT_CHIPS = ["wave", "good", "thanks", "coffee", "play"] as const;
export type WaitChip = typeof WAIT_CHIPS[number];
const CHIP_KEY: Record<WaitChip, string> = { wave: "web.sticker.hi", good: "web.sticker.deal", thanks: "web.sticker.thanks", coffee: "web.sticker.coffee", play: "app.chat.quick.game" };
export const chipKey = (c: WaitChip): string => CHIP_KEY[c];
/** The field after a chip: its words alone in an empty field, after a space otherwise. */
export function withChip(line: string, words: string): string {
  const was = line.trimEnd();
  return was ? `${was} ${words}` : words;
}

// The hand on a liked card takes the like back — not once a match came of it (the node answers `spent`), never on a
// private author's offer (web Likes.tsx).
export function canTakeBack(r: LikedRow, spent: boolean): boolean {
  return r.state === "liked" && !r.offer && !spent;
}

// ── w3_match, w3_match-waiting: what a match shows (web useMatch.ts) ──
export interface MatchRow extends OfferRow {
  // lat/lon: their phrase's published place on its radius's grid (inbox.ts), as the feed prints it
  // id: their phrase while it is still in the feed (inbox.ts their_id), for 111's «…»
  phrase: { text: string; mode: string; expires_at?: number; lat?: number; lon?: number; id?: string };
  my_phrase?: { text: string; mode: string; expires_at?: number };
  // I agreed and wait (P10); "gone" since Q9: I agreed and the other said "not now".
  my_consent?: "waiting" | "none" | "gone";
}
export type MatchView = "offer" | "they-agreed" | "declined" | "waiting" | "gone";

// The node's word first (after a reload a match I agreed to waits, W7), then what was done on this screen.
export function matchView(row: MatchRow, here: { agreed: boolean; declined: boolean; gone?: boolean }): MatchView {
  const waiting = here.agreed || row.my_consent === "waiting" || row.my_consent === "gone";
  if (waiting) return (here.gone ?? row.my_consent === "gone") ? "gone" : "waiting";
  if (here.declined) return "declined";
  return row.waiting_for_you ? "they-agreed" : "offer";
}

// A wait's look at the inbox (web useMatch, every 5 s): my yes is gone once the other said "not now" (my_consent
// "gone", Q9); their undo brings it back. A match no longer listed tells nothing new: the last word stands.
export function goneIn(rows: Row[], matchId: string, was: boolean): boolean {
  const mine = rows.find((r): r is MatchRow => r.kind === "match" && (r as MatchRow).id === matchId);
  return mine ? mine.my_consent === "gone" : was;
}

// ── a talk's row into the chat (App.tsx openChat, depth/web-platform/chat/keys.ts InboxChatRow) ──
// The inbox reads the node's whole row; TalkRow above is the few fields the list draws. The chat needs the rest — the
// keys' part (me, key_epoch, the peer's public key) and my span — so a row opens a chat only when the node gave them;
// one without is not passed on half-made (null: its row takes no press).
export function chatRowOf(row: Row): InboxChatRow | null {
  const r = row as Partial<InboxChatRow> & { kind: string };
  const peer = r.peer as Partial<InboxChatRow["peer"]> | undefined;
  const ok = r.kind === "chat" && typeof r.id === "string" && typeof r.me === "string" && typeof r.key_epoch === "number"
    && typeof r.name === "string" && typeof r.age === "number" && (r.state === "open" || r.state === "ended")
    && typeof r.chat_expires_at === "number" && typeof r.my_span === "number"
    && !!peer && typeof peer.identity_id === "string" && typeof peer.identity_public_key === "string" && typeof peer.key_epoch === "number";
  return ok ? (row as InboxChatRow) : null;
}

/** Why the chats list is read: the screen opened, the window came back, or the node's channel said «the list changed».
 *  Only a person's act marks the list as seen; the signal only reads, or «new» would go out with nobody looking
 *  (panel 2026-10-26). */
export type InboxCause = "open" | "focus" | "signal";
export function marksSeen(cause: InboxCause, mark: boolean): boolean { return mark && cause !== "signal"; }

/** The chats list's room as the list needs it (depth/core/client.ts Room). */
export type InboxRoom = { next(timeoutMs?: number): Promise<{ type: string }>; closed: Promise<number>; close(): void };
/** Waits before the next try after a dropped room or a refused ticket; the last one repeats. */
export const INBOX_BACKOFF_MS = [1_000, 2_000, 5_000, 15_000, 30_000];

/** Keeps the chats list's room open (owner 2026-10-26: «Сразу канал узла», instead of a poll every minute): every
 *  `inbox` frame calls `changed`, other frames are passed by (session frames reach this room too, panel 2026-10-26); a
 *  dropped room or a refused ticket is tried again after INBOX_BACKOFF_MS. The first frame of every room is an `inbox`,
 *  so whatever changed while the room was down is read on reconnect. Returns the stop. */
export function listenInbox(open: () => Promise<InboxRoom>, changed: () => void,
  wait: (ms: number) => Promise<unknown> = (ms) => new Promise((r) => setTimeout(r, ms))): () => void {
  let stopped = false;
  let room: InboxRoom | null = null;
  void (async () => {
    for (let attempt = 0; !stopped;) {
      try {
        room = await open();
        if (stopped) { room.close(); return; }
        let gone = false;
        const closed = room.closed.then(() => { gone = true; return null; });
        while (!stopped && !gone) {
          const frame = await Promise.race([room.next(25_000).catch(() => null), closed]);
          if (frame) { attempt = 0; if (frame.type === "inbox") changed(); }
        }
      } catch { /* no ticket: tried again below */ }
      if (stopped) return;
      await wait(INBOX_BACKOFF_MS[Math.min(attempt++, INBOX_BACKOFF_MS.length - 1)]);
    }
  })();
  return () => { stopped = true; room?.close(); };
}

/** The lines that wait for the other's «yes», each with when it was written. The queue keeps the words only and drops the oldest
 *  past its limit, so the times go by the end; a line whose time nobody knows (the page was loaded anew) has none. */
export function timedLines(kept: readonly string[], at: readonly number[] = []): Array<{ text: string; at?: number }> {
  return kept.map((text, i) => ({ text, at: at[at.length - kept.length + i] }));
}
