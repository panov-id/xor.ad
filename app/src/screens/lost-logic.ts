// newdesign4 65 `lost-compose`: a lost notice is one text on the node (kind "lost", relay/node/src/routes/feed.ts); the archive's
// three rows (who, signs, last seen) are joined into it here, apart from React for the unit tests.

export type LostFields = { who: string; signs: string; seen: string };
export const LOST_KEYS = ["who", "signs", "seen"] as const;

/** «Grey cat, Mitsos. Shy, white paw. Last seen: Molos, near the kiosk» — empty rows left out, each row's own end kept. */
export function lostText(f: LostFields, seenWord: string): string {
  const end = (s: string) => (/[.!?…]$/.test(s) ? s : `${s}.`);
  const who = f.who.trim(), signs = f.signs.trim(), seen = f.seen.trim();
  return [who && end(who), signs && end(signs), seen && `${seenWord}: ${seen}`].filter(Boolean).join(" ");
}

/** «who» is the one row a notice cannot go without; the whole text within the node's limit. */
export const canPostLost = (f: LostFields, seenWord: string, limit: number): boolean =>
  f.who.trim() !== "" && [...lostText(f, seenWord)].length <= limit;

/** One mark of GET /feed/:id/seen (relay/node/src/routes/lost.ts): the author reads where too; a neighbour only that it is, and when. */
export type SeenMark = { id: string; where?: string; point?: { lat: number; lon: number }; when: "now" | "15m" | "1h" | "earlier"; created_at: number; dim: boolean };

const isPoint = (p: unknown): p is { lat: number; lon: number } => {
  const q = p as { lat?: unknown; lon?: unknown } | null;
  return typeof q?.lat === "number" && typeof q.lon === "number" && Math.abs(q.lat) <= 90 && Math.abs(q.lon) <= 180;
};

/** The marks the node answered, kept only when each has the shape above: anything else is dropped, never drawn. */
export function seenMarksOf(body: unknown): { mine: boolean; marks: SeenMark[] } {
  const b = body as { mine?: unknown; items?: unknown } | null;
  const items = Array.isArray(b?.items) ? b.items : [];
  const marks = items.filter((m): m is SeenMark => typeof m?.id === "string" && ["now", "15m", "1h", "earlier"].includes(m?.when)
    && typeof m?.created_at === "number" && (m.where == null || typeof m.where === "string") && (m.point == null || isPoint(m.point)))
    .map((m) => { const { where, point, ...rest } = m; return { ...rest, ...(where != null ? { where } : {}), ...(point != null ? { point } : {}) }; });
  return { mine: b?.mine === true, marks };
}

// 67: the node's four steps of «when» and the mark it takes (relay/node/src/routes/lost.ts readMark): where trimmed, 1..140 characters.
export const SEEN_WHEN = ["now", "15m", "1h", "earlier"] as const;
export type SeenWhen = typeof SEEN_WHEN[number];
export type SeenMarkOut = { where?: string; point?: { lat: number; lon: number }; when: SeenWhen };
/** The mark to send: where (optional when a point is set) and/or the hand-set point; neither, or a bad one, is null (the node says 400). */
export function seenMarkOf(where: string, when: SeenWhen, point?: { lat: number; lon: number } | null): SeenMarkOut | null {
  const w = where.replace(/\s+/g, " ").trim();
  const n = [...new Intl.Segmenter().segment(w)].length;
  if (n > 140 || (point != null && !isPoint(point)) || (n === 0 && point == null)) return null;
  return { ...(n ? { where: w } : {}), ...(point ? { point } : {}), when };
}

// What the node's answer to a mark (POST /feed/:id/seen) or a complaint (POST /feed/:id/complaints) means for the person
// (relay/node/src/routes/lost.ts): a mark is 200; 409 is one's own notice or the per-person limit; 422 is the moderator's
// refusal with its reason, said as is; 429 too many this hour; anything else a plain failure. A complaint is taken with 202.
export type SeenOutcome = { ok: true } | { ok: false; key: string; reason?: string };
export function seenOutcome(status: number, body: unknown): SeenOutcome {
  if (status === 200) return { ok: true };
  // a refusal is { error: { code, message } } (relay/node/src/lib/identity_guard.ts refuse)
  const e = body && typeof body === "object" ? (body as { error?: unknown }).error : undefined;
  const m = e && typeof e === "object" ? (e as { message?: unknown }).message : undefined;
  const reason = typeof m === "string" && m.trim() ? m.trim() : undefined;
  if (status === 422) return reason ? { ok: false, key: "app.lost.seen_refused", reason } : { ok: false, key: "app.lost.seen_failed" };
  if (status === 409) return { ok: false, key: "app.lost.seen_limit" };
  if (status === 429) return { ok: false, key: "app.lost.seen_too_many" };
  return { ok: false, key: "app.lost.seen_failed" };
}
export const complaintTaken = (status: number): boolean => status === 202 || status === 200;

// 69: a lost notice's own page, for whoever scanned its flyer (relay/node/src/routes/lost.ts GET /l/:id, POST /l/:id/seen): no seat,
// no signature. The id is the node's (a uuid); the page tells live (its text and how many marks), found, or gone, and nothing else.
export const LOST_ID = /^[0-9a-fA-F-]{36}$/;
export function lostIdOfPath(path: string): string | null {
  const m = /^\/l\/([^/?#]+)\/?$/.exec(path);
  let id = "";
  try { id = m ? decodeURIComponent(m[1]) : ""; } catch { return null; } // a bad escape must not hang the boot (review-panel 09.11)
  return LOST_ID.test(id) ? id : null;
}
export type LostPage = { state: "live"; text: string; marks: number } | { state: "found" } | { state: "gone" } | { state: "failed" };
export function lostPageOf(status: number, body: unknown): LostPage {
  if (status === 404) return { state: "gone" };
  if (status !== 200 || !body || typeof body !== "object") return { state: "failed" };
  const b = body as { state?: unknown; text?: unknown; marks?: unknown };
  if (b.state === "found") return { state: "found" };
  if (b.state === "gone") return { state: "gone" };
  if (b.state === "live" && typeof b.text === "string") return { state: "live", text: b.text, marks: typeof b.marks === "number" && b.marks >= 0 ? Math.floor(b.marks) : 0 };
  return { state: "failed" };
}
export type Answered = { status: number; body: unknown };
async function answered(r: Response): Promise<Answered> {
  let body: unknown = null;
  try { body = await r.json(); } catch { /* no JSON: the status says it */ }
  return { status: r.status, body };
}
export const readLostPage = (base: string, id: string, fetcher: typeof fetch = fetch): Promise<Answered> =>
  fetcher(`${base.replace(/\/+$/, "")}/l/${encodeURIComponent(id)}`, { headers: { accept: "application/json" } }).then(answered);
export const markAnonymously = (base: string, id: string, mark: SeenMarkOut, fetcher: typeof fetch = fetch): Promise<Answered> =>
  fetcher(`${base.replace(/\/+$/, "")}/l/${encodeURIComponent(id)}/seen`, { method: "POST", headers: { "content-type": "application/json", accept: "application/json" }, body: JSON.stringify(mark) }).then(answered);
