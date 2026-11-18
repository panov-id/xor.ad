// newdesign4 66 `lost-open`: the node's marks read safely, the feed opens a lost card on 66, the archive's screen at three widths.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { seenMarksOf } from "./lost-logic.ts";

test("66: the author's marks whole, a neighbour's without where; a broken mark is dropped", () => {
  const mine = seenMarksOf({ mine: true, items: [{ id: "a", where: "Molos kiosk", when: "15m", created_at: 1, dim: false }, { id: "b", when: "soon", created_at: 2, dim: false }, null] });
  assert.deepEqual(mine, { mine: true, marks: [{ id: "a", where: "Molos kiosk", when: "15m", created_at: 1, dim: false }] });
  assert.deepEqual(seenMarksOf({ mine: false, items: [{ id: "c", when: "now", created_at: 3, dim: true }] }).marks.map((m) => m.where), [undefined]);
  assert.deepEqual(seenMarksOf({ error: "not found" }), { mine: false, marks: [] });
});

test("66: a lost card opens on 66, every other card on the phrase card", () => {
  const f = readFileSync(new URL("./Feed.tsx", import.meta.url), "utf8");
  assert.match(f, /const lostOpen = card\?\.kind === "lost" \|\| card\?\.kind === "stray";/, "Feed.tsx: no lost-card flag");
  assert.match(f, /\{lostOpen && card && <LostOpen /, "Feed.tsx: a lost card does not open 66");
  // back-walk LO 15.11: the notice stood under the feed, off screen; the feed hides while 66 is open
  assert.match(f, /data-screen="feed"[\s\S]{0,400}hidden=\{lostOpen \? true : undefined\} style=\{lostOpen \? \{ display: "none" \} : undefined\}>/, "Feed.tsx: the feed stays over the open lost notice");
  // review-panel 15.11 and back-walk LK: display:none dropped the focused tile; it takes the focus back when 66 closes
  assert.match(f, /if \(lostOpen && !keptFocus\.current\) keptFocus\.current = document\.activeElement;/, "Feed.tsx: the focused tile is not kept when 66 opens");
  assert.match(f, /if \(lostOpen \|\| !keptFocus\.current\) return;\n    if \(keptFocus\.current instanceof HTMLElement && keptFocus\.current\.isConnected\) keptFocus\.current\.focus\(/, "Feed.tsx: the tile does not take the focus back when 66 closes");
  assert.match(f, /\{card && card\.kind !== "lost" && card\.kind !== "stray" && \(/, "Feed.tsx: a lost card would open the phrase card too");
});

test("66: the archive's screen by width, its sample words gone, the marks in the map's place", () => {
  const c = readFileSync(new URL("./LostOpen.tsx", import.meta.url), "utf8");
  assert.match(c, /LostOpenScreenLaptop : wide === "tablet" \? LostOpenScreenTablet : LostOpenScreen/, "LostOpen.tsx: 66 is not drawn by width");
  assert.match(c, /client\.seenMarks\(card\.id\)/, "LostOpen.tsx: the marks are not read from the node");
  for (const w of ["", "-tablet", "-laptop"]) {
    const gen = readFileSync(new URL(`../nd4/screens/lost-open${w}.gen.tsx`, import.meta.url), "utf8");
    for (const id of ["lost-menu", "lost-since", "lost-text", "lost-seen-count", "map-in", "map-out", "lost-message", "lost-seen-here"]) assert.match(gen, new RegExp(`data-testid="${id}"`), `lost-open${w}: no ${id}`);
    assert.match(gen, /\{p\.map\}/, `lost-open${w}: the map's place is not the app's`);
    assert.doesNotMatch(gen.split("\n").slice(1).join("\n"), /Mitsos|since Tuesday|seen by neighbours|I saw him here|Message the owner/, `lost-open${w}: the archive's sample words are written in`);
  }
});
