// newdesign4 64 feed-lost: a lost notice among the feed's tiles at 3 widths from the archive, its sample words gone; the feed's
// Tile draws it for kind "lost"; the badge word exists in RU and EN.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("64: the archive's lost tile at 3 widths, sample words gone, its slots filled by Tile", () => {
  for (const [f, src] of [["feed-lost", "phone"], ["feed-lost-tablet", "tablet"], ["feed-lost-laptop", "laptop"]]) {
    const g = read(`../nd4/screens/${f}.gen.tsx`);
    assert.match(g, new RegExp(`^// generated from docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-${src}\\.html screen 64`), `${f}: not taken from the archive`);
    assert.doesNotMatch(g, /Grey cat|300 m|seen 3 times|>Lost</, `${f}: the archive's words are written in`);
    for (const id of ['data-kind="lost"', 'data-testid="dist"', 'data-testid="card-open"', 'data-testid="lost-seen"'])
      assert.ok(g.includes(id), `${f}: no ${id}`);
  }
  const f = read("./feed-card.tsx");
  assert.match(f, /if \(card\.kind === "lost" \|\| card\.kind === "stray"\) \{/, "feed-card.tsx: a lost notice is drawn as a phrase");
  assert.ok(f.includes('badge={say(card.kind === "stray" ? "app.feed.stray_badge" : "app.feed.lost_badge")}'), "feed-card.tsx: the lost badge has no word");
  const i = read("../i18n.ts");
  assert.equal(i.split('"app.feed.lost_badge":').length - 1, 2, "i18n.ts: app.feed.lost_badge is not in both languages");
});
