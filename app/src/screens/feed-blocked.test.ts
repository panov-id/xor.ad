// newdesign4 47 feed-blocked: the toast after blocking an author, taken from the archive (the same at 3 widths), its sample words
// gone; the feed shows it while the blocked author's phrase is gone; the words exist in RU and EN.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("47: the archive's toast, sample words gone, shown by the feed after a block", () => {
  const g = read("../nd4/screens/feed-blocked.gen.tsx");
  assert.match(g, /^\/\/ generated from docs\/newdesign4\/kit\/sosed-design-2026-10-29\/screens\/kypros-\{phone,tablet,laptop\}\.html screen 47/, "feed-blocked: not taken from the archive");
  assert.doesNotMatch(g, /Blocked\.|phrases and tables/, "feed-blocked: the archive's words are written in");
  assert.ok(g.includes('data-why="blocked"') && g.includes('role="status"'), "feed-blocked: the toast is not a status");
  const f = read("./Feed.tsx");
  assert.ok(f.includes('{gone?.why === "blocked" && <FeedBlocked text={say("app.feed.blocked_gone")} />}'), "Feed.tsx: a block shows no toast");
  const i = read("../i18n.ts");
  assert.equal(i.split('"app.feed.blocked_gone":').length - 1, 2, "i18n.ts: app.feed.blocked_gone is not in both languages");
});
