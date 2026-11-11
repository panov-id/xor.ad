// Screen 149 «Check your inbox» (newdesign4, brief 07.11): the e-mail typed on 148, the link's minutes, «Send again» with
// no clock, since the node has no resend timer, only ceilings (relay/node/src/lib/adv.ts ADV_LINK_LIMITS).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const W = ["", "-tablet", "-laptop"];
const gen = W.map((w) => [w || "-phone", readFileSync(new URL(`../../nd4/screens/cab-sent${w}.gen.tsx`, import.meta.url), "utf8")] as const);
const SIGN = readFileSync(new URL("./SignIn.tsx", import.meta.url), "utf8");
const CAB = readFileSync(new URL("./Cabinet.tsx", import.meta.url), "utf8");

test("screen 149: each width carries no sample e-mail, no countdown, and the slots for the e-mail, minutes and Send again (3 of 3)", () => {
  for (const [w, src] of gen) {
    assert.doesNotMatch(src, /kalinda|@gmail/, `cab-sent${w}: the archive's sample e-mail is left`);
    assert.doesNotMatch(src, /\d:\d\d|Send again in/, `cab-sent${w}: a countdown is left, the node has none`);
    assert.doesNotMatch(src, /15 minutes/, `cab-sent${w}: the minutes are the archive's text, not LINK_MINUTES`);
    for (const slot of ["p.sentTo", "p.works", "p.againText", "p.onAgain"]) assert.ok(src.includes(`{${slot}}`), `cab-sent${w}: no ${slot}`);
  }
});

test("screen 149: Sent gets the e-mail from SignIn through Cabinet and falls back without it", () => {
  assert.match(SIGN, /onSent\(email\.trim\(\)\)/, "SignIn does not hand the typed e-mail on");
  assert.match(CAB, /onSent=\{\(e\) => \{ setSentTo\(e\)/, "Cabinet does not keep the e-mail");
  assert.match(CAB, /<Sent [^>]*email=\{sentTo\}/, "Cabinet does not give Sent the e-mail");
  assert.match(SIGN, /email \? say\("app\.cabinet\.sent_to", \{ email \}\) : say\("app\.cabinet\.sent_to_none"\)/, "no line for a reload with no e-mail");
  assert.match(SIGN, /sent_works", \{ n: LINK_MINUTES \}/, "the minutes are not LINK_MINUTES");
});
