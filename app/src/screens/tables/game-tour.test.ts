// newdesign4 86 help-game (HELP_tours.md «Партия»): the table's «?» opens the archive's tour (screen 55's ring and card, Tour.tsx)
// over the board, the messages, the magnifier where the board has one (screen 91) and «⋯». Words in RU and EN.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("86: the table's «?» opens its tour over the board, the messages and «⋯»", () => {
  const t = read("./Table.tsx");
  // archive 86: on the phone step 2 rings the talk button, on a wide screen the talk pane
  assert.ok(t.includes('target: ["table-board", "talk-open|table-lines", "table-more"][n - 1]'), "Table.tsx: the tour does not ring the board, the messages and «⋯»");
  assert.ok(read("../../shell/Tour.tsx").includes('testid.split("|")'), "Tour.tsx: a target \"a|b\" is not tried in turn");
  assert.ok(t.includes('onClick={() => setTour(true)} data-testid="table-help"'), "Table.tsx: the head's «?» opens nothing");
  assert.ok(t.includes("{tour && <Tour steps={gameTourSteps(!!view && zoomable(view.class, view.set))} onClose={() => { markTourSeen(GAME_TOUR); setTour(false); }} />}"), "Table.tsx: the tour is not drawn");
  for (const id of ["table-board", "table-lines", "table-more"]) assert.ok(t.includes(`data-testid="${id}"`), `Table.tsx: no ${id} to ring`);
  const i = read("../../i18n.ts");
  for (const n of [1, 2, 3]) for (const k of ["title", "text"]) {
    assert.equal(i.split(`"app.tour.game.${n}.${k}":`).length - 1, 2, `i18n.ts: app.tour.game.${n}.${k} is not in both languages`);
  }
});

test("86: on a big board the tour's third step rings the magnifier, as the archive's four steps", () => {
  const t = read("./Table.tsx");
  assert.ok(t.includes('if (zoom) steps.splice(2, 0, { target: "zoom-in"'), "Table.tsx: no magnifier step");
  assert.ok(t.includes("gameTourSteps(!!view && zoomable(view.class, view.set))"), "Table.tsx: the tour does not know the board zooms");
  assert.ok(t.includes("<ZoomInScreen"), "Table.tsx: no magnifier drawn");
  assert.ok(read("../../nd4/screens/zoom-in.gen.tsx").includes('data-testid="zoom-in"'), "zoom-in.gen.tsx (screen 90): no magnifier to ring");
  assert.ok(t.includes("onDoubleClick={() => setOn(true)}"), "Table.tsx: a double tap does not zoom, as the step says");
  const i = read("../../i18n.ts");
  for (const k of ["title", "text"]) assert.equal(i.split(`"app.tour.game.zoom.${k}":`).length - 1, 2, `i18n.ts: app.tour.game.zoom.${k} is not in both languages`);
});
