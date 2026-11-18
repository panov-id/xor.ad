// newdesign4 screen 91 board-zoom (the line, the map with the frame, «Fit board») and 208 tavli-whole (the switch and its line).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");

test("91: Table.tsx opens the zoomed board: the line, the map framed in percents, the way back", async () => {
  const src = read("./Table.tsx");
  assert.match(src, /<div className="tg-zoom" data-on="" data-testid="zoom-on">\s*<ZoomLineScreen /, "the zoomed board has no line");
  assert.match(src, /<ZoomMapScreen x=\{pct\(frame\.x\)\} y=\{pct\(frame\.y\)\} w=\{pct\(frame\.w\)\} h=\{pct\(frame\.h\)\} \/>/, "the map frame is lost");
  assert.match(src, /<ZoomFitScreen [^\n]*setOn\(false\)/, "«Fit board» does not close the zoom");
  assert.match(read("../../nd4/screens/zoom-map.gen.tsx"), /data-nd4-n="91"/);
  const { zoomable } = await import("./table-logic.ts");
  assert.equal(zoomable("grid", "chess"), true);
  assert.equal(zoomable("grid", "dots"), false);
});

test("208: boards.tsx opens the half / whole switch, and the tap-a-half line on the whole board", () => {
  const src = read("./boards.tsx");
  assert.match(src, /\{b && \(\s*<BgSwitchScreen /, "the switch is not drawn");
  assert.match(src, /\{b && whole && !canPick && <BgHintScreen /, "the whole board has no tap-a-half line");
  assert.match(read("../../nd4/screens/bg-switch.gen.tsx"), /data-nd4-n="208"/);
  const i18n = read("../../i18n.ts");
  for (const k of ["app.table.bg_switch", "app.table.bg_half", "app.table.bg_whole", "app.table.bg_hint"]) assert.equal(i18n.split(`"${k}":`).length, 3, `${k} is not in both languages`);
});
