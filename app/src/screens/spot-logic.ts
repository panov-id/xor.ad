// Spots (newdesign4 71–78) apart from React for the unit tests.
export type PosterSize = "a4" | "a3" | "sticker";

/** A poster's QR leads to the spot's public preview on the node (relay/node/src/routes/spots.ts GET /s/:code), the paper code in the clear. */
export const posterLink = (origin: string, code: string): string => `${origin.replace(/\/+$/, "")}/s/${encodeURIComponent(code)}`;

/** The printed width in CSS px (96 per inch): A4 210 mm, A3 297 mm, a 10 cm sticker. */
export const POSTER_PX: Record<PosterSize, number> = { a4: 794, a3: 1123, sticker: 378 };
/** The poster sheet's width on screen per drawing (SpotPoster.tsx gives it to the sheet, print-parts.tsx Paper). */
export const SHEET_PX = { phone: 300, tablet: 520, laptop: 480 } as const;
/** The print zoom that takes the sheet drawn at `wide` to the picked size. */
export const posterZoom = (size: PosterSize, wide: keyof typeof SHEET_PX): number => Math.round(POSTER_PX[size] / SHEET_PX[wide] * 1000) / 1000;

// 76 and the spot's own link `/s/<code>` (relay/node/src/routes/spots.ts GET /s/:code): no seat, no signature. The node answers
// {state:"live",name,ends_at} or {state:"gone"} for a code unknown, rotated, closed, ended or junk; no spot id goes out.
// A paper code is 10 letters, a live one `L-<spot id>-<window>-<mac>` (lib/spot_code.ts); anything else is not a spot's link.
export const SPOT_CODE = /^(?:[A-Za-z0-9]{10}|L-[0-9a-fA-F-]{36}-\d{1,12}-[A-Za-z0-9_-]{8,64})$/;
export function spotCodeOfPath(path: string): string | null {
  const m = /^\/s\/([^/?#]+)\/?$/.exec(path);
  let code = "";
  try { code = m ? decodeURIComponent(m[1]) : ""; } catch { return null; }
  return SPOT_CODE.test(code) ? code : null;
}
export type SpotLink = { state: "live"; name: string; endsAt: number } | { state: "gone" } | { state: "failed" };
export function spotLinkOf(status: number, body: unknown): SpotLink {
  if (status === 404) return { state: "gone" };
  if (status !== 200 || !body || typeof body !== "object") return { state: "failed" };
  const b = body as { state?: unknown; name?: unknown; ends_at?: unknown };
  if (b.state === "gone") return { state: "gone" };
  if (b.state === "live" && typeof b.name === "string" && Number.isFinite(b.ends_at)) return { state: "live", name: b.name, endsAt: b.ends_at as number };
  return { state: "failed" };
}
export async function readSpotLink(base: string, code: string, fetcher: typeof fetch = fetch): Promise<SpotLink> {
  const r = await fetcher(`${base.replace(/\/+$/, "")}/s/${encodeURIComponent(code)}`, { headers: { accept: "application/json" }, cache: "no-store" });
  let body: unknown = null;
  try { body = await r.json(); } catch { /* no JSON: the status says it */ }
  return spotLinkOf(r.status, body);
}

// 71 `spot-new`: the organiser's form. The node's fields (POST /spots): name ≤60 graphemes, closed, hours 1..24 (owner 09.11), cap 50|300|none.
// Kind (live or paper) is the organiser's choice of what to show at the door; the node makes both codes for every spot.
export type SpotKind = "live" | "paper";
export type SpotTerm = "h2" | "h6" | "h12" | "h24";
export const SPOT_HOURS: Record<SpotTerm, number> = { h2: 2, h6: 6, h12: 12, h24: 24 };
export type SpotCap = "c50" | "c300" | "none";
export const SPOT_NAME_MAX = 60;
export type SpotForm = { name: string; closed: boolean; kind: SpotKind; term: SpotTerm; cap: SpotCap };
// The archive's lit chips: live, the first hours chip, 300; closed on.
export const SPOT_FORM_START: SpotForm = { name: "", closed: true, kind: "live", term: "h2", cap: "c300" };
const graphemes = (s: string) => [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(s)].length;
export const canMakeSpot = (f: SpotForm) => f.name.trim().length > 0 && graphemes(f.name.trim()) <= SPOT_NAME_MAX;
export function spotBody(f: SpotForm): { name: string; closed: boolean; hours: number; cap?: 50 | 300 } {
  const body: { name: string; closed: boolean; hours: number; cap?: 50 | 300 } = { name: f.name.trim(), closed: f.closed, hours: SPOT_HOURS[f.term] };
  if (f.cap !== "none") body.cap = f.cap === "c50" ? 50 : 300;
  return body;
}

/** The node's live code answer is usable: a code and a finite end (relay/node/src/lib/spot_code.ts liveCode). */
export function liveCodeOk(b: unknown): b is { code: string; expires_at: number } {
  const x = b as { code?: unknown; expires_at?: unknown } | null;
  return !!x && typeof x.code === "string" && x.code !== "" && typeof x.expires_at === "number" && Number.isFinite(x.expires_at);
}

/** A useful line of the pinned message: the word before its colon («Times: 19:00») and the rest; a line with no such word is all body. */
export function pinnedParts(line: string): { head: string; body: string } {
  const m = /^\s*([^:]{1,24}):\s+(\S[\s\S]*)$/.exec(line);
  return m ? { head: m[1].trim(), body: m[2].trim() } : { head: "", body: line.trim() };
}

// The phrase into a spot (SpotWrite.tsx; POST /spots/:id/messages, relay/node/src/routes/spots.ts).
/** The field holds one line: the node refuses a break, so it becomes a space. */
export const spotLine = (text: string): string => text.replace(/[\r\n]+/g, " ");
/** A phrase goes when it has a letter and fits the limit, counted in code points as the composer counts. */
export const canSaySpot = (text: string, limit: number): boolean => text.trim() !== "" && [...text].length <= limit;

/** What the node's answer means. `key`: the dictionary's words of a refusal; `words`: the text itself is refused, so it is not sent again as it is. */
export type SpotSaid =
  | { state: "sent"; line: { id: string; text: string; created_at: number; mine: boolean } }
  | { state: "gone" }
  | { state: "refused"; key: string; words: boolean };

export function spotSaid(status: number, body: unknown): SpotSaid {
  const b = body as { id?: unknown; text?: unknown; created_at?: unknown; error?: { offer?: unknown } } | null;
  if (status === 404) return { state: "gone" };
  if (status === 200 && typeof b?.id === "string" && typeof b.text === "string" && typeof b.created_at === "number") {
    return { state: "sent", line: { id: b.id, text: b.text, created_at: b.created_at, mine: true } };
  }
  // a link or a phone comes with offer: true; the spot's sheet makes no offer. Its own word: web.offer.plain is in RU and EN alone
  if (status === 422 && b?.error?.offer === true) return { state: "refused", key: "rw.spots.no_links", words: true };
  // the same 422 stands for words the moderator refused and for a moderator that could not read them (relay lib/moderator.ts judge): it may go again
  if (status === 422) return { state: "refused", key: "rw.spots.not_taken", words: false };
  if (status === 400) return { state: "refused", key: "rw.spots.bad_text", words: true };
  if (status === 429) return { state: "refused", key: "rw.spots.too_often", words: false };
  return { state: "refused", key: "rw.spots.send_failed", words: false };
}

/** How a send ended, with the words of a refusal as the person reads them. */
export type SpotEnd = Extract<SpotSaid, { state: "sent" }> | { state: "gone"; why: string } | { state: "refused"; why: string; words: boolean };
type SpotOver = Exclude<SpotEnd, { state: "refused" }>;
/** An answer that never comes is an error after `ms`: twice what the node gives its moderator (MODERATOR_TIMEOUT_MS, 20 s). */
export function inTime<T>(answer: Promise<T>, ms = 40_000): Promise<T> {
  let t: ReturnType<typeof setTimeout>;
  return Promise.race([answer, new Promise<never>((_, no) => { t = setTimeout(() => no(new Error("the node did not answer in time")), ms); })]).finally(() => clearTimeout(t));
}
export type SpotDraft = { readonly text: string; readonly busy: boolean; readonly refused: { why: string; words: boolean } | null };
const NOTHING: SpotDraft = { text: "", busy: false, refused: null };

/** What is written into each spot and not yet said (T-095): the seat's memory, never on disk, as the talks' held lines. The send lives here and not in
 * the sheet, so its answer is kept when the sheet is closed or the screen is left; one send at a time for a spot. */
export class SpotDrafts {
  #kept = new Map<string, SpotDraft>();
  #views = new Set<() => void>();
  #ends = new Set<{ id: string; f: (end: SpotOver) => void }>();
  #unsent: { id: string; why: string }[] = [];   // one a spot, the latest at the end
  of = (id: string): SpotDraft => this.#kept.get(id) ?? NOTHING;
  watch = (f: () => void): (() => void) => { this.#views.add(f); return () => { this.#views.delete(f); }; };
  /** `f` hears a phrase sent into the spot, or the spot being over, while it listens; nobody listening, the feed's next load says it. */
  onEnd(id: string, f: (end: SpotOver) => void): () => void {
    const one = { id, f };
    this.#ends.add(one);
    return () => { this.#ends.delete(one); };
  }
  /** The last refusal, until its words are changed, go again or are put away: a guest has no other way back into the spot, so the shell shows it anywhere. */
  unsent = (): { id: string; why: string } | null => this.#unsent.at(-1) ?? null;
  putAway(): void { this.#unsent.pop(); this.#say(); }
  /** The spot is over: what was meant for it has nowhere to go. */
  drop(id: string): void { this.#put(id, NOTHING); }
  /** An edit takes the reason away; words under way are not changed. */
  type(id: string, text: string): void { if (!this.of(id).busy) this.#put(id, { ...NOTHING, text }); }
  async send(id: string, post: (text: string) => Promise<SpotEnd>): Promise<void> {
    const { text, busy } = this.of(id);
    if (busy) return;
    const going: SpotDraft = { text, busy: true, refused: null };
    this.#put(id, going);
    const end = await post(text.trim());
    if (this.#kept.get(id) !== going) return;   // dropped meanwhile: the spot is over and has said so
    const there = [...this.#ends].filter((one) => one.id === id);
    // the spot was over with nobody on its screen: not sent either, and the way back shows that it is over
    if (end.state === "refused" || (end.state === "gone" && there.length === 0)) {
      return this.#put(id, { text, busy: false, refused: { why: end.why, words: end.state === "refused" && end.words } });
    }
    this.#put(id, NOTHING);
    for (const one of there) one.f(end);
  }
  #put(id: string, draft: SpotDraft): void {
    if (draft === NOTHING) this.#kept.delete(id); else this.#kept.set(id, draft);
    this.#unsent = this.#unsent.filter((one) => one.id !== id);
    if (draft.refused) this.#unsent.push({ id, why: draft.refused.why });
    this.#say();
  }
  #say(): void { for (const f of [...this.#views]) f(); }
}
