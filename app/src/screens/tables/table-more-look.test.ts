// docs/newdesign4 screen 87 `table-more`: the table's «…» (Table.tsx menu): the app's items as squares, «Pass» and «Give up» wide,
// «Leave» tinted.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

// The redesign's sheet of «…» (Table.tsx menu): the same items in the squares of rw, the same order.
test("Table.tsx: «…» is a titled sheet, the app's items as squares, the two wide ones first, «Leave» tinted", () => {
  const src = read("./Table.tsx");
  assert.match(src, /open\("table-more", \(\s*<SheetIn title=\{title\} onClose=\{close\}>\s*<div className="rw-tables-menu" data-testid="table-menu">/, "the «…» is not a sheet with the table's title");
  assert.match(src, /const wide = tiles\.filter\(\(x\) => x\.key === "pass" \|\| x\.key === "resign"\);/, "«Pass» and «Give up» are not the wide row");
  assert.match(src, /<Squares data-wide="">\{wide\}<\/Squares>\}\s*<Squares>\{tiles\.filter\(\(x\) => !wide\.includes\(x\)\)\}<\/Squares>/, "the wide ones are not first, or an item is lost or drawn twice");
  assert.match(read("../rw-tables.css"), /\.rw-tables-menu > \[data-wide\] \{ grid-template-columns: minmax\(0, 1fr\); \}/, "the wide ones are not the sheet's width");
  assert.match(src, /<Square key=\{testid\} data-testid=\{testid\} [^\n]*tone=\{danger \? "danger" : undefined\} onClick=\{\(\) => \{ close\(\); run\(\); \}\} \/>/, "an item does nothing, leaves the sheet open, or lost its tint");
  assert.match(src, /tile\("table-stand", "door", say\("table\.stand"\), stand, true\)/, "«Leave» is not the tinted item");
});
