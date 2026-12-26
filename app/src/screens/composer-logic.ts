// The phrase composer's own small rules (sosed Dusk: w3_composer), apart from React for the unit tests.
import type { Radius } from "@sdk/client.ts";
import type { Mode } from "@platform/phrase.ts";
import type { LostFields } from "./lost-logic";

/** How many live phrases a person holds at most: the node's own number (relay routes/feed.ts:155 «four live phrases
 * already», 409 {live}); GET /limits does not give it, so it stands here until the node says it. */
export const LIVE_PHRASES = 4;

/** The ring under the zone (w3_composer «3/4»): how many more live phrases the node takes now, from one's own live
 * ones (GET /identities/me phrases, as depth/ink/rooms.ts reads them). It is live phrases, not an hour: no hour here. */
export function liveLeft(ownLive: number): { left: number; of: number } {
  return { left: Math.max(0, LIVE_PHRASES - Math.max(0, ownLive)), of: LIVE_PHRASES };
}

/** One's rows that take one of the four: a lost has its own slot. An older node sends no kind. */
export const ownPhrases = (rows: ReadonlyArray<{ kind?: string }> | undefined): number =>
  (rows ?? []).filter((r) => (r.kind ?? "phrase") === "phrase").length;

/** Letters left of the node's limit (GET /limits phrase_length), counted as a person counts them (code points). */
export const lettersLeft = (text: string, limit: number): number => Math.max(0, limit - [...text].length);

/** A phrase goes when it has a letter, fits the limit, and the node takes one more live phrase. */
export const canSay = (text: string, limit: number, left: number): boolean => text.trim() !== "" && [...text].length <= limit && left > 0;

/** What stands typed in the composer. */
export interface Draft { text: string; fields: LostFields; stray: boolean; mode: Mode; zone: Radius }
let kept: Draft | null = null;
/** «Phrase / Lost / Found» seats the composer anew (App.tsx, its key): what was typed goes over to the new one, in memory alone. */
export const keepDraft = (draft: Draft): void => { kept = draft; };
/** The draft handed over; it stays until dropDraft, so a second reading of the same start gives the same. */
export const keptDraft = (): Draft | null => kept;
export const dropDraft = (): void => { kept = null; };
