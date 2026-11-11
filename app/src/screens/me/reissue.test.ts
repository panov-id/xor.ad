// The pure parts of the new paper code (reissue-logic.ts). scripts/run-app-unit-tests.sh, node:test.
import assert from "node:assert/strict";
import { test } from "node:test";
import { asPaperText, doneReady, groupsAgree, nextReady, notACode, pickPlaces } from "./reissue-logic.ts";

const CODE = "K7QM2XWDPE4R9FTE";
const GROUPS = ["K7QM", "2XWD", "PE4R", "9FTE"];

test("nextReady: sixteen characters and nothing being sent", () => {
  assert.equal(nextReady(CODE, false), true);
  assert.equal(nextReady(CODE.slice(1), false), false);
  assert.equal(nextReady(CODE, true), false);
  assert.equal(nextReady("", false), false);
});
test("notACode: fewer than sixteen is the web's restore.bad, sixteen is nothing", () => {
  assert.equal(notACode(CODE.slice(0, 15)), "restore.bad");
  assert.equal(notACode(CODE), null);
});
test("doneReady: both groups whole, nothing being sent", () => {
  assert.equal(doneReady(["2XWD", "9FTE"], false), true);
  assert.equal(doneReady(["2XW", "9FTE"], false), false);
  assert.equal(doneReady(["2XWD", ""], false), false);
  assert.equal(doneReady(["2XWD", "9FTE"], true), false);
  assert.equal(doneReady([], false), false);
});
test("groupsAgree: the groups at the asked places of the new code, read as the paper is read", () => {
  assert.equal(groupsAgree(GROUPS, ["2XWD", "9FTE"], [2, 4]), true);
  assert.equal(groupsAgree(GROUPS, ["2xwd", "9fte"], [2, 4]), true);   // any case
  assert.equal(groupsAgree(GROUPS, ["PE4R", "K7QM"], [3, 1]), true);   // the archive's «group 3 and group 1»
  assert.equal(groupsAgree(GROUPS, ["2XWD", "9FTE"], [3, 1]), false);  // right groups, wrong places
  assert.equal(groupsAgree(GROUPS, ["2XWD", "9FTF"], [2, 4]), false);
  assert.equal(groupsAgree(GROUPS, ["", ""], [2, 4]), false);
  assert.equal(groupsAgree(GROUPS, ["2XWD", "9FTE"], [2, 5]), false);  // no fifth group
});
test("asPaperText: four groups of four; a short code keeps what it has", () => {
  assert.equal(asPaperText(CODE), "K7QM 2XWD PE4R 9FTE");
  assert.equal(asPaperText("K7QM2"), "K7QM 2");
  assert.equal(asPaperText(""), "");
});
test("pickPlaces: two different groups of the four, every ordered pair turns up", () => {
  const seen = new Set<string>();
  for (let k = 0; k < 1000; k++) {
    const [a, b] = pickPlaces();
    assert.ok(a >= 1 && a <= 4 && b >= 1 && b <= 4 && a !== b, `bad pair ${a},${b}`);
    seen.add(`${a},${b}`);
  }
  assert.equal(seen.size, 12, `only ${seen.size} of 12 ordered pairs in 1000 picks: ${[...seen]}`);
  assert.deepEqual(pickPlaces(() => 0), [1, 2]);
  assert.deepEqual(pickPlaces(() => 0.999), [4, 3]);
});
