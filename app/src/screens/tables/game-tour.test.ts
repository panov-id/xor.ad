// newdesign4 86 help-game (HELP_tours.md «Партия»): the table's «?» opens the archive's tour (screen 55's ring and card, Tour.tsx)
// over the board, the messages and «⋯»; the zoom step waits for a zoom the app does not have, so 3 steps, not 4. Words in RU and EN.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("86: the table's «?» opens its tour over the board, the messages and «⋯»", () => {
  const t = read("./Table.tsx");
  assert.ok(t.includes('target: ["table-board", "table-lines", "table-more"][n - 1]'), "Table.tsx: the tour does not ring the board, the messages and «⋯»");
  assert.ok(t.includes('onClick={() => setTour(true)} data-testid="table-help"'), "Table.tsx: the head's «?» opens nothing");
  assert.ok(t.includes("{tour && <Tour steps={gameTourSteps()} onClose={() => { markTourSeen(GAME_TOUR); setTour(false); }} />}"), "Table.tsx: the tour is not drawn");
  for (const id of ["table-board", "table-lines", "table-more"]) assert.ok(t.includes(`data-testid="${id}"`), `Table.tsx: no ${id} to ring`);
  const i = read("../../i18n.ts");
  for (const n of [1, 2, 3]) for (const k of ["title", "text"]) {
    assert.equal(i.split(`"app.tour.game.${n}.${k}":`).length - 1, 2, `i18n.ts: app.tour.game.${n}.${k} is not in both languages`);
  }
});
