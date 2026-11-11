// The wizard's step lives in the address (owner 07.11.2026); the browser's Back and Forward land on a step
// (review panel 07.11 #13: Forward past the step on screen must not move the draft).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { landOn, next, pick, startWizard } from "./tables-logic.ts";

const at3 = next(next(pick(startWizard(), "durak")));

test("wizard pop: Back to an earlier step walks the draft down, the game stays picked", () => {
  const to = landOn(at3, 1);
  assert.equal(to.w.step, 1, "Back to /tables/new left the wizard on step " + to.w.step);
  assert.equal(to.w.draft.game, "durak", "Back lost the picked game");
  assert.equal(to.mend, false, "Back asked to mend the address");
});

test("wizard pop: Forward past the step on screen keeps the draft and mends the address", () => {
  const at1 = landOn(at3, 1).w;
  const to = landOn(at1, 3);
  assert.equal(to.w.step, 1, "Forward to /tables/new/3 moved the draft to step " + to.w.step + " by itself");
  assert.equal(to.mend, true, "Forward past the step did not ask for the address to come back");
});

test("wizard pop: NewTable's popstate goes through landOn and mends with replaceState", () => {
  const src = readFileSync(new URL("./NewTable.tsx", import.meta.url), "utf8");
  const pop = src.slice(src.indexOf("const onPop"), src.indexOf('addEventListener("popstate", onPop)'));
  assert.match(pop, /landOn\(cur, n\)/, "popstate in NewTable.tsx does not use landOn");
  assert.match(pop, /if \(to\.mend\) history\.replaceState/, "popstate does not mend the address on Forward");
});
