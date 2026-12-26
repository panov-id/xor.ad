// The feed's scroll (feed-scroll.ts): past the first screenful a move up brings the kinds of phrases on a phone; the search's own parts.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { HEAD_PX, scrolledUp } from "./feed-scroll.ts";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

test("33: past the first screenful, a move up shows the kinds", () => {
  assert.equal(scrolledUp(false, 600, 500), true);
});

test("33: a move down hides them, at the top they are hidden", () => {
  assert.equal(scrolledUp(true, HEAD_PX, HEAD_PX + 40), false);
  assert.equal(scrolledUp(true, 200, HEAD_PX - 1), false);
});

test("a jitter of a few pixels keeps what was", () => {
  assert.equal(scrolledUp(true, 500, 502), true);
  assert.equal(scrolledUp(false, 500, 498), false);
});

test("32: the place line stays in reach while the feed goes down: the head stands before the part that scrolls, not in it", () => {
  const feed = read("./Feed.tsx");
  const head = feed.indexOf('data-testid="radius-open"'), fill = feed.indexOf('<Fill className="k-feed-panel"');
  assert.ok(head > 0 && fill > head, "Feed.tsx: the place line scrolls away with the phrases");
});

test("43: the search row has its own field, «Cancel» and the count", () => {
  const feed = read("./Feed.tsx"), parts = read("./feed-parts.tsx");
  assert.match(feed, /<FeedSearchRow q=\{query\} onQ=\{setQuery\}/, "Feed.tsx: the search has no row, or its field writes nothing");
  assert.doesNotMatch(feed, /k-row k-search/, "Feed.tsx: the old search row is still drawn");
  assert.match(parts, /onChange=\{p\.onQ\}[^\n]*data-testid="search"/, "feed-parts.tsx: no field, or it writes nothing");
  assert.match(parts, /onClick=\{p\.onClose\} data-testid="search-close"/, "feed-parts.tsx: «Cancel» closes nothing");
  assert.match(parts, /\{p\.counted && <p [^>]*role="status" data-testid="search-count">\{p\.count\}/, "feed-parts.tsx: how many are found is not said");
});

test("277: under the found phrases, the ad slot and the live-only line", () => {
  assert.match(read("./feed-parts.tsx"), /FeedSearchFoot = [^\n]*\{p\.ad\}<p [^>]*data-testid="search-note">\{p\.note\}/, "feed-parts.tsx: no place for the ad, or the line is not the app's");
  assert.match(read("./Feed.tsx"), /\{searching && state === "ready" && rows\.length > 0 && <FeedSearchFoot ad=\{<AdSlot ad=\{adFor\("search-results"\)\} \/>\}/, "Feed.tsx: 277's foot is not under the found phrases");
});
