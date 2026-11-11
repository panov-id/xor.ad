// The arrival screens by their sheets (arrival-1/2/3, 390 to 1920): the code on three tiles in a row, the check with
// «cancel» at the foot and the eye in the scene, the new PIN with its pad; the words of docs/newdesign4 11–13
// (kypros-phone.html), the brand's name put in, not written. Read from the source: a screen that drops one fails here.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const arrival = readFileSync(new URL("./Arrival.tsx", import.meta.url), "utf8");

test("arrival-1: the archive's screen 11 at three widths, the boxes fed from the one field, no pad and no button", () => {
  for (const name of ["ArrivalCodeScreen", "ArrivalCodeScreenTablet", "ArrivalCodeScreenLaptop"]) {
    assert.match(arrival, new RegExp(`import \\{ ${name} \\} from "\\.\\./nd4/screens/arrival-code(-tablet|-laptop)?\\.gen"`), `Arrival.tsx: ${name} is not imported`);
  }
  const code = arrival.slice(arrival.indexOf("if (!into) {"), arrival.indexOf("const ending ="));
  assert.match(code, /drawing === "laptop" \? ArrivalCodeScreenLaptop : drawing === "tablet" \? ArrivalCodeScreenTablet : ArrivalCodeScreen/, "Arrival.tsx: the code is not drawn by width");
  assert.match(code, /chars=\{Array\.from\(\{ length: MOVE_CODE_LENGTH \}/, "Arrival.tsx: the boxes are not the code's nine places");
  assert.doesNotMatch(code, /PinPad|arrive-go/, "Arrival.tsx: the code stage has a pad or a button again");
  assert.match(arrival, /if \(!into && complete\) void claim\(\)/, "Arrival.tsx: the ninth sign does not send the code");
});

test("arrival-2: the archive's screen 12 at three widths, the four tiles hold the node's four check signs, cancel goes back", () => {
  for (const name of ["ArrivalCheckScreen", "ArrivalCheckScreenTablet", "ArrivalCheckScreenLaptop"]) {
    assert.match(arrival, new RegExp(`import \\{ ${name} \\} from "\\.\\./nd4/screens/arrival-check(-tablet|-laptop)?\\.gen"`), `Arrival.tsx: ${name} is not imported`);
  }
  const check = arrival.slice(arrival.indexOf('if (!ending && state !== "approved")'), arrival.indexOf("const errorBox"));
  assert.match(check, /drawing === "laptop" \? ArrivalCheckScreenLaptop : drawing === "tablet" \? ArrivalCheckScreenTablet : ArrivalCheckScreen/, "Arrival.tsx: the check is not drawn by width");
  assert.match(check, /check=\{\[\.\.\.into\.arrival\.check\]\}/, "Arrival.tsx: the tiles are not the node's check signs");
  assert.match(check, /onCancel=\{onBack\}/, "Arrival.tsx: cancel does not go back");
  for (const w of ["", "-tablet", "-laptop"]) {
    const gen = readFileSync(new URL(`../nd4/screens/arrival-check${w}.gen.tsx`, import.meta.url), "utf8");
    assert.equal(gen.match(/data-testid="arrive-check-sign"/g)?.length, 4, `arrival-check${w}: not four sign tiles`);
    assert.match(gen, /data-testid="arrive-cancel"[^>]*onClick=\{p\.onCancel\}|onClick=\{p\.onCancel\}[^>]*data-testid="arrive-cancel"/, `arrival-check${w}: no cancel`);
    assert.doesNotMatch(gen, /Pictures don|Cancel move|Check both screens/, `arrival-check${w}: the archive's words are written in`);
  }
});

test("arrival-3: the archive's screen 13 at three widths, the PIN and its repeat in the same six places, the pad", () => {
  for (const name of ["ArrivalPinScreen", "ArrivalPinScreenTablet", "ArrivalPinScreenLaptop"]) {
    assert.match(arrival, new RegExp(`import \\{ ${name} \\} from "\\.\\./nd4/screens/arrival-pin(-tablet|-laptop)?\\.gen"`), `Arrival.tsx: ${name} is not imported`);
  }
  const approved = arrival.slice(arrival.indexOf('if (state === "approved") {'), arrival.indexOf("const errorBox"));
  assert.match(approved, /drawing === "laptop" \? ArrivalPinScreenLaptop : drawing === "tablet" \? ArrivalPinScreenTablet : ArrivalPinScreen/, "Arrival.tsx: the new PIN is not drawn by width");
  assert.match(approved, /const value = second \? again : pin;/, "Arrival.tsx: the PIN and its repeat are not one row in turn");
  assert.match(approved, /press=\{\(k\) => \(\) => \{[^]*padPressed\(value, k\)/, "Arrival.tsx: the pad does not type the PIN");
  for (const w of ["", "-tablet", "-laptop"]) {
    const gen = readFileSync(new URL(`../nd4/screens/arrival-pin${w}.gen.tsx`, import.meta.url), "utf8");
    assert.equal(gen.match(/data-testid="pad-\d"/g)?.length, 10, `arrival-pin${w}: not ten digit keys`);
    assert.match(gen, /data-testid="arrive-pin"/, `arrival-pin${w}: no PIN field`);
    assert.doesNotMatch(gen, /PIN for this device|will forget sosed|data-testid="arrive-back"/, `arrival-pin${w}: the archive's words or a back key are in`);
  }
});

test("arrival-3: no «done» foot, a matching repeat keeps the PIN by itself", () => {
  const approved = arrival.slice(arrival.indexOf('if (state === "approved") {'), arrival.indexOf("const errorBox"));
  assert.doesNotMatch(approved, /arrive-keep/, "Arrival.tsx: the new PIN still has a «done» foot");
  assert.match(arrival, /useEffect\(\(\) => \{ if \(state === "approved" && newPinReady\(pin, again\)\) void keep\(\); \}/, "Arrival.tsx: a matching repeat does not keep the PIN");
});

test("arrival 11–13: the mockup's words in English, the brand's name put in", () => {
  const dict = readFileSync(new URL("../i18n.ts", import.meta.url), "utf8");
  const en = dict.slice(dict.indexOf("app.move.in_title", dict.indexOf("app.move.in_title") + 1));
  for (const [k, v] of [["code_title", "Move {name} here"], ["code_sub", "Type the code your other device shows."],
    ["check_title", "Check both screens"], ["waiting", "Waiting for your other device…"]]) {
    assert.ok(en.includes(`"app.move.${k}": "${v}"`), `the English app.move.${k} is not the mockup's «${v}»`);
  }
  assert.doesNotMatch(dict, /"app\.move\.(in|code)_title": "[^"]*sosed/, "the brand's name is written into the words");
  assert.match(arrival, /say\("app\.move\.code_title", \{ name: brand\.name \}\)/, "Arrival.tsx does not put the brand's name in");
});
