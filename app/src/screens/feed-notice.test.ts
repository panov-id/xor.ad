// T-045.8: the node sends a lost notice in the feed as `kind: "phrase"` with `notice: "lost"` (relay/node/src/routes/feed.ts,
// so a face that has not heard of a lost still shows it as a phrase). The app switches on `card.kind`, so a page from the
// node must come out of mergePage with the notice as the kind — else a lost opens as a phrase, with no «Seen him?»
// (first live walk of app-walk-lost, 10.12).
import assert from "node:assert/strict";
import { test } from "node:test";
import { mergePage, type FeedCard } from "./feed-logic.ts";

const item = (over: Record<string, unknown>): FeedCard => ({ id: "a", text: "x", mode: "m", lang: "en", like_count: 0, kind: "phrase", ...over }) as FeedCard;

test("feed: a node's notice lost or stray becomes the card's kind, a phrase stays a phrase", () => {
  const page = [item({ id: "l", notice: "lost" }), item({ id: "s", notice: "stray" }), item({ id: "p" }), item({ id: "o", kind: "offer" })];
  const kinds = Object.fromEntries(mergePage([], page).map((c) => [c.id, c.kind]));
  assert.deepEqual(kinds, { l: "lost", s: "stray", p: "phrase", o: "offer" }, "the lost notice did not become kind lost");
  const next = mergePage([item({ id: "p" })], [item({ id: "l2", notice: "lost" })], "cursor");
  assert.equal(next.find((c) => c.id === "l2")?.kind, "lost", "a later page kept the lost as a phrase");
});

test("feed: a notice the app does not open as a lost (found) leaves the kind as the node sent it", () => {
  assert.equal(mergePage([], [item({ id: "f", notice: "found" })])[0].kind, "phrase");
});
