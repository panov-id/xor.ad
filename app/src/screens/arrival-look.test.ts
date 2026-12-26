// The arrival screens by the redesign's sheets arrival, arrival-check, arrival-approved (docs/design/canvas/redesign/src/move.html,
// T-090.11): the code in three cards over one real field, the check with «cancel» at the foot, the new PIN with its pad; the brand's
// name put in, not written. Read from the source: a screen that drops one fails here.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const arrival = readFileSync(new URL("./Arrival.tsx", import.meta.url), "utf8");
const parts = readFileSync(new URL("./move-parts.tsx", import.meta.url), "utf8");
/** the source between two marks; a mark that is gone is said, not read as an empty piece */
function between(from: string, to: string): string {
  const a = arrival.indexOf(from), b = arrival.indexOf(to, a);
  assert.ok(a >= 0 && b > a, `Arrival.tsx: «${from}» … «${to}» is not there`);
  return arrival.slice(a, b);
}
const code = () => between("if (!into) {", "const ending =");
const check = () => between('if (state !== "approved") {', "const second =");
const pin = () => between("const second =", "\n}\n");

test("the arrival stands on the redesign's frame, nothing of the archive is left", () => {
  assert.doesNotMatch(arrival + parts, /nd4|useDrawing/);
  assert.equal(arrival.match(/<Entry name="arrival"/g)?.length, 4, "not four faces: the code, the ending, the check, the PIN");
});

test("arrival-1: the cards are fed from the one field, no pad; the ninth sign sends the code, «Next» sends it again", () => {
  assert.match(code(), /length: MOVE_CODE_LENGTH \/ PER/, "Arrival.tsx: the cards are not the code's nine places by three");
  assert.equal(code().match(/<input /g)?.length, 1, "Arrival.tsx: the code is not one field");
  assert.match(code(), /data-testid="arrive-code"/);
  assert.doesNotMatch(code(), /<Keys/, "Arrival.tsx: the code stage has a pad again");
  assert.match(arrival, /if \(!into && complete\) void claim\(\)/, "Arrival.tsx: the ninth sign does not send the code");
  assert.match(code(), /off=\{!complete\} onClick=\{\(\) => void claim\(\)\} data-testid="arrive-go"/, "Arrival.tsx: «Next» is open before the code is whole, or does not send it");
});

test("arrival-2: the four cards hold the node's four check signs, cancel goes back", () => {
  assert.match(check(), /<Signs four chars=\{\[\.\.\.into\.arrival\.check\]\}[^>]*testid="arrive-check" signTestid="arrive-check-sign"/, "Arrival.tsx: the cards are not the node's check signs");
  assert.match(parts, /chars\.map\([^]*data-testid=\{signTestid\}/, "move-parts.tsx: not a card per sign");
  assert.match(check(), /onClick=\{onBack\} data-testid="arrive-cancel"/, "Arrival.tsx: cancel does not go back");
  assert.doesNotMatch(check(), /Pictures don|Cancel move|Check both screens/, "Arrival.tsx: words are written in");
});

test("arrival-3: the PIN and its repeat in the same six places, the pad, no way back", () => {
  assert.match(pin(), /const value = second \? again : pin;/, "Arrival.tsx: the PIN and its repeat are not one row in turn");
  assert.match(pin(), /<Keys [^]*onKey=\{\(k\) => \{[^]*padPressed\(value, k\)/, "Arrival.tsx: the pad does not type the PIN");
  assert.equal(pin().match(/data-testid="arrive-pin"/g)?.length, 1, "Arrival.tsx: not one PIN field");
  assert.match(pin(), /top\(3, false\)/, "Arrival.tsx: a back key is in");
  assert.doesNotMatch(pin(), /PIN for this device|will forget sosed|data-testid="arrive-back"/, "Arrival.tsx: words are written in, or a back key is in");
});

test("arrival-3: a matching repeat keeps the PIN by itself; «Done» is closed until then", () => {
  assert.match(arrival, /useEffect\(\(\) => \{ if \(state === "approved" && newPinReady\(pin, again\)\) void keep\(\); \}/, "Arrival.tsx: a matching repeat does not keep the PIN");
  assert.match(pin(), /off=\{!newPinReady\(pin, again\)\} onClick=\{\(\) => void keep\(\)\} data-testid="arrive-keep"/, "Arrival.tsx: «Done» is open before the PINs match");
});

test("arrival: the words in English, the brand's name put in", () => {
  const dict = readFileSync(new URL("../i18n.ts", import.meta.url), "utf8");
  const en = dict.slice(dict.indexOf("app.move.in_title", dict.indexOf("app.move.in_title") + 1));
  for (const [k, v] of [["code_title", "Move {name} here"], ["code_sub", "Type the code your other device shows."],
    ["check_title", "Check both screens"], ["waiting", "Waiting for your other device…"]]) {
    assert.ok(en.includes(`"app.move.${k}": "${v}"`), `the English app.move.${k} is not the mockup's «${v}»`);
  }
  assert.doesNotMatch(dict, /"app\.move\.(in|code)_title": "[^"]*sosed/, "the brand's name is written into the words");
  assert.match(arrival, /say\("app\.move\.code_title", \{ name: brand\.name \}\)/, "Arrival.tsx does not put the brand's name in");
});
