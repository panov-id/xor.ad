// newdesign4 70 lost-found: the author's «…» on 66 marks the notice found on a second tap, then 70 is drawn; «Say thanks» is a new phrase.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("70: the author's second tap on «…» sends /found, a 200 draws 70, anything else says so", () => {
  const o = read("./LostOpen.tsx");
  assert.match(o, /if \(!asked\) \{ setAsked\(true\); setLine\(say\(mine \? "app\.lost\.found_ask"/, "LostOpen.tsx: the author's first tap does not ask first");
  assert.match(o, /client\.found\(card\.id\)\.then\(\(a\) => \{ if \(a\.status === 200\) setFound\(true\); else setLine\(say\("app\.lost\.found_failed"\)\)/);
  assert.match(o, /if \(found\) return <LostFound marks=\{marks\.length\}/, "LostOpen.tsx: 70 is not drawn after found");
  assert.match(read("./Feed.tsx"), /<LostOpen [^\n]*onThanks=\{onCompose \? \(\) => \{ closeCard\(\); onCompose\(radius\); \}/, "Feed.tsx: «Say thanks» does not open a new phrase");
});

test("70: the archive's screen at 3 widths, its sample words gone, the counts are the app's", () => {
  for (const w of ["", "-tablet", "-laptop"]) {
    const g = read(`../nd4/screens/lost-found${w}.gen.tsx`);
    assert.doesNotMatch(g, /Mitsos|41 times|Say thanks on the street|3 neighbours/, `lost-found${w}: the archive's sample is written in`);
    for (const id of ["found-head", "found-helped", "found-thanks"]) assert.ok(g.includes(`data-testid="${id}"`), `lost-found${w}: no ${id}`);
  }
  const f = read("./LostFound.tsx");
  assert.match(f, /marks > 0 \? say\("app\.found\.helped", \{ n: marks \}\) : say\("app\.found\.helped_none"\)/, "LostFound.tsx: the helpers line is not the marks' count");
});
