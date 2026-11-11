// The help tour stands where the archive's script puts it (newdesign4 55).
import assert from "node:assert/strict";
import { test } from "node:test";
import { tourPlace } from "./tour-place.ts";

const phone = { width: 390, height: 844 };

test("the ring is six pixels round the target, round for a small round one", () => {
  const p = tourPlace(phone, { left: 153, top: 600, width: 84, height: 84 }, 180, true);
  assert.deepEqual(p.ring, { left: 147, top: 594, width: 96, height: 96, round: true });
  assert.equal(tourPlace(phone, { left: 20, top: 100, width: 300, height: 84 }, 180, true).ring.round, false);
});

test("the card goes below if it fits, else above, centred and kept sixteen pixels in", () => {
  const top = tourPlace(phone, { left: 14, top: 100, width: 362, height: 60 }, 180, false);
  assert.deepEqual(top.card, { left: 25, top: 100 - 6 + 60 + 12 + 16, width: 340 });
  const low = tourPlace(phone, { left: 153, top: 700, width: 84, height: 84 }, 180, true);
  assert.equal(low.card.top, 694 - 16 - 180, "a target low on the screen has its card above");
  assert.ok(low.card.left >= 16 && low.card.left + 340 <= 390 - 16, "the card leaves the screen");
});

test("no room above or below: to the left, else at the top", () => {
  const tall = { width: 1440, height: 400 };
  const side = tourPlace(tall, { left: 1000, top: 40, width: 200, height: 320 }, 300, false);
  assert.equal(side.card.left, 994 - 340 - 16);
  const none = tourPlace({ width: 390, height: 400 }, { left: 14, top: 40, width: 362, height: 320 }, 300, false);
  assert.equal(none.card.top, 16);
});
