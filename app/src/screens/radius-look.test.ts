// The feed's radius sheet (docs/newdesign4 screen 48 `radius`) in the redesign (T-090): the place and one tile per radius of the app.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { RADII } from "./feed-logic.ts";

const src = readFileSync(new URL("./feed-radius.tsx", import.meta.url), "utf8");

test("screen 48: the sheet is the redesign's and keeps the web's testids", () => {
  assert.match(src, /<SheetIn title=\{say\("app\.feed\.around"\)\} onClose=\{onDone\}>/, "the radius is not a sheet of the redesign");
  for (const id of ["radius-sheet", "radius-place", "radius-done"]) assert.ok(src.includes(`data-testid="${id}"`), `screen 48 lost ${id}`);
  assert.doesNotMatch(src, /nd4\/|\.gen"|\b(k|nd)-[a-z]/, "the archive's sheet is back");
});

test("screen 48: a tile for each of the app's radii, the chosen one pressed", () => {
  assert.match(src, /value=\{radius\} choices=\{RADII\.map\(\(r\) => \(\{ value: r, label: radiusText\(r\), testid: `radius-\$\{r\}` \}\)\)\} onPick=\{onPick\}/, "the tiles are not one per radius");
  assert.equal(RADII.length, 4, `the app has ${RADII.length} radii; there are 4 (300 m … 10 km), owner 29.11 dropped 100 m`);
});

// review panel 11.11.2026: with no onPlace (no place screen behind the feed) the place is not a dead button (rw Row without onClick is a plain line)
test("screen 48: the place is a button only when there is a place screen", () => {
  assert.match(src, /value=\{onPlace && say\("app\.feed\.change"\)\} go=\{!!onPlace\} onClick=\{onPlace\} data-testid="radius-place"/, "the place line promises a press it does not have");
});
