// The toast after blocking an author (feed-parts.tsx FeedBlocked): the feed shows it while the blocked author's phrase is gone; the words exist in RU and EN.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("47: the toast is a status, shown by the feed after a block", () => {
  const g = read("./feed-parts.tsx");
  assert.match(g, /FeedBlocked = [^\n]*<Gone why="blocked">\{p\.text\}<\/Gone>/, "feed-parts.tsx: the toast after a block says nothing");
  assert.match(g, /<Toast><span [^>]*data-testid="gone" data-why=\{why\}>/, "feed-parts.tsx: the toast has no handle");
  assert.match(read("../rw/sheet.tsx"), /className="rw-toast" role="status"/, "rw/sheet.tsx: the toast is not a status");
  const f = read("./Feed.tsx");
  assert.ok(f.includes('{gone?.why === "blocked" && <FeedBlocked text={say("app.feed.blocked_gone")} />}'), "Feed.tsx: a block shows no toast");
  const i = read("../i18n.ts");
  assert.equal(i.split('"app.feed.blocked_gone":').length - 1, 2, "i18n.ts: app.feed.blocked_gone is not in both languages");
});
