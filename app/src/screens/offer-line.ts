// T-005.2.3: one reading of the node's refusal of a link or a phone (offer: true, relay lib/moderator.ts offerOf) for every place
// where a person writes. The key is the words by the ads flag (the same choice as depth/web-platform/phrase.ts); the caller says
// it through say() and draws <OfferRefusal ads={ADS_ON} /> beside it.
export type OfferKey = "web.offer.suggested" | "web.offer.plain";

export function offerKey(answer: { body?: unknown } | null | undefined, ads: boolean): OfferKey | null {
  const error = (answer?.body as { error?: { offer?: unknown } } | null | undefined)?.error;
  if (error?.offer !== true) return null;
  return ads ? "web.offer.suggested" : "web.offer.plain";
}

/** A refusal with an offer thrown out of a callback that only lets an exception through (SpotNew's create). */
export class OfferRefused extends Error {
  readonly key: OfferKey;
  constructor(key: OfferKey) { super(key); this.key = key; }
}
