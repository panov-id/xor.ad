// Owner 29.11 (OWNER_DECISIONS_RU.md:6): the 100 m step is gone from the client. The node still takes 100, so a radius
// kept before (a place QR's step 1, a stored state) is lifted to 300 instead of being drawn.
import { test } from "node:test";
import assert from "node:assert/strict";
import { RADII, radiusOfStep, shownRadius } from "./feed-logic.ts";
import { pinched } from "./me/place-map.ts";

test("RADII has no 100 m step", () => {
  assert.deepEqual(RADII, [300, 1000, 3000, 10000]);
});

test("shownRadius: a saved 100 becomes 300, the rest stay, junk becomes 1000", () => {
  assert.equal(shownRadius(100), 300);
  assert.equal(shownRadius(300), 300);
  assert.equal(shownRadius(10000), 10000);
  assert.equal(shownRadius("100"), 300);
  assert.equal(shownRadius(undefined), 1000);
  assert.equal(shownRadius(7), 1000);
});

test("radiusOfStep: the node's step 1 (100 m) lands on 300, step 3 stays 1 km", () => {
  assert.equal(radiusOfStep(1), 300);
  assert.equal(radiusOfStep(2), 300);
  assert.equal(radiusOfStep(3), 1000);
  assert.equal(radiusOfStep(5), 10000);
  assert.equal(radiusOfStep(9), 1000);
});

test("a pinch to the tightest circle stops at 300", () => {
  assert.equal(pinched(1000, 100), 300);
});
