// newdesign4 66 `lost-open`: the node's marks read safely, the feed opens a lost card on 66, the redesign's screen (T-090.8).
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
  assert.match(f, /<RwScreen name="feed"[\s\S]{0,600}hidden=\{lostOpen \? true : undefined\}>/, "Feed.tsx: the feed stays over the open lost notice");
  assert.match(readFileSync(new URL("../../tokens/rw.css", import.meta.url), "utf8"), /\n\.rw-screen\[hidden\] \{ display: none; \}/, "rw.css: a hidden screen keeps its grid and stays in sight");
  // review-panel 15.11 and back-walk LK: display:none dropped the focused tile; it takes the focus back when 66 closes
  assert.match(f, /if \(lostOpen && !keptFocus\.current\) keptFocus\.current = document\.activeElement;/, "Feed.tsx: the focused tile is not kept when 66 opens");
  assert.match(f, /if \(lostOpen \|\| !keptFocus\.current\) return;\n    if \(keptFocus\.current instanceof HTMLElement && keptFocus\.current\.isConnected\) keptFocus\.current\.focus\(/, "Feed.tsx: the tile does not take the focus back when 66 closes");
  assert.match(f, /\{card && card\.kind !== "lost" && card\.kind !== "stray" && \(/, "Feed.tsx: a lost card would open the phrase card too");
});

test("66: the redesign's screen, the marks in a list, the two zoom buttons, the author's flyer", () => {
  const c = readFileSync(new URL("./LostOpen.tsx", import.meta.url), "utf8");
  assert.match(c, /<RwScreen name="lost" [^>]*data-state=\{mine \? "mine" : "open"\} tab="feed" sub>/, "LostOpen.tsx: 66 is not the redesign's screen, or has lost its state");
  assert.doesNotMatch(c, /nd4\//, "LostOpen.tsx: the archive's drawing is back");
  assert.match(c, /client\.seenMarks\(card\.id\)/, "LostOpen.tsx: the marks are not read from the node");
  for (const id of ["lost-menu", "lost-since", "lost-text", "lost-seen-count", "lost-marks", "lost-marks-none", "lost-mark", "lost-message", "lost-seen-here", "lost-found-mark", "lost-flyer"]) assert.ok(c.includes(`data-testid="${id}"`), `LostOpen.tsx: no ${id}`);
  assert.match(c, /void onLike\(card\); \}\} data-testid="lost-message"/, "LostOpen.tsx: «Message the owner» does nothing");
  const s = readFileSync(new URL("./LostSeen.tsx", import.meta.url), "utf8");
  for (const [press, id] of [["onIn", "map-in"], ["onOut", "map-out"]]) assert.ok(s.includes(`onClick={${press}} data-testid="${id}"`), `LostSeen.tsx: ${id} does nothing`);
  assert.equal(c.split("<Zoom ").length - 1, 2, "LostOpen.tsx: no zoom over the list or on the map");
  assert.match(c, /goSpot\(\{ at: "flyer", id: card\.id, text: card\.text \}\)/, "LostOpen.tsx: the flyer is not this notice's");
});
