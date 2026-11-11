// docs/newdesign4 screen 09 `locked`: Locked.tsx draws the archive's generated screen (nd4/screens/locked*.gen.tsx, made by
// scripts/design/nd4-families/enter.py) at each width; no paper-code way out on this screen (it would step past the PIN).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
const WIDTHS = ["", "-tablet", "-laptop"];

test("screen 09 at 3 widths: the web's testids, the paper key unseen without onPaper, no archive text", () => {
  let n = 0;
  for (const w of WIDTHS) {
    const g = read(`../nd4/screens/locked${w}.gen.tsx`), body = g.split("\n").slice(1).join("\n");
    assert.match(g, /data-testid="lock-pin"/, `locked${w}: the PIN field keeps the web's testid lock-pin`);
    assert.match(g, /data-testid=\{p\.error \? 'error' : 'locked-line'\}/, `locked${w}: a refusal is the web's «error»`);
    assert.match(g, /"visibility": p\.onPaper \? 'visible' : 'hidden'/, `locked${w}: the paper key hides when there is no way out`);
    assert.doesNotMatch(body, /Locked after|Enter your PIN|Welcome back|<script/, `locked${w}: archive text left`);
    n++;
  }
  assert.equal(n, 3);
});

test("Locked.tsx uses the generated screen 09 at each width and gives it no paper-code way out", () => {
  const src = read("./Locked.tsx");
  for (const w of WIDTHS) assert.match(src, new RegExp(`from "\\.\\./nd4/screens/locked${w}\\.gen"`), `Locked.tsx: locked${w}`);
  assert.doesNotMatch(src, /PinDoor/, "the hand-made door is gone from Locked");
  assert.doesNotMatch(src, /onPaper=/, "Locked gives no onPaper: a seated person does not step past the PIN");
});

// SCREENS_spec §8, as Unlock and the old PinDoor: each refusal vibrates and shakes the dots; the shake is the archive's own
// kshake on the dots row, which the generator puts on screen 09 by p.shake (nd4-families/enter.py; review panel 11.11.2026)
test("Locked: a refusal counts, vibrates and shakes the PIN row with the archive's kshake", () => {
  const src = read("./Locked.tsx");
  assert.match(src, /setRefusals\(\(n\) => n \+ 1\)/, "a refusal is not counted");
  assert.match(src, /navigator\.vibrate\?\.\(30\)/, "a refusal does not vibrate");
  assert.match(src, /shake=\{shake\}/, "Locked does not hand the shake to screen 09");
  for (const w of WIDTHS) assert.match(read(`../nd4/screens/locked${w}.gen.tsx`), /className=\{p\.shake \? 'kshake' : ''\}/, `locked${w}: the dots row has no kshake by p.shake`);
});
