// newdesign4 34/35 help-feed (HELP_tours.md «Лента»): the feed's «?» opens the archive's tour (screen 55's ring and card, Tour.tsx)
// over the place line, a phrase and «write»; the kind chips' step waits for kinds on the node, so 3 steps, not 4. Words in RU and EN.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("34/35: the feed's «?» opens its tour over the place line, a phrase and «write»", () => {
  const f = read("./Feed.tsx");
  assert.ok(f.includes('target: ["radius-open", "card", "write"][n - 1]'), "Feed.tsx: the tour does not ring the place line, a phrase and «write»");
  assert.ok(f.includes('help={() => setTour(true)} helpLabel={say("app.help.label")}'), "Feed.tsx: the head's «?» opens nothing");
  assert.ok(f.includes("{tour && <Tour steps={feedTourSteps()} onClose={() => { markTourSeen(FEED_TOUR); setTour(false); }} />}"), "Feed.tsx: the tour is not drawn");
  const head = read("../nd4/screens/feed-head.gen.tsx");
  for (const id of ["radius-open"]) assert.ok(head.includes(`data-testid="${id}"`), `feed-head: no ${id} to ring`);
  assert.ok(f.includes('data-testid="write"'), "Feed.tsx: no «write» to ring");
  const i = read("../i18n.ts");
  for (const n of [1, 2, 3]) for (const k of ["title", "text"]) {
    assert.equal(i.split(`"app.tour.feed.${n}.${k}":`).length - 1, 2, `i18n.ts: app.tour.feed.${n}.${k} is not in both languages`);
  }
});
