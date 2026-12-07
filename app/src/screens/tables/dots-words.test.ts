// T-052.1: a dots line is named in words (row, column, direction; taken) for a screen reader, not by its raw id.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

test("DotsBoard: a line's aria-label comes from web.table.edge_h|edge_v, a taken one through edge_taken, no raw id", () => {
  const src = read("./boards.tsx");
  const dots = src.slice(src.indexOf("const edgeName"), src.indexOf("// The gallows by misses"));
  assert.ok(!/aria-label=\{e\.id\}/.test(dots), "a dots line is still labelled by its raw id");
  assert.ok(dots.includes("web.table.edge_h") && dots.includes("web.table.edge_v"), "edge_h / edge_v not used");
  assert.ok(dots.includes("web.table.edge_taken"), "edge_taken not used");
});
