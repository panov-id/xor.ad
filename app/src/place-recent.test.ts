// Screen 22's «Recent» row (owner 12.11.2026 «На устройстве, 3»): three places at most, newest first, one row per point.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { RECENT_MAX, recentOf, withRecent } from "./place.ts";

const at = (name: string, lat: number) => ({ lat, lon: 13.4, name });

test("withRecent keeps three, the newest first, the same point once", () => {
  assert.equal(RECENT_MAX, 3, "the owner said three");
  let l = [at("a", 1), at("b", 2), at("c", 3)];
  l = withRecent(l, at("d", 4));
  assert.deepEqual(l.map((p) => p.name), ["d", "a", "b"], "a fourth place does not push out the oldest");
  l = withRecent(l, at("b again", 2));
  assert.deepEqual(l.map((p) => p.name), ["b again", "d", "a"], "the same point twice is two rows");
  l = withRecent(l, at("d again", 4));
  assert.deepEqual(l.map((p) => p.name), ["d again", "b again", "a"], "a point from the middle stays as a second row");
});

test("recentOf reads only good rows, and a broken store as none", () => {
  assert.deepEqual(recentOf("not json"), []);
  assert.deepEqual(recentOf(JSON.stringify([at("a", 1), { lat: "x" }, at("b", 2), at("c", 3), at("d", 4)])).map((p) => p.name), ["a", "b", "c"]);
});

test("Place.tsx remembers the chosen place and shows the recent rows first", () => {
  const src = readFileSync(new URL("./screens/me/Place.tsx", import.meta.url), "utf8");
  assert.match(src, /storePlace\(p\);\s*rememberPlace\(p\);/, "a chosen place is not remembered");
  assert.match(src, /\[\.\.\.recent\.map\([^\n]*testid="place-recent"/, "the recent rows are not on screen 22");
});
