// newdesign4 32/33: the place line over the veil while the feed goes down, the head row back on any move up.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { HEAD_PX, scrolledDown } from "./feed-scroll.ts";

test("32: past the head, a move down shows the place line", () => {
  assert.equal(scrolledDown(false, HEAD_PX, HEAD_PX + 40), true);
});

test("33: a move up hides it, at the top it is hidden", () => {
  assert.equal(scrolledDown(true, 600, 500), false);
  assert.equal(scrolledDown(true, 200, HEAD_PX - 1), false);
});

test("a jitter of a few pixels keeps what was", () => {
  assert.equal(scrolledDown(true, 500, 498), true);
  assert.equal(scrolledDown(false, 500, 502), false);
});

test("Feed.tsx draws the archive's screen 32 line on the phone only, generated from the archive", () => {
  const feed = readFileSync(new URL("./Feed.tsx", import.meta.url), "utf8");
  assert.match(feed, /if \(drawing !== "phone"\) return setDown\(false\)/, "Feed.tsx: the place line is not phone-only");
  assert.match(feed, /\{down && query === null && !card && <FeedScrollHead /, "Feed.tsx: the place line is not drawn when scrolled down");
  const gen = readFileSync(new URL("../nd4/screens/feed-scroll-head.gen.tsx", import.meta.url), "utf8");
  assert.match(gen, /screen 32 \(the veil and the place line, phone only\)/, "feed-scroll-head: not generated from screen 32");
  assert.match(gen, /onClick=\{p\.onPlace\}/, "feed-scroll-head: the place line opens nothing");
  assert.doesNotMatch(gen, />Molos<|>· 1 km</, "feed-scroll-head: the archive's sample place is written in");
});

test("43: the search row is the archive's, with its own field, «Cancel» and the count", () => {
  const feed = readFileSync(new URL("./Feed.tsx", import.meta.url), "utf8");
  assert.match(feed, /<FeedSearchRow q=\{query\}/, "Feed.tsx: the search is not screen 43's row");
  assert.doesNotMatch(feed, /k-row k-search/, "Feed.tsx: the old search row is still drawn");
  const gen = readFileSync(new URL("../nd4/screens/feed-search-row.gen.tsx", import.meta.url), "utf8");
  assert.match(gen, /data-testid="search"/, "feed-search-row: no field");
  assert.match(gen, /onClick=\{p\.onClose\}/, "feed-search-row: «Cancel» closes nothing");
  assert.doesNotMatch(gen, />coffee<|>Cancel<|live phrases within/, "feed-search-row: the archive's sample words are written in");
});

test("277: under the found phrases, the archive's foot with the ad slot and the live-only line", () => {
  const gen = readFileSync(new URL("../nd4/screens/feed-search-foot.gen.tsx", import.meta.url), "utf8");
  assert.match(gen, /\{p\.ad\}/, "feed-search-foot: no place for the ad");
  assert.match(gen, /data-testid="search-note"[^>]*>\{p\.note\}/, "feed-search-foot: the line is not the app's");
  assert.doesNotMatch(gen, /Search looks only/, "feed-search-foot: the archive's words are written in");
  const feed = readFileSync(new URL("./Feed.tsx", import.meta.url), "utf8");
  assert.match(feed, /\{searching && state === "ready" && rows\.length > 0 && <FeedSearchFoot ad=\{<AdSlot ad=\{adFor\("search-results"\)\} \/>\}/, "Feed.tsx: 277's foot is not under the found phrases");
});
