// The query of GET /feed (T-043): the circle, the cursor, and a topic only when one is set —
// «All» sends none, so the node returns every phrase, tables and offers included.
export type FeedTopic = "neighbours" | "activities" | "things";

export function feedQuery(at: { lat: number; lon: number; radius: number; after?: string; topic?: FeedTopic | null }): URLSearchParams {
  const q = new URLSearchParams({ lat: String(at.lat), lon: String(at.lon), radius: String(at.radius) });
  if (at.after) q.set("after", at.after);
  if (at.topic) q.set("topic", at.topic);
  return q;
}
