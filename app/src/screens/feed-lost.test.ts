// A lost notice among the feed's tiles (redesign feed-cards): the mark «Lost» or «Found» over the words; the badge words exist in RU and EN.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("64: a lost notice has its own tile: the mark, the words that open it, no likes", () => {
  const f = read("./feed-card.tsx");
  assert.match(f, /if \(card\.kind === "lost" \|\| card\.kind === "stray"\) \{/, "feed-card.tsx: a lost notice is drawn as a phrase");
  const tile = f.slice(f.indexOf('if (card.kind === "lost" || card.kind === "stray") {'), f.indexOf("const liked = card.liked === true;"));
  assert.ok(tile.includes('data-kind="lost"'), "feed-card.tsx: the lost tile has no handle");
  assert.ok(tile.includes('{say(card.kind === "stray" ? "app.feed.stray_badge" : "app.feed.lost_badge")}</Badge>'), "feed-card.tsx: the lost badge has no word");
  assert.match(tile, /<Words text=\{card\.text\} [^>]*onOpen=\{onOpen\} \/>/, "feed-card.tsx: the lost tile opens nothing");
  assert.doesNotMatch(tile, /<Likes|<Lit/, "feed-card.tsx: a lost notice is liked");
  const i = read("../i18n.ts");
  assert.equal(i.split('"app.feed.lost_badge":').length - 1, 2, "i18n.ts: app.feed.lost_badge is not in both languages");
});
