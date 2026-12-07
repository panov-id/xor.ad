// T-043.4: the SDK asks the node for a topic only when one is set, and a feed card carries it.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { feedQuery } from "../../../depth/core/feed_query.ts";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

test("client.feed with a topic sends topic=things, without one sends no topic", () => {
  assert.equal(`/feed?${feedQuery({ lat: 1, lon: 2, radius: 1000, topic: "things" })}`, "/feed?lat=1&lon=2&radius=1000&topic=things");
  assert.equal(`/feed?${feedQuery({ lat: 1, lon: 2, radius: 1000 })}`, "/feed?lat=1&lon=2&radius=1000");
  assert.equal(feedQuery({ lat: 1, lon: 2, radius: 1000, after: "c1", topic: "activities" }).toString(), "lat=1&lon=2&radius=1000&after=c1&topic=activities");
});

test("the SDK's feed() builds its query with feedQuery and takes a topic", () => {
  const src = read("../../../depth/core/client.ts");
  assert.match(src, /async feed\(at: \{[^}]*topic\?: /);
  assert.match(src, /feedQuery\(at\)/);
});

test("FeedCard carries the node's topic, and the closed list is in feed-logic", () => {
  const src = read("./feed-logic.ts");
  assert.match(src, /interface FeedCard \{[^}]*\btopic\?: Topic \| null;/s, "FeedCard.topic is missing");
  assert.match(src, /export const TOPICS = \["neighbours", "activities", "things"\] as const;/);
});
