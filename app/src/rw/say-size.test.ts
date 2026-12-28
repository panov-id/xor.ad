// T-093.8: a long word of a phrase is not torn in a narrow tile.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { saySize } from "./say-size.ts";

test("a phrase's size: by its length, and smaller for a long word", () => {
  assert.equal(saySize("Coffee by the river?"), "l");
  assert.equal(saySize(""), "l");
  assert.equal(saySize("a ".repeat(30)), "m");
  assert.equal(saySize("a ".repeat(60)), "s");
  assert.equal(saySize("Suche Schachspiel"), "m", "11 signs do not stand in a tile of 390 at the big size");
  assert.equal(saySize("Zum Schachspielen im Park"), "s", "13 signs do not stand at the middle size");
  assert.equal(saySize("Backgammon-Abend heute"), "l", "a hyphen is a place to turn the line");
});

test("a word longer than any size holds is hyphenated in the phrase's own language, a short one never", () => {
  const css = readFileSync(new URL("../../tokens/rw.css", import.meta.url), "utf8");
  const rule = css.match(/\.rw-say\[lang\] \{([^}]*)\}/)?.[1] ?? "";
  assert.match(rule, /(^|[ ;])hyphens: auto;/);
  assert.match(rule, /-webkit-hyphens: auto;/);
  assert.match(rule, /[^-]hyphenate-limit-chars: 14 5 5;/, "a short word is hyphenated");
  assert.match(rule, /-webkit-hyphenate-limit-before: 7; -webkit-hyphenate-limit-after: 7;/, "Safari hyphenates a short word");
});
