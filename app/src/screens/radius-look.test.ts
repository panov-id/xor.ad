// docs/newdesign4 screen 48 `radius`: the feed's radius sheet is the archive's generated sheet (nd4/screens/radius-sheet.gen.tsx,
// made by render_radius in scripts/design/nd4-extract.py), one circle per radius of the app, no archive text left.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { RADII } from "./feed-logic.ts";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

test("screen 48: the generated sheet keeps the web's testids and no archive text", () => {
  const g = read("../nd4/screens/radius-sheet.gen.tsx"), body = g.split("\n").slice(1).join("\n");
  for (const id of ["radius-sheet", "radius-place", "radius-done"]) assert.match(g, new RegExp(`data-testid="${id}"`), `screen 48 lost ${id}`);
  assert.match(g, /data-testid=\{p\.testid\}/, "a circle carries its own testid");
  assert.doesNotMatch(body, /Around you|Molos|seafront|How far|\d+ km<|300 m|within 1 km|>Done</, "archive text left in screen 48");
});

test("feed-radius.tsx draws screen 48 with a circle for each of the app's radii", () => {
  const src = read("./feed-radius.tsx");
  assert.match(src, /from "\.\.\/nd4\/screens\/radius-sheet\.gen"/, "the sheet is not the archive's screen 48");
  assert.match(src, /RADII\.map\(\(r\) => <RadiusChip/, "the circles are not one per radius");
  assert.doesNotMatch(src, /k-picks|k-pick"/, "the hand-made list is back");
  assert.equal(RADII.length, 5, `the app has ${RADII.length} radii; the archive draws 4 (300 m … 10 km), the brief names the fifth`);
});

// review panel 11.11.2026: with no onPlace (no place screen behind the feed) the place tile is not a dead button
test("screen 48: the place tile is wired only when there is a place screen", () => {
  const g = read("../nd4/screens/radius-sheet.gen.tsx"), src = read("./feed-radius.tsx");
  assert.match(g, /onClick=\{p\.onPlace\} aria-disabled=\{!p\.onPlace\} data-testid="radius-place"/, "the place tile does not say it is off without onPlace");
  assert.match(g, /onPlace\?: \(\) => void/, "screen 48 still demands onPlace");
  assert.match(src, /onPlace=\{onPlace\}/, "feed-radius hands the sheet a no-op instead of its onPlace");
});
