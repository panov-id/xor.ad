// Owner 12.11.2026 «Строка архива + метка»: a «plays alone» table is the same card as the others, with the solo mark.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("a solo table nearby is the list's card, marked solo, and the sheet draws the mark on it", () => {
  const row = readFileSync(new URL("./table-row.tsx", import.meta.url), "utf8");
  assert.match(row, /<li data-testid=\{testid\} data-id=\{id\} data-solo=\{solo \|\| undefined\}>\s*\{onOpen \? \(\s*<button type="button" className="rw-tables-card /, "the solo table is not the list's card with its mark");
  const css = readFileSync(new URL("../rw-tables.css", import.meta.url), "utf8");
  assert.match(css, /li\[data-solo\] > \.rw-tables-card \{ box-shadow: var\(--rw-sh-on\); \}/, "the solo mark is not drawn on the card");
  const base = readFileSync(new URL("../../../tokens/rw.css", import.meta.url), "utf8");
  assert.match(base, /--rw-sh-on: inset 0 0 0 2p[x] var\(--rw-ink\)/, "the mark has no outline: the solo card looks as the others");
});

test("79: the solo row leads with the distance measured on the device to the table's published centre", () => {
  const row = readFileSync(new URL("./table-row.tsx", import.meta.url), "utf8");
  assert.match(row, /at\.chosen && typeof card\.lat === "number" && typeof card\.lon === "number"\s*\? distanceWord\(metresBetween\(at, \{ lat: card\.lat, lon: card\.lon \}\)\)/, "the row measures without a chosen place or not to the card's centre");
  assert.match(row, /`\$\{say\(far\.key, \{ n: far\.n \}\)\} · \$\{say\("app\.tables\.solo_line"\)\}`/, "the row does not read «300 m · plays a puzzle, join?»");
});
