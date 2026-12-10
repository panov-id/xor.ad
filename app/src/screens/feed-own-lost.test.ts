// T-045.9: one's own lost (or stray) from the feed opens the notice (LostOpen, data-state mine: the marks and the dots of
// «Seen him?»), not screen 37 «Your phrase». Feed.tsx sent every own card to MyPhrase before it asked whether it was a lost,
// so the owner never saw a mark (third live walk of app-walk-lost, 10.12).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { opensOwnPhrase, type FeedCard } from "./feed-logic.ts";

const card = (over: Partial<FeedCard> = {}): FeedCard => ({ id: "a", text: "x", mode: "m", lang: "en", like_count: 0, kind: "phrase", ...over });

test("feed: one's own lost or stray is not the own-phrase screen; one's own phrase is", () => {
  const own = [{ id: "a" }];
  assert.equal(opensOwnPhrase("a", card({ kind: "lost" }), own, null), false, "the owner's lost opened «Your phrase»");
  assert.equal(opensOwnPhrase("a", card({ kind: "stray" }), own, null), false, "the owner's stray opened «Your phrase»");
  assert.equal(opensOwnPhrase("a", card(), own, null), true, "the owner's phrase no longer opens «Your phrase»");
  assert.equal(opensOwnPhrase("a", card(), [], null), false, "someone else's phrase opened «Your phrase»");
  assert.equal(opensOwnPhrase("sent", null, [], "sent"), true, "the phrase just sent no longer opens «Your phrase»");
  assert.equal(opensOwnPhrase(null, null, own, null), false);
});

test("feed: Feed.tsx decides the own-phrase screen with opensOwnPhrase", () => {
  const src = readFileSync(new URL("./Feed.tsx", import.meta.url), "utf8");
  assert.match(src, /opensOwnPhrase\(opened, card, own, sentKey\)/, "Feed.tsx does not ask opensOwnPhrase");
});
