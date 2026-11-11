// Screen 150 «This link has expired» (newdesign4): the archive markup at three widths, the node's minutes, «Send a new link».
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const W = ["", "-tablet", "-laptop"];
const gen = W.map((w) => [w || "-phone", readFileSync(new URL(`../../nd4/screens/cab-expired${w}.gen.tsx`, import.meta.url), "utf8")] as const);
const SIGN = readFileSync(new URL("./SignIn.tsx", import.meta.url), "utf8");

test("screen 150: each width has the slots and none of the archive's words (3 of 3)", () => {
  for (const [w, src] of gen) {
    assert.doesNotMatch(src, /15 minutes|This link has expired|Send a new link|fresh one/, `cab-expired${w}: the archive's words are left`);
    for (const slot of ["p.title", "p.note", "p.again", "p.againText", "p.onAgain"]) assert.ok(src.includes(`{${slot}}`), `cab-expired${w}: no ${slot}`);
    assert.ok(src.includes('data-testid="adv-expired"') && src.includes('data-testid="adv-again"'), `cab-expired${w}: the crowd's test ids are gone`);
  }
});

test("screen 150: Expired draws the archive's screen with LINK_MINUTES", () => {
  assert.match(SIGN, /CabExpiredScreenLaptop : drawing === "tablet" \? CabExpiredScreenTablet : CabExpiredScreen/, "Expired does not pick the drawing by width");
  assert.match(SIGN, /expired_works", \{ n: LINK_MINUTES \}/, "the minutes are not LINK_MINUTES");
});
