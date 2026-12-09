// The gates before an identity, as web/src/router.ts has them (same paths, same
// Gate names, same history entries), cut to the screens this shell has so far.
// No router library: the shell is one switch over `Screen` (shell/App.tsx).
// Entries the web has and this shell has not yet (chat, tables ...) are
// added with their screens. "feed" is where a registration or an unlock lands (a seat, not a gate: a reload on
// it asks the PIN when the device keeps an identity, and opens the splash when it keeps none, as the web does).
import type { Record_ } from "@sdk/enroll.ts";
import type { MatchRow } from "./screens/talks/talks-logic";
// The path, not @sdk: node:test (run-app-unit-tests.sh) has no aliases.
import { codeOfPath } from "../../depth/core/offer_exit.ts";
import { decoded } from "./shell/deep-path.ts";
import type { Radius } from "@sdk/client.ts";
import { shownRadius } from "./screens/feed-logic.ts";
import type { InboxChatRow } from "@platform/chat/keys.ts";

export type Screen =
  | { at: "loading" }
  | { at: "splash" }
  | { at: "register" }
  | { at: "restore" }
  | { at: "arrival" }
  | { at: "unlock"; record: Record_ }
  | { at: "feed" }
  | { at: "departure" }
  | { at: "away"; until: number }
  | { at: "me" }
  | { at: "inbox" }
  | { at: "likes" }
  | { at: "match"; row: MatchRow }
  | { at: "tables" }
  | { at: "new-table"; game?: string }
  | { at: "table"; id: string }
  | { at: "offer"; code: string }
  // the place as its own screen: the first entry with no place (GOALS: a step before the feed, not Rome in silence),
  // and a place QR opened (`/location#p=…&s=…`, start = the QR's point and step)
  | { at: "place"; start?: { lat: number; lon: number; s: number } }
  // «How it works» (sheets wizard-1…4, NEWDESIGN_PLAN §7 step 6): once, after a fresh registration, before the place
  | { at: "intro" }
  // A chat travels in history.state only (web router.ts): the row is a structured copy, never in the address.
  | { at: "chat"; row: InboxChatRow; draft?: string }
  // The phrase for the feed (web /write), with the feed's circle it opened from.
  | { at: "composer"; radius: Radius; lost?: boolean }
  | { at: "flyer"; id: string; text: string }
  | { at: "lost-page"; id: string }
  | { at: "spot-link"; code: string }
  | { at: "spot-gone" }
  | { at: "spot"; id: string }
  | { at: "spot-mine"; id: string }
  | { at: "spot-pin"; id: string }
  | { at: "spot-live"; id: string }
  | { at: "spot-new" }
  | { at: "spot-poster"; code: string; name: string; closed: boolean };

type At = Screen["at"];

export const ROUTES: Record<At, string> = {
  loading: "/",
  splash: "/",
  register: "/register",
  restore: "/restore",
  arrival: "/arrival",
  unlock: "/unlock",
  feed: "/feed",
  departure: "/move",
  away: "/away",
  me: "/me",
  inbox: "/inbox",
  likes: "/likes",
  match: "/match",
  tables: "/tables",
  "new-table": "/tables/new",
  table: "/table",
  offer: "/o",
  place: "/place",
  intro: "/intro",
  chat: "/chat",
  composer: "/write",
  flyer: "/flyer",
  "lost-page": "/l",
  "spot-link": "/s",
  "spot-gone": "/",
  "spot": "/spot",
  "spot-mine": "/spots/mine",
  "spot-pin": "/spots/pin",
  "spot-live": "/spots/live",
  "spot-new": "/spots/new",
  "spot-poster": "/spots/poster",
};
/** newdesign4 65: the composer of a lost notice, a depth of «write» */
export const LOST_PATH = `${ROUTES.composer}/lost`;

// A path names a gate (reload, Back, a typed address); anything else is not one.
export type Gate = "splash" | "register" | "restore" | "unlock" | "arrival";
const GATES: Record<string, Gate> = { "/": "splash", "/register": "register", "/restore": "restore", "/unlock": "unlock", "/arrival": "arrival" };

export function gateOf(path: string): Gate | null {
  return GATES[path.replace(/\/+$/, "") || "/"] ?? null;
}

export const pathOf = (s: Screen): string =>
  s.at === "offer" ? `/o/${s.code}` : s.at === "lost-page" ? `/l/${encodeURIComponent(s.id)}` : s.at === "spot-link" ? `/s/${encodeURIComponent(s.code)}` : s.at === "spot" ? `/spot/${encodeURIComponent(s.id)}` : s.at === "spot-mine" ? `/spots/mine/${encodeURIComponent(s.id)}` : s.at === "spot-pin" ? `/spots/pin/${encodeURIComponent(s.id)}` : s.at === "spot-live" ? `/spots/live/${encodeURIComponent(s.id)}` : s.at === "composer" && s.lost ? LOST_PATH : s.at === "table" ? `${ROUTES.table}/${encodeURIComponent(s.id)}` : ROUTES[s.at];

/** A path is the screen's own when it is its address or a place in its depth (shell/deep.ts: `/me/theme`). */
export const ownsPath = (path: string, s: Screen): boolean => {
  const p = path.replace(/\/+$/, "") || "/";
  const own = pathOf(s);
  return p === own || (own !== "/" && p.startsWith(own + "/") && !(s.at === "tables" && p.startsWith(ROUTES["new-table"])));
};

/** Where a seat lands (App.tsx seat): an unused place QR opens the place at its point; a fresh registration «how it
 * works» (then the place); else, with no place chosen on
 * this device, the place screen first (GOALS: a step before the feed, not Rome in silence); else the feed. */
