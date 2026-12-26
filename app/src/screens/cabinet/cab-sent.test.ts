// «Check your mail» (T-090.11): the e-mail typed on the sign-in, the link's minutes, «Send again» with no clock, since the node
// has no resend timer, only ceilings (relay/node/src/lib/adv.ts ADV_LINK_LIMITS).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const SIGN = readFileSync(new URL("./SignIn.tsx", import.meta.url), "utf8");
const CAB = readFileSync(new URL("./Cabinet.tsx", import.meta.url), "utf8");

test("sent: no sample e-mail, no countdown, no minutes written in; the title, the lines and Send again are there", () => {
  const sent = SIGN.slice(SIGN.indexOf("export function Sent("), SIGN.indexOf("export function Expired("));
  assert.ok(sent.length > 0, "no Sent");
  assert.doesNotMatch(sent, /kalinda|@gmail/, "a sample e-mail is left");
  assert.doesNotMatch(sent, /\d:\d\d|Send again in|setInterval/, "a countdown is left, the node has none");
  assert.doesNotMatch(sent, /15 minutes/, "the minutes are a text, not LINK_MINUTES");
  for (const piece of ['name="cabinet-sent"', 'testid="adv-sent"', 'say("app.cabinet.sent_title")', 'onClick={onAgain} data-testid="adv-again"', 'say("app.cabinet.send_again")']) assert.ok(sent.includes(piece), `no ${piece}`);
});

test("sent: gets the e-mail from SignIn through Cabinet and falls back without it", () => {
  assert.match(SIGN, /onSent\(email\.trim\(\)\)/, "SignIn does not hand the typed e-mail on");
  assert.match(CAB, /onSent=\{\(e\) => \{ setSentTo\(e\)/, "Cabinet does not keep the e-mail");
  assert.match(CAB, /<Sent [^>]*email=\{sentTo\}/, "Cabinet does not give Sent the e-mail");
  assert.match(SIGN, /email \? say\("app\.cabinet\.sent_to", \{ email \}\) : say\("app\.cabinet\.sent_to_none"\)/, "no line for a reload with no e-mail");
  assert.match(SIGN, /sent_works", \{ n: LINK_MINUTES \}/, "the minutes are not LINK_MINUTES");
});
