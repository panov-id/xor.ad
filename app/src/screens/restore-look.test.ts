// The restore screen by docs/newdesign4 10: four fields 2×2, each a group of the paper code with its
// number; a paste lays the code out; «Continue» quiet until sixteen; the code is checked before the PIN, the PIN on the
// layout of 03/04 with its own words, and keys raised for a PIN never typed are zeroed. Read from the sources.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { spread } from "./me/restore-logic.ts";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const gate = read("./Gate.tsx");
const restore = gate.split("export function Restore(")[1] ?? "";

test("restore 10: four boxes over four fields, Continue shut until sixteen, the two other ways", () => {
  // T-090: Gate.tsx draws the redesign's (docs/design/canvas/redesign/src/entry.html restore)
  assert.doesNotMatch(gate, /nd4\/|className="nd-|className="k-/, "Gate.tsx: the archive's markup is still drawn");
  assert.match(restore, /<Entry name="restore" title=[\s\S]*data-testid="restore-code" data-shake=\{error \? "" : undefined\}[\s\S]*data-testid=\{`restore-group-\$\{i \+ 1\}`\}/, "the code has no four fields");
  assert.match(restore, /onPaste=\{\(e\) => \{ e\.preventDefault\(\); type\(i, e\.clipboardData\.getData\("text"\)\); \}\}/, "a paste is not laid out");
  assert.match(restore, /if \(e\.key === "Backspace" && !groups\[i\] && i > 0\) fields\.current\[i - 1\]\?\.focus\(\); if \(e\.key === "Enter"\) void check\(\);/, "Backspace or Enter does nothing in a field");
  assert.match(restore, /const whole = code\.length === CODE_LENGTH && !busy;[\s\S]{0,4000}<Button off=\{!whole\} wait=\{busy\} onClick=\{\(\) => void check\(\)\} data-testid="restore-go">/, "Continue is not shut until sixteen");
  assert.match(restore, /onClick=\{\(\) => onNew\(\)\} data-testid="restore-new"[\s\S]*onClick=\{\(\) => onArrive\(\)\} data-testid="restore-arrive"/, "«No paper code?» lacks its two ways");
  assert.match(read("../shell/App.tsx"), /<Restore [^\n]*onNew=\{[^\n]*onArrive=\{/, "App does not hand the restore its two ways");
});

test("restore 11: the code before the PIN, the PIN with its own words, «back» zeroes the raised keys", () => {
  assert.match(restore, /raiseCode\(code\)[\s\S]{0,400}result\.identityId !== over[\s\S]{0,300}setStage\("pin"\)/, "the PIN is not asked after the code");
  assert.match(restore, /make=\{\{ title: say\("app\.restore\.pin_title"\)/, "the PIN step has the register's words");
  assert.match(restore, /const back = \(\) => \{[\s\S]{0,120}raised\.current\?\.drop\(\)/, "«back» leaves the raised keys");
  assert.match(restore, /useEffect\(\(\) => \(\) => raised\.current\?\.drop\(\), \[\]\)/, "leaving the screen keeps the raised keys");
  assert.match(gate, /if \(!outcome\.ok\) \{ drop\(\); return \{ outcome \}; \}/, "a refused code keeps the pkcs8 copies");
});

test("restore 11: what is typed fills its field and runs on, a paste lays the whole code out", () => {
  assert.deepEqual(spread(["", "", "", ""], 0, "abcd-efgh ijkl mnop"), ["ABCD", "EFGH", "1JK1", "MN0P"]);
  assert.deepEqual(spread(["ABCD", "", "", ""], 1, "ef"), ["ABCD", "EF", "", ""]);
  assert.deepEqual(spread(["ABCD", "EFGH", "", ""], 1, "EFG"), ["ABCD", "EFG", "", ""]);
  assert.deepEqual(spread(["", "", "", ""], 3, "QRSTUVWX"), ["", "", "", "QRST"]);
});
