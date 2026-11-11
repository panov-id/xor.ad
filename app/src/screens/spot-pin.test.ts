// newdesign4 78 spot-pin: the organiser's pinned message at 3 widths from the archive, its sample words gone; the one text the node
// keeps (head, then useful lines, blank ones dropped, nothing unpins); the limits match the node's; 77 opens it; its address reopens it.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("78: the archive's screen at 3 widths and its useful line, sample words gone, every slot filled by SpotPin", () => {
  for (const [f, src] of [["spot-pin", "phone"], ["spot-pin-tablet", "tablet"], ["spot-pin-laptop", "laptop"]]) {
    const g = read(`../nd4/screens/${f}.gen.tsx`);
    assert.match(g, new RegExp(`^// generated from docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-${src}\\.html screen 78`), `${f}: not taken from the archive`);
    assert.doesNotMatch(g, /Welcome!|40 \/ 140|Wi-Fi: warehouse|Taxi|Water free|second room/, `${f}: the archive's words are written in`);
    for (const id of ["spot-pin-back", "spot-pin-head", "spot-pin-count", "spot-pin-chip", "spot-pin-note", "spot-pin-save"])
      assert.ok(g.includes(`data-testid="${id}"`), `${f}: no ${id}`);
    assert.ok(g.includes("{p.lines}"), `${f}: the useful lines have no place`);
  }
  const row = read("../nd4/screens/spot-pin-row.gen.tsx");
  assert.match(row, /^\/\/ generated from docs\/newdesign4\/kit\/sosed-design-2026-10-29\/screens\/kypros-phone\.html screen 78/, "spot-pin-row: not taken from the archive");
  assert.ok(row.includes('data-testid="spot-pin-drop"'), "spot-pin-row: a line cannot be taken off");
  const f = read("./SpotPin.tsx");
  assert.ok(f.includes("client.pinSpot(id, text)") && f.includes("const text = pinnedText(head, lines, chips)"), "SpotPin.tsx: «Pin» does not reach the node");
  assert.match(f, /r\.status === 429\) setSaid/, "SpotPin.tsx: a 429 is silent");
  // review 10.11: a line break in the head shifted every line, an empty head promoted the first line, a bare chip word was pinned
  assert.match(f, /setHead\(e\.target\.value\.replace\(\/\\n\/g, " "\)\)/, "SpotPin.tsx: a line break in the head splits it on the node");
  assert.match(f, /head\.trim\(\)\.length === 0\) return setSaid\(say\("app\.spot_pin\.head_first"\)\)/, "SpotPin.tsx: an empty head lets the node make the first useful line the head");
  assert.match(f, /!bare\.has\(l\)/, "SpotPin.tsx: a chip's bare word is pinned");
  assert.match(f, /new TextEncoder\(\)\.encode\(text\)\.length > BYTES_MAX/, "SpotPin.tsx: the node's 4096 bytes are not checked");
});

test("78: the limits are the node's", () => {
  const node = read("../../../relay/node/src/routes/spots.ts");
  const f = read("./SpotPin.tsx");
  const own = (name: string) => Number(f.match(new RegExp(`export const ${name} = (\\d+)`))?.[1]);
  assert.equal(own("HEAD_MAX"), Number(node.match(/PINNED_FIRST_LINE_GRAPHEMES = (\d+)/)?.[1]), "SpotPin.tsx: the head limit differs from the node's");
  assert.equal(own("LINE_MAX"), Number(node.match(/PINNED_LINE_GRAPHEMES = (\d+)/)?.[1]), "SpotPin.tsx: a line's limit differs from the node's");
  assert.equal(own("BYTES_MAX"), Number(node.match(/PINNED_MAX_BYTES = (\d+)/)?.[1]), "SpotPin.tsx: the byte limit differs from the node's");
  assert.equal(own("LINES_MAX") + 1, Number(node.match(/PINNED_MAX_LINES = (\d+)/)?.[1]), "SpotPin.tsx: the line count differs from the node's");
});

test("78: every spot_pin text exists in RU and EN, 77 opens it, its address reopens it", async () => {
  const i = read("../i18n.ts");
  for (const k of ["title", "head", "useful", "line", "drop", "times", "lost", "rules", "address", "note", "pin", "refused", "too_long", "head_first"])
    assert.equal(i.split(`"app.spot_pin.${k}":`).length - 1, 2, `i18n.ts: app.spot_pin.${k} is not in both languages`);
  assert.match(read("../shell/App.tsx"), /onPin=\{\(\) => gate\(\{ at: "spot-pin", id: screen\.id \}\)\}/, "App.tsx: 77 does not open 78");
  assert.match(read("./SpotPin.tsx"), /\.join\("\\n"\)\.trim\(\)\.length === 0 \? null/, "SpotPin.tsx: an empty message does not unpin");
  const { pathOf, seatScreen } = await import("../router.ts");
  assert.equal(pathOf({ at: "spot-pin", id: "x/1" }), "/spots/pin/x%2F1");
  assert.deepEqual(seatScreen("/spots/pin/x%2F1"), { at: "spot-pin", id: "x/1" }, "router.ts: /spots/pin/<id> does not reopen 78");
});
