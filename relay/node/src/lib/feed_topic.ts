// The topic of a phrase (T-043; owner decision 29.11): one of a closed list of
// three, set by the node's model from the text — the author does not choose it,
// and no list of words stands in for the model. Anything else is no topic (null).

export const TOPICS = ["neighbours", "activities", "things"] as const;
export type Topic = typeof TOPICS[number];

// What the model said, as a topic of the list or null ("none", an unknown word,
// a missing or a non-string value).
export function parseTopic(value: unknown): Topic | null {
  if (typeof value !== "string") return null;
  const t = value.trim().toLowerCase();
  return (TOPICS as readonly string[]).includes(t) ? t as Topic : null;
}

// GET /feed?topic=: no parameter is no filter (null); a topic of the list filters; anything else —
// an unknown word, an empty value, another case — throws, and the route answers 400. Not ignored:
// a viewer asking for "cats" and getting everything would take the whole feed for a topic.
export function readTopic(url: URL): Topic | null {
  const raw = url.searchParams.get("topic");
  if (raw === null) return null;
  if ((TOPICS as readonly string[]).includes(raw)) return raw as Topic;
  throw new Error(`topic must be one of ${TOPICS.join(", ")}`);
}
