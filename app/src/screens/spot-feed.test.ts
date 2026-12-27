// newdesign4 75 spot-feed: a spot from inside in the redesign (T-090.9), the head, the pinned card and the tiles filled by
// SpotFeed from the node, «write» under a loaded spot, a joined spot opens it, a 404 shows 76.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("75: the redesign's screen, its three states, every part of it filled from the node", () => {
  const f = read("./SpotFeed.tsx");
  assert.doesNotMatch(f, /\.gen"/, "SpotFeed.tsx: the archive's drawing is back");
  assert.match(f, /<RwScreen name="spot-feed"[^>]* data-state=\{state\} tab="feed" sub/, "SpotFeed.tsx: not the redesign's screen, or it says no state");
  assert.match(f, /const state = spot \? "ready" : failed \? "failed" : "loading";/, "SpotFeed.tsx: a 503 or a throw leaves the screen loading for good");
  for (const id of ["spot-feed-back", "spot-feed-name", "spot-feed-meta", "spot-leave", "spot-feed-pinned", "spot-write", "spot-feed-list", "spot-tile"]) assert.ok(f.includes(`estid="${id}"`), `SpotFeed.tsx: no ${id}`);
  assert.match(f, /\{head && \(/, "SpotFeed.tsx: the pinned card is drawn with nothing pinned");
  assert.match(f, /\{state === "ready" && <Foot col><Button icon="write"[^\n]*data-testid="spot-write">/, "SpotFeed.tsx: «write» is not tied to a loaded spot");
  assert.match(f, /s\.closed === true \? say\("app\.spot_feed\.closed"\)/, "SpotFeed.tsx: an open spot is called closed (a member's view has no closed)");
  assert.match(f, /spot\?\.mine \? \(onManage \?\? onBack\)\(\)/, "SpotFeed.tsx: the organiser's «Leave» hits the node's 409");
  for (const slot of ["client.spot(id)", "client.spotMessages(id)", "client.leaveSpot(id)", "onGone()", "<Tile ", "<Facts "]) assert.ok(f.includes(slot), `SpotFeed.tsx: ${slot} missing`);
  assert.ok(read("./spot-parts.tsx").includes('data-testid="spot-pin-line"'), "spot-parts.tsx: the useful lines have no spot-pin-line");
});

test("75: a useful line's word stands apart from what it says", async () => {
  const { pinnedParts } = await import("./spot-logic.ts");
  assert.deepEqual(pinnedParts("Time: games at 19:00"), { head: "Time", body: "games at 19:00" });
  assert.deepEqual(pinnedParts("Come at 19:00"), { head: "", body: "Come at 19:00" });
});

test("75: every spot_feed text exists in RU and EN", () => {
  const i = read("../i18n.ts");
  for (const k of ["title", "inside", "closed", "leave", "pin_head", "here", "mine"]) assert.equal(i.split(`"app.spot_feed.${k}":`).length - 1, 2, `i18n.ts: app.spot_feed.${k} is not in both languages`);
});

test("75: a joined spot opens its feed, a 404 inside it shows 76", () => {
  const app = read("../shell/App.tsx");
  assert.match(app, /else if \(r\.status < 300\) gate\(\{ at: "spot", id: r\.body\.id \}\)/, "App.tsx: a joined spot opens nothing");
  assert.match(app, /case "spot": return seated \? <SpotFeed key=\{screen\.id\} [\s\S]{0,200}?onGone=\{\(\) => setScreen\(\{ at: "spot-gone" \}\)\}/, "App.tsx: the spot feed is not drawn, is shared by two spots, or a gone spot shows nothing");
  assert.match(read("../router.ts"), /\| \{ at: "spot"; id: string \}/, "router.ts: no spot screen");
});

test("75: a spot's address carries its id, so a reload reopens it", async () => {
  const { pathOf, seatScreen } = await import("../router.ts");
  assert.equal(pathOf({ at: "spot", id: "a1/b" }), "/spot/a1%2Fb");
  assert.deepEqual(seatScreen("/spot/a1%2Fb"), { at: "spot", id: "a1/b" }, "router.ts: /spot/<id> does not reopen the spot");
  assert.deepEqual(seatScreen("/spot/"), { at: "feed" });
});

// T-082 F29: a failed load and a load under way looked the same, an empty spot.
test("75: a failed load says so and «Try again» asks again; a load under way shows it", () => {
  const f = read("./SpotFeed.tsx");
  assert.match(f, /\{!spot && failed && \([\s\S]{0,120}?<Failed [^>]*onAgain=\{retry\} again=\{say\("app\.feed\.retry"\)\}/, "a failed spot shows no error block");
  assert.match(f, /const retry = \(\) => \{ setFailed\(false\); setTries\(\(n\) => n \+ 1\); \};/, "«Try again» asks for nothing");
  assert.match(f, /\}, \[client, id, tries\]\);/, "a new try does not run the load again");
  assert.match(f, /failed \? <div [^\n]*\n\s*: <div [^\n]*role="status" data-testid="spot-feed-loading">/, "a load under way shows nothing");
  assert.equal(read("../i18n.ts").split(`"app.spot_feed.loading":`).length - 1, 2, "i18n.ts: app.spot_feed.loading is not in both languages");
});
