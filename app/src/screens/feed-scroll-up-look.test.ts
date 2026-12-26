// Screen 33 nearby-scroll-up: the feed shows the kinds of phrases on a move up, on the phone only, the feed's own kind lit.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

test("33: Feed.tsx shows the kinds on the phone after a move up, not over a search or the likes", () => {
  assert.match(read("./Feed.tsx"), /drawing === "phone" && up && query === null && !likesTab && <FeedKinds topic=\{topic\} onPick=\{pickTopic\} \/>/, "Feed.tsx does not show the kinds");
});

test("33: «All» and every topic of the node have a chip; the kinds are in both languages", () => {
  assert.match(read("./feed-parts.tsx"), /\(\[null, \.\.\.TOPICS\] as const\)\.map\(\(k\) => <Chip /, "feed-parts.tsx: a kind has no chip");
  const i18n = read("../i18n.ts");
  for (const k of ["app.feed.kinds", "app.feed.kind.all", "app.feed.kind.neighbours", "app.feed.kind.activities", "app.feed.kind.things"]) assert.equal(i18n.split(`"${k}":`).length, 3, `${k} is not in both languages`);
});

test("33 (T-043.5): every kind chip picks its kind, load passes the topic to client.feed, a new topic loads the feed again", () => {
  const feed = read("./Feed.tsx");
  assert.doesNotMatch(feed, /drawn shut/, "Feed.tsx still says the kinds are drawn shut");
  assert.match(read("./feed-parts.tsx"), /on=\{topic === k\} onClick=\{\(\) => onPick\(k\)\} data-testid=\{`kind-/, "feed-parts.tsx: a chip is not lit by the feed's topic, or a press on it picks nothing");
  assert.match(feed, /client\.feed\(\{[^}]*\btopic\b[^}]*\}\)/, "load does not pass the topic to client.feed");
  assert.match(feed, /\}, \[radius, topic\]\);/, "a new topic does not start the load again");
  assert.match(feed, /setNext\(null\)/, "a new topic keeps the old cursor");
});
