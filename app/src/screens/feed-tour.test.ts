// newdesign4 34/35 help-feed (HELP_tours.md «Лента»): the feed's «?» opens the archive's tour (screen 55's ring and card, Tour.tsx)
// over the place line, a phrase and «write»; the kind chips' step waits for kinds on the node, so 3 steps, not 4. Words in RU and EN.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("34/35: the feed's «?» opens its tour over the place line, a phrase and «write»", () => {
  const f = read("./Feed.tsx");
  assert.ok(f.includes('target: ["radius-open", "card", "write"][n - 1]'), "Feed.tsx: the tour does not ring the place line, a phrase and «write»");
  assert.ok(f.includes('<Round kind="help" label={say("app.help.label")} onClick={() => setTour(true)} data-testid="feed-help" />'), "Feed.tsx: the head's «?» opens nothing");
  assert.ok(f.includes("{tour && <Tour steps={feedTourSteps()} onClose={() => { markTourSeen(FEED_TOUR); setTour(false); }} />}"), "Feed.tsx: the tour is not drawn");
  assert.match(f, /<Place [^\n]*data-testid="radius-open"/, "Feed.tsx: no place line to ring");
  assert.ok(f.includes('data-testid="write"'), "Feed.tsx: no «write» to ring");
  const i = read("../i18n.ts");
  for (const n of [1, 2, 3]) for (const k of ["title", "text"]) {
    assert.equal(i.split(`"app.tour.feed.${n}.${k}":`).length - 1, 2, `i18n.ts: app.tour.feed.${n}.${k} is not in both languages`);
  }
});

// back-walk HF: the phrase stands over the feed below 1440 and in its side panel from 1440, so a window turned across it draws the card anew
test("55: the phrase's «?» stays open when the window crosses 1440: the feed holds it, and another phrase starts without it", () => {
  const f = read("./Feed.tsx"), card = read("./feed-card.tsx");
  assert.match(f, /<CardScreen\s[\s\S]{0,700}?\btour=\{cardTour\}\s+setTour=\{setCardTour\}/, "Feed.tsx does not hold the phrase's tour");
  assert.doesNotMatch(card, /\[tour, setTour\] = useState/, "feed-card.tsx holds the tour itself: the card drawn anew at 1440 loses it");
  assert.match(f, /setCardTour\(false\);\s*setOpened\(id\);/, "Feed.tsx: the next phrase opens with the last one's tour");
  assert.match(f, /setCardTour\(false\); setOpened\(cardOf\(history\.state\)\)/, "Feed.tsx: Back leaves the tour on for the next phrase");
});
