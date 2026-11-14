// Screen 79 (owner 12.11.2026 «Строка архива + метка»): a «plays alone» table is the archive row with the solo mark.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("a solo table nearby is the archive row, marked solo, and the kit draws the mark on it", () => {
  const row = readFileSync(new URL("./table-row.tsx", import.meta.url), "utf8");
  assert.match(row, /<li data-testid=\{testid\} data-id=\{id\} data-solo=\{solo \|\| undefined\}>\s*<TableNearby /, "the solo table is not the archive row with its mark");
  const kit = readFileSync(new URL("../../../tokens/kit.css", import.meta.url), "utf8");
  assert.match(kit, /li\[data-solo\] > \[data-testid="table-open"\] \{ box-shadow: inset 0 0 0 2p[x] var\(--accent\); \}/, "the solo mark is not drawn on the archive row");
});

test("79: the solo row leads with the distance measured on the device to the table's published centre", () => {
  const row = readFileSync(new URL("./table-row.tsx", import.meta.url), "utf8");
  assert.match(row, /at\.chosen && typeof card\.lat === "number" && typeof card\.lon === "number"\s*\? distanceWord\(metresBetween\(at, \{ lat: card\.lat, lon: card\.lon \}\)\)/, "the row measures without a chosen place or not to the card's centre");
  assert.match(row, /`\$\{say\(far\.key, \{ n: far\.n \}\)\} · \$\{say\("app\.tables\.solo_line"\)\}`/, "the row does not read «300 m · plays a puzzle, join?»");
});
