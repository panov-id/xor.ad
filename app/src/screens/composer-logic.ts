// The phrase composer's own small rules (sosed Dusk: w3_composer), apart from React for the unit tests.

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

/** A venue's live offer as the feed gives it (relay/node/src/routes/feed.ts venueOffers: kind "offer"). */
export type NearOffer = { id: string; text: string; offer?: { discount_value: string; conditions?: string | null; venue_name?: string } };

/** newdesign4 61: the two offers the composer shows, the picked one first, then the feed's next; only venues' offers. */
export function nearOffers<T extends NearOffer & { kind?: string }>(rows: ReadonlyArray<T>, picked: string): T[] {
  const offers = rows.filter((r) => r.kind === "offer" && r.offer);
  const first = offers.find((r) => r.id === picked);
  return [...(first ? [first] : []), ...offers.filter((r) => r.id !== picked)].slice(0, 2);
}

/** The chip on the phrase: «−15% · Kalinda», the discount and the venue (61's «−15% for two · Kalinda»). */
export const offerChip = (o: NearOffer): string => [o.offer?.discount_value, o.offer?.venue_name].filter(Boolean).join(" · ");

/** What the phrase carries to the node: the node keeps no link to a venue's offer, so its discount and its venue (and the
 * venue's conditions) go into the phrase's own discount_value and conditions, as a neighbour's offer is kept. */
export function offerFields(o: NearOffer): { discount_value: string; conditions?: string } {
  const where = [o.offer?.venue_name, o.offer?.conditions].filter((s): s is string => !!s && s.trim() !== "").join(" · ");
  return { discount_value: o.offer?.discount_value ?? "", ...(where ? { conditions: where } : {}) };
}
