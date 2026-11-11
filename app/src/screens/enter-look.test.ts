// docs/newdesign4 zone 1 · Вход, screens 02..07: Register.tsx and Unlock.tsx draw the archive's generated screens
// (nd4/screens/enter-*.gen.tsx, made by scripts/design/nd4-families/enter.py), at each width; the words and moves are props.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
const WIDTHS = ["", "-tablet", "-laptop"];
const FAMILIES = ["register-1", "register-2", "register-2b", "register-3", "unlock", "unlock-error"];

test("screens 02..07: every family has its screen at 3 widths, with no archive text or script left", () => {
  let n = 0;
  for (const f of FAMILIES) for (const w of WIDTHS) {
    const g = read(`../nd4/screens/enter-${f}${w}.gen.tsx`), body = g.split("\n").slice(1).join("\n");
    assert.doesNotMatch(body, /<script|Who are you\?|Make a PIN|Repeat the PIN|Welcome back|Enter your PIN|Not quite|I wrote it down|>Continue</, `enter-${f}${w}: archive text left`);
    assert.doesNotMatch(g, /p\.key\(/, `enter-${f}${w}: a prop named key never reaches a component`);
    n++;
  }
  assert.equal(n, 18);
});

test("Register.tsx uses the generated screens 02..05 at each width; the 05a check keeps the app's own markup", () => {
  const src = read("./Register.tsx");
  for (const f of ["register-1", "register-2", "register-2b", "register-3"]) for (const w of WIDTHS)
    assert.match(src, new RegExp(`from "\\.\\./nd4/screens/enter-${f}${w}\\.gen"`), `Register.tsx: enter-${f}${w}`);
  assert.match(src, /if \(!\(step === 3 && checking\)\)/, "05a has no archive screen");
  assert.match(src, /const card = useCard\(\);/, "the name card's behaviour is nd4/panel.ts");
  assert.match(src, /data-bare=""/);
});

test("Unlock.tsx uses the generated screens 06 and 07 at each width", () => {
  const src = read("./Unlock.tsx");
  for (const f of ["unlock", "unlock-error"]) for (const w of WIDTHS)
    assert.match(src, new RegExp(`from "\\.\\./nd4/screens/enter-${f}${w}\\.gen"`), `Unlock.tsx: enter-${f}${w}`);
  assert.doesNotMatch(src, /PinDoor/, "the hand-made door is gone from Unlock");
  assert.match(src, /const card = useCard\(\);/);
});

test("nd4/panel.ts: the icons step away from a finger and hop; share and the legal links are the card's", () => {
  const p = read("../nd4/panel.ts");
  for (const w of ["pointermove", "pointerleave", "pointerdown", '".fl"', "flee(", "navigator.share"]) assert.ok(p.includes(w), `panel.ts: ${w}`);
  for (const k of ["ref", "brand", "tagline", "shareLabel", "onShare", "termsHref", "privacyHref", "version"]) assert.match(p, new RegExp(`\\b${k}\\b`), `card.${k}`);
});
