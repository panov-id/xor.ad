// T-052.3: the table says the other side's move aloud (aria-live) — read off Table.tsx.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const src = readFileSync(new URL("./Table.tsx", import.meta.url), "utf8");

test("the table has a polite live line data-testid=their-move, its words from app.table.their_moved by theirMove", () => {
  const tag = src.match(/<[a-z]+[^<>]*data-testid="their-move"[^<>]*>/)?.[0] ?? "";
  assert.match(tag, /aria-live="polite"/, "an element data-testid=their-move with aria-live=polite");
  assert.match(src, /theirMove\(/, "the move comes from theirMove of the earlier and the new grid");
  assert.match(src, /app\.table\.their_moved/);
});
test("the line «ходит {name}» (app.table.their_move) stays", () => {
  assert.match(src, /say\("app\.table\.their_move", \{ name: mine\.name \?\? "" \}\)/);
});
