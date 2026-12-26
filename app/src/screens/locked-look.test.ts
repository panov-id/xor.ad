// docs/newdesign4 screen 09 `locked` in the redesign (T-090): Locked.tsx stands in the layout of Unlock.tsx, of the parts of rw/;
// no paper-code way out on this screen (it would step past the PIN).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

test("screen 09: the web's testids, a refusal is the web's «error» said aloud, no archive text or screen", () => {
  const src = read("./Locked.tsx");
  assert.match(src, /<RwScreen name="locked"/, "the screen lost its name");
  assert.match(src, /data-testid="lock-pin"/, "the PIN field keeps the web's testid lock-pin");
  assert.match(src, /role=\{refused !== null \? "alert" : undefined\} data-testid=\{refused !== null \? "error" : "locked-line"\}/, "a refusal is the web's «error»");
  assert.match(src, /role="timer" data-testid="locked-timer"/, "«too soon» has no clock");
  assert.match(src, /role="status" data-testid="locked-busy"/, "the wait is not said");
  assert.doesNotMatch(src, /nd4\/|className="[^"]*\b(?:k|nd)-/, "the archive's screen is still drawn");
  assert.doesNotMatch(src, />\s*(?:Locked after|Enter your PIN|Welcome back)|<script/, "archive text left");
});

test("Locked.tsx has the door on a phone and the card beside from 820, and gives no paper-code way out", () => {
  const src = read("./Locked.tsx");
  assert.match(src, /wide \? <NameCard at="side" \/> : <NameCard at="door" /, "not the layout of Unlock");
  assert.doesNotMatch(src, /PinDoor/, "the hand-made door is gone from Locked");
  assert.doesNotMatch(src, /first=|onPaper|onRestore|app\.unlock\.paper/, "a seated person does not step past the PIN");
});

// SCREENS_spec §8, as Unlock: each refusal vibrates and shakes the dots; the shake is the redesign's own (rw/pin.tsx, tokens/rw.css)
test("Locked: a refusal counts, vibrates and shakes the PIN row", () => {
  const src = read("./Locked.tsx");
  assert.match(src, /setRefusals\(\(n\) => n \+ 1\)/, "a refusal is not counted");
  assert.match(src, /navigator\.vibrate\?\.\(30\)/, "a refusal does not vibrate");
  assert.match(src, /<PinDots value=\{pin\} length=\{PIN_LENGTH\} bad=\{shake\}>/, "Locked does not hand the shake to the dots");
  assert.match(read("../rw/pin.tsx"), /className="rw-pin" data-bad=\{bad \? "" : undefined\}/, "the dots row takes no mark");
  assert.match(read("../../tokens/rw.css"), /\.rw-pin\[data-bad\] \{ animation: rw-shake /, "the marked dots row does not shake");
});
