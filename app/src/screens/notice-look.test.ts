// The report on a phrase (feed-card.tsx MoreSheet, panels «notice» and «noticed»): a sheet of the redesign with a way back, every reason, the tick.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const card = readFileSync(new URL("./feed-card.tsx", import.meta.url), "utf8");
const panel = (from: string, to: string) => card.slice(card.indexOf(`if (panel === "${from}")`), card.indexOf(`if (panel === "${to}")`));

test("57: the report is a sheet with a way back, the reasons, the note, the good-faith tick; sent only with a reason and the tick", () => {
  const notice = panel("notice", "block");
  assert.match(notice, /<SheetIn title=\{label\("web\.card\.notice"\)\} onClose=\{close\}>/, "the report is not a sheet that closes");
  assert.match(notice, /onClick=\{\(\) => setPanel\("menu"\)\} data-testid="notice-back"/, "no way back to the menu");
  assert.match(notice, /NOTICE_WHY\.map\(\(w\) => <Chip [^\n]*on=\{why === w\} onClick=\{\(\) => setWhy\(w\)\}/, "the reasons are not there to choose");
  for (const id of ["notice-reason", "notice-bona"]) assert.ok(notice.includes(`data-testid="${id}"`), `no ${id}`);
  assert.match(notice, /<Button type="submit" [^>]*disabled=\{!why \|\| !bona\} data-testid="notice-send"/, "the report goes without a reason or the tick");
  assert.ok(!notice.includes("k-sheet-title"), "the old sheet title is back");
});

test("58: the taken report says so in the same sheet, with one way on", () => {
  const sent = panel("noticed", "notice");
  assert.match(sent, /<SheetIn title=\{label\("web\.card\.notice"\)\} onClose=\{close\}>/, "the sent report is not in the sheet");
  assert.match(sent, /data-panel="noticed"/, "the sent report has no handle");
  assert.match(sent, /onClick=\{close\} data-testid="noticed-back"/, "the sent report cannot be left");
});
