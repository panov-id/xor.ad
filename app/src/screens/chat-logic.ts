// The conversation screen's own small rules (sosed Dusk: w3_chat, w3_chat-over, w3_chat-game), apart from the session
// (depth/web-platform/chat/chat_state.ts) and from React, so the unit tests take them as they are.
import type { ChatView, Line } from "../../../depth/web-platform/chat/chat_state.ts";
import type { Span } from "../../../depth/web-platform/chat/span.ts";
import { STICKER_IDS } from "../../../depth/core/sticker.ts";

/** A line's time, the person's clock: hours and minutes as their language writes them (w3_chat: «21:01»). */
/** limits.tsv chat.message.length: the field keeps 256 characters, whole ones: a surrogate pair is never cut. */
export const CHAT_LINE_MAX = 256;
export const clipLine = (text: string): string => {
  const chars = Array.from(text);
  return chars.length > CHAT_LINE_MAX ? chars.slice(0, CHAT_LINE_MAX).join("") : text;
};

export function clockOf(atSeconds: number, lang: string, timeZone?: string): string {
  return new Intl.DateTimeFormat(lang, { hour: "2-digit", minute: "2-digit", hour12: false, timeZone }).format(new Date(atSeconds * 1000));
}

/** The words under the name: ended, or the fade after the span's minutes of silence (w3_chat «Fades after 38 min
 * of silence»: the minutes left until one's own end, at least one while it runs). */
export function headerLine(view: Pick<ChatView, "over" | "endsAt">, nowSeconds: number): { key: string; values?: Record<string, number> } {
  if (view.over) return { key: "app.chat.ended" };
  const left = Math.max(0, view.endsAt - nowSeconds);
  return { key: "app.chat.fades", values: { m: Math.max(1, Math.ceil(left / 60)) } };
}

/** The ring at the right of the header: the minutes left (its number) and how much of the span is left (its arc). */
export function ringOf(endsAt: number, spanMinutes: number, nowSeconds: number): { minutes: number; left: number } {
  const seconds = Math.max(0, endsAt - nowSeconds);
  return { minutes: Math.ceil(seconds / 60), left: Math.min(1, seconds / (spanMinutes * 60)) };
}

/** The chips over the field (w3_chat: «Hi!», «Coffee?», «Deal», then the game): three stickers of the set
 * (depth/core/sticker.ts) and the game's own chip. */
export const QUICK_STICKERS = ["hi", "coffee", "deal"] as const;

/** Screen 114 `chat-stickers`: the sheet's grid is the node's set (owner 13.10: eight stickers, depth/core/sticker.ts STICKER_IDS), not the
 * archive's twelve (BRIEF_REWORK 13.11); each is drawn with the icon the table's sheet (101) gives it. */
const SHEET_ICON: Record<string, string> = { hi: "wave", thanks: "thanks", deal: "deal", wow: "wow", coffee: "coffee", move: "move", again: "rematch", giveup: "giveup" };
export const STICKER_SHEET: ReadonlyArray<{ id: string; icon: string }> = STICKER_IDS.map((id) => ({ id, icon: SHEET_ICON[id] ?? "good" }));

/** The span as the row shows it: minutes under an hour, hours from there (w3_chat-more «1 h»). */
export const spanWord = (span: Span): { key: string; values: { n: number } } =>
  span < 60 ? { key: "app.chat.span_min", values: { n: span } } : { key: "app.chat.span_h", values: { n: Math.round(span / 60) } };

/** What the list draws: their lines and the system's on the left, mine on the right, an extra like as a card. */
export type Bubble = { line: Line; side: "theirs" | "mine" | "middle" };
export const bubblesOf = (lines: Line[]): Bubble[] =>
  lines.map((line) => ({ line, side: line.extra || line.system ? "middle" : line.mine ? "mine" : "theirs" }));

/** MOTION.md 02: the lines that stood when the talk first showed any pop in turn (their place in that batch is the stagger
 * step); a line that comes later pops at once. `first` is how many lines that first batch had (null: none yet). */
export const popStep = (at: number, first: number | null): number => (first !== null && at < first ? at : 0);

/** The id of a table a line points to: a link `<origin>/table/<id>` of this same origin; null for anything else. */
export function tableIdOf(line: string, origin: string): string | null {
  for (const raw of line.split(/\s+/)) {
    // a stop, a bracket or a quote around the link is the sentence's, not the id's
    const word = raw.replace(/^[(«"'\[]+/, "").replace(/[.,;:!?)»"'\]]+$/, "");
    let u: URL;
    try { u = new URL(word); } catch { continue; }
    if (u.origin !== origin.replace(/\/+$/, "")) continue;
    const m = /^\/table\/([^/]+)\/?$/.exec(u.pathname);
    if (!m) continue;
    try { return decodeURIComponent(m[1]); } catch { continue; }
  }
  return null;
}
