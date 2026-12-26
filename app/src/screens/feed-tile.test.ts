// The feed's phrase tile (redesign feed-cards): the words, «fades soon» and the likes. How far it is, the open phrase says (feed-logic.ts tileMetres).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { tileFade, tileMetres, type FeedCard } from "./feed-logic.ts";

const card = (over: Partial<FeedCard> = {}): FeedCard => ({ id: "a", text: "x", mode: "m", lang: "en", like_count: 0, ...over });

test("feed tile: the distance runs from the viewer's place to the published centre, none without a point", () => {
  const m = tileMetres(card({ lat: 34.68, lon: 33.05 }), { lat: 34.67, lon: 33.05 });
  assert.ok(m !== null && Math.abs(m - 1112) < 5, `0.01° of latitude is about 1112 m, got ${m}`);
  assert.equal(tileMetres(card(), { lat: 34.67, lon: 33.05 }), null, "a card with no point got a distance");
  assert.equal(tileMetres(card({ lat: 1, lon: 1 }), null), null, "no place yet, still a distance");
  assert.equal(tileMetres(card({ lat: 34.68, lon: 33.05 }), { lat: 34.67, lon: 33.05, chosen: false }), null, "the fallback place gave a distance (owner 06.11)");
});

test("feed tile: the bar is full until the node says soon, short after", () => {
  assert.equal(tileFade(card()), "100%");
  assert.equal(tileFade(card({ soon: true })), "15%");
});

test("feed tile: the words open it, the likes and «soon» stand under, no distance on it nor on the open phrase (owner 13.12); an offer says it", () => {
  const src = readFileSync(new URL("./feed-card.tsx", import.meta.url), "utf8");
  const tiles = src.slice(src.indexOf("function Words("), src.indexOf("export const cardTourSteps"));
  assert.match(tiles, /data-size=\{saySize\(text\)\}[^\n]*onClick=\{onOpen\}/, "feed-card.tsx: the size is not by the text's length, or the words open nothing");
  assert.match(tiles, /<Likes n=\{card\.like_count\} \/>/, "feed-card.tsx: the likes are not on the tile");
  assert.match(tiles, /\{card\.soon && <span>\{say\("app\.feed\.fades_soon"\)\}/, "feed-card.tsx: «fades soon» is not on the tile");
  assert.doesNotMatch(tiles, /tileMetres|distanceWord|data-testid="dist"/, "feed-card.tsx: the distance is on a tile again");
  // owner 29.11 (OWNER_DECISIONS_RU.md:18, T-011.3): the fading bar is gone from a neighbour's tile
  const theirs = src.slice(src.indexOf("export function Tile("), src.indexOf("export function OwnTile("));
  assert.ok(theirs.length > 0 && !theirs.includes("<Life"), "feed-card.tsx: the fading bar is back on a neighbour's tile");
  assert.match(src, /const metres = tileMetres\(card, storedPlace\(\)\);/, "feed-card.tsx: the open offer does not measure how far it is");
  assert.equal(src.match(/dist=\{dist\}/g)?.length, 1, "feed-card.tsx: the open offer does not say how far it is, or a phrase does");
  assert.match(src, /<OfferChips [^\n]*dist=\{dist\}/);
  assert.match(readFileSync(new URL("./card-parts.tsx", import.meta.url), "utf8"), /dist \? <Chip icon="place" data-testid="dist">\{dist\}<\/Chip> : null/, "card-parts.tsx: the distance is not drawn");
});

test("feed tile: no app rule on a bare .tile reaches the archive's tile (the old splash's centred absolute box did)", () => {
  const css = readFileSync(new URL("./screens.css", import.meta.url), "utf8");
  const bare = [...css.matchAll(/(^|\})\s*([^{}@]*\.tile\b[^{}]*)\{/g)].map((m) => m[2].trim()).filter((sel) => !/\.tile:not\(article, \.scr \.tile\)/.test(sel));
  assert.deepEqual(bare, [], "screens.css: a .tile rule that also takes the archive's tiles");
});
