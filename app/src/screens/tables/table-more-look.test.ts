// docs/newdesign4 screen 87 `table-more`: the table's «…» is the archive's generated sheet (nd4/screens/table-more.gen.tsx, made by
// render_table_more in scripts/design/nd4-extract.py): the app's items in the archive's tiles, «Pass» and «Give up» wide, «Leave» tinted.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

test("screen 87: the generated sheet keeps table-menu, a tile per item, and no archive text", () => {
  const g = read("../../nd4/screens/table-more.gen.tsx"), body = g.split("\n").slice(1).join("\n");
  assert.match(g, /data-testid="table-menu"/, "screen 87 lost table-menu");
  assert.match(g, /data-testid=\{p\.testid\}/, "a tile carries its own testid");
  assert.doesNotMatch(body, /Checkers with Nikos|Confirm moves|Pass the move|Give up<|Pause<|New game|Leave</, "archive text left in screen 87");
});

test("Table.tsx draws screen 87: the app's items as tiles, the two wide ones first, «Leave» tinted", () => {
  const src = read("./Table.tsx");
  assert.match(src, /from "\.\.\/\.\.\/nd4\/screens\/table-more\.gen"/, "the «…» is not the archive's screen 87");
  assert.match(src, /<TableMore87 title=\{title\} wide=/, "the sheet is not TableMore87");
  assert.match(src, /x\.key === "pass" \|\| x\.key === "resign"/, "«Pass» and «Give up» are not the wide row");
  assert.match(src, /tile\("table-stand", TABLE_LEAVE_ICON, say\("table\.stand"\), stand, true\)/, "«Leave» is not the tinted tile");
  assert.doesNotMatch(src, /k-tb-menu/, "the hand-made list is back");
});
