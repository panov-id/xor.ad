// newdesign4 screen 103 tables-watch: a full table is the archive's own row with «watch».
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

test("103: table-row.tsx opens the watch row for a table with every seat taken, dots one per seat", () => {
  const row = read("./table-row.tsx");
  assert.match(row, /if \(!solo && c\.seated >= c\.seats\) \{\s*return \(\s*<li [^\n]*\n\s*<TableWatchScreen /, "a full table is not drawn as screen 103");
  assert.match(row, /<TableWatchDotScreen key=\{i\} seat=\{i\} \/>/, "the seat dots are lost");
  assert.match(read("../../nd4/screens/table-watch.gen.tsx"), /data-nd4-n="103"/);
});