export const landing = (qr: { lat: number; lon: number; s: number } | null, chosen: boolean, fresh = false): Screen =>
  qr ? { at: "place", start: qr } : fresh ? { at: "intro" } : chosen ? { at: "feed" } : { at: "place" };

/** A seat's own address (an identity on the page): /move is the departure, /me is Me, /away the away screen, /inbox, /likes,
 * /match the talks, /tables the tables, /tables/new the wizard, /table a table, /chat the chat its entry carries, /write the composer;
 * anything else is the feed. */
export const seatScreen = (path: string, state?: { until?: number; game?: string; row?: MatchRow | InboxChatRow; id?: string; radius?: Radius; text?: string; draft?: string } | null): Screen => {
  const p = path.replace(/\/+$/, "");
  const offer = codeOfPath(p);
  if (offer) return { at: "offer", code: offer };
  if (p === ROUTES.departure) return { at: "departure" };
  if (p === ROUTES.me || p.startsWith(ROUTES.me + "/")) return { at: "me" };
  if (p === ROUTES.place) return { at: "place" };
  if (p === ROUTES.inbox) return { at: "inbox" };
  if (p === ROUTES.likes) return { at: "likes" };
  // A match rides in its history entry, as the web's (web/src/router.ts): without it (a typed /match) the inbox.
  if (p === ROUTES.match) return state?.row?.kind === "match" ? { at: "match", row: state.row as MatchRow } : { at: "inbox" };
  if (p === ROUTES["new-table"] || p.startsWith(ROUTES["new-table"] + "/")) return typeof state?.game === "string" ? { at: "new-table", game: state.game } : { at: "new-table" };
  // A table rides in its history entry (its id), as the web's: without one (a typed /table) the list.
  // the list's own places only (screens/tables/Tables.tsx TABLES_TABS); an unknown tail is not a seat's address
  if (p === ROUTES.tables || p === ROUTES.tables + "/mine") return { at: "tables" };
  // a table's address carries its id (`/table/<id>`, owner 07.11.2026), so a reload reopens it
  // a spot's address carries its id (`/spot/<id>`), so a reload reopens it; the node still says 404 to a non-member
  if (p.startsWith(ROUTES["spot-live"] + "/")) { const id = decoded(p.slice(ROUTES["spot-live"].length + 1)); return id ? { at: "spot-live", id } : { at: "feed" }; }
  if (p.startsWith(ROUTES["spot-pin"] + "/")) { const id = decoded(p.slice(ROUTES["spot-pin"].length + 1)); return id ? { at: "spot-pin", id } : { at: "feed" }; }
  if (p.startsWith(ROUTES["spot-mine"] + "/")) { const id = decoded(p.slice(ROUTES["spot-mine"].length + 1)); return id ? { at: "spot-mine", id } : { at: "feed" }; }
  if (p.startsWith(ROUTES.spot + "/")) { const id = decoded(p.slice(ROUTES.spot.length + 1)); return id ? { at: "spot", id } : { at: "feed" }; }
  if (p.startsWith(ROUTES.table + "/")) { const id = decoded(p.slice(ROUTES.table.length + 1)); return id ? { at: "table", id } : { at: "tables" }; }
  if (p === ROUTES.table) return typeof state?.id === "string" && state.id ? { at: "table", id: state.id } : { at: "tables" };
  // A chat's entry without its row (a typed /chat, a reload: the row is not kept on the disk) is the feed.
  if (p === ROUTES.chat && state?.row?.kind === "chat") return typeof state.draft === "string" && state.draft ? { at: "chat", row: state.row as InboxChatRow, draft: state.draft } : { at: "chat", row: state.row as InboxChatRow };
  if (p === ROUTES.composer) return { at: "composer", radius: shownRadius(state?.radius) };
  if (p === LOST_PATH) return { at: "composer", radius: shownRadius(state?.radius), lost: true };
  // newdesign4 68: the flyer rides in its history entry (the notice's id and words); a typed /flyer is the feed
  // newdesign4 71/72: a new spot's form, then its poster; the poster rides in its history entry (code, name, closed)
  if (p === ROUTES["spot-new"]) return { at: "spot-new" };
  if (p === ROUTES["spot-poster"]) { const sp = state as { code?: unknown; name?: unknown; closed?: unknown } | null | undefined;
    return typeof sp?.code === "string" && typeof sp.name === "string" ? { at: "spot-poster", code: sp.code, name: sp.name, closed: sp.closed === true } : { at: "spot-new" }; }
  if (p === ROUTES.flyer && typeof state?.id === "string" && state.id && typeof state.text === "string") return { at: "flyer", id: state.id, text: state.text };
  // The away screen's until rides in its history entry (App.tsx awayCheck); a lapsed one is the feed.
  if (p === ROUTES.away && typeof state?.until === "number" && state.until > Date.now() / 1000) return { at: "away", until: state.until };
  return { at: "feed" };
};

/**
 * The gate's screen for a path (web App.tsx gateScreen): /restore is always itself (the unlock offers it);
 * a device that keeps an identity (`record`) opens the PIN on any other path, and one does not register over it;
 * with none, /register and /arrival are themselves and anything else is the splash.
 */
export function gateScreen(path: string, record: Record_ | null = null): Screen {
  const g = gateOf(path);
  if (g === "restore") return { at: "restore" };
  if (record) return { at: "unlock", record };
  if (g === "register" || g === "arrival") return { at: g };
  return { at: "splash" };
}

/** The screens that open as a layer over the previous one (shell/layers.tsx ScreenLayer): chat, «write», a match. */
export const layerOf = (path: string): "chat" | "composer" | "match" | null => {
  const p = path.replace(/\/+$/, "");
  return p === ROUTES.chat ? "chat" : p === ROUTES.composer || p === LOST_PATH ? "composer" : p === ROUTES.match ? "match" : null;
};
