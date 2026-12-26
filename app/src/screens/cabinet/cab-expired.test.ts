// «This link has expired» (T-090.11): the redesign's frame, the node's minutes, «Send a new link».
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const SIGN = readFileSync(new URL("./SignIn.tsx", import.meta.url), "utf8");
const expired = SIGN.slice(SIGN.indexOf("export function Expired("));

test("expired: its words are the dictionary's, the crowd's test ids stay, the button asks again", () => {
  assert.ok(SIGN.includes("export function Expired("), "no Expired");
  assert.doesNotMatch(expired, /15 minutes|This link has expired|Send a new link|fresh one/, "words are written in");
  for (const piece of ['name="cabinet-expired"', 'testid="adv-expired"', 'say("app.cabinet.expired_title")', 'say("app.cabinet.expired_fresh")', 'onClick={onAgain} data-testid="adv-again"', 'say("app.cabinet.send_new")']) assert.ok(expired.includes(piece), `no ${piece}`);
});

test("expired: the minutes are LINK_MINUTES, the frame is the redesign's", () => {
  assert.match(expired, /expired_works", \{ n: LINK_MINUTES \}/, "the minutes are not LINK_MINUTES");
  assert.doesNotMatch(SIGN, /nd4|useDrawing/, "the archive's drawing is left");
});
