// newdesign4 screen 91 board-zoom (the line, the map with the frame, «Fit board») and 208 tavli-whole (the switch and its line).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

test("91: Table.tsx opens the zoomed board: the line, the map framed in percents, the way back", async () => {
  const src = read("./Table.tsx");
  assert.match(src, /<div className="tg-zoom" data-on="" data-testid="zoom-on">\s*<p [^\n]*role="status" data-testid="zoom-line">\{say\("app\.table\.zoom_line"\)\}<\/p>/, "the zoomed board has no line");
  assert.match(src, /data-testid="zoom-map"><i data-testid="zoom-frame" style=\{\{ left: pct\(frame\.x\), top: pct\(frame\.y\), width: pct\(frame\.w\), height: pct\(frame\.h\) \}\} \/>/, "the map frame is lost");
  assert.match(src, /<Round [^\n]*label=\{say\("app\.table\.zoom_fit"\)\}[^\n]*onClick=\{\(\) => setOn\(false\)\} data-testid="zoom-fit" \/>/, "«Fit board» does not close the zoom");
  const { zoomable } = await import("./table-logic.ts");
  assert.equal(zoomable("grid", "chess"), true);
  assert.equal(zoomable("grid", "dots"), false);
});

test("208: boards.tsx opens the half / whole switch, and the tap-a-half line on the whole board", () => {
  const src = read("./boards.tsx");
  assert.match(src, /\{b && \(\s*<div [^\n]*role="radiogroup" aria-label=\{say\("app\.table\.bg_switch"\)\} data-testid="bg-seg">/, "the switch is not drawn");
  assert.match(src, /role="radio" aria-checked=\{!whole\} onClick=\{\(\) => setWhole\(false\)\} data-testid="bg-half">\{say\("app\.table\.bg_half"\)\}/, "«Your half» does not bring the half closer");
  assert.match(src, /role="radio" aria-checked=\{whole\} onClick=\{\(\) => setWhole\(true\)\} data-testid="bg-whole">\{say\("app\.table\.bg_whole"\)\}/, "«Whole board» does not open the whole board");
  assert.match(src, /\{b && whole && !canPick && <p [^\n]*role="status" data-testid="bg-hint">\{say\("app\.table\.bg_hint"\)\}<\/p>\}/, "the whole board has no tap-a-half line");
  assert.match(src, /if \(whole && !canPick\) return setWhole\(false\);/, "a tap on a half does not bring it closer, as the line says");
  const i18n = read("../../i18n.ts");
  for (const k of ["app.table.bg_switch", "app.table.bg_half", "app.table.bg_whole", "app.table.bg_hint"]) assert.equal(i18n.split(`"${k}":`).length, 3, `${k} is not in both languages`);
});
