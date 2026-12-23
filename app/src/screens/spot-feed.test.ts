// newdesign4 75 spot-feed: the archive's spot from inside, its sample words gone, the head, the pinned card and the tiles filled by
// SpotFeed from the node, «write» hidden while no screen for it exists, a joined spot opens it, a 404 shows 76.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("75: the archive's screen, its sample words gone, every slot SpotFeed needs filled", () => {
  const g = read("../nd4/screens/spot-feed.gen.tsx");
  assert.match(g, /^\/\/ generated from docs\/newdesign4\/kit\/sosed-design-2026-10-29\/screens\/kypros-phone\.html screen 75/, "spot-feed: not taken from the archive");
  assert.doesNotMatch(g, /Warehouse|46 in|Welcome! Be kind|sunrise26|Lost my lighter|Leave<|>here</, "spot-feed: the archive's words are written in");
  assert.doesNotMatch(g, /composer-back/, "spot-feed: the back button wears the composer's testid");
  for (const id of ["spot-feed-back", "spot-feed-name", "spot-feed-meta", "spot-leave", "spot-feed-pinned", "spot-write"]) assert.ok(g.includes(`data-testid="${id}"`), `spot-feed: no ${id}`);
  assert.match(g, /p\.pinned &&/, "spot-feed: the pinned card is drawn with nothing pinned");
  assert.match(g, /p\.onWrite &&/, "spot-feed: «write» is drawn with nowhere to go");
  assert.match(g, /\{p\.feed\}/, "spot-feed: the tiles are not the app's");
  const f = read("./SpotFeed.tsx");
  assert.match(f, /s\.closed === true \? say\("app\.spot_feed\.closed"\)/, "SpotFeed.tsx: an open spot is called closed (a member's view has no closed)");
  assert.match(f, /spot\?\.mine \? \(onManage \?\? onBack\)\(\)/, "SpotFeed.tsx: the organiser's «Leave» hits the node's 409");
  assert.match(f, /failed \? "failed"/, "SpotFeed.tsx: a 503 or a throw leaves the screen loading for good");
  for (const slot of ["client.spot(id)", "client.spotMessages(id)", "client.leaveSpot(id)", "onGone()", "<FeedTile", "<SpotPinLine"]) assert.ok(f.includes(slot), `SpotFeed.tsx: ${slot} missing`);
});

test("75: every spot_feed text exists in RU and EN", () => {
  const i = read("../i18n.ts");
  for (const k of ["title", "inside", "closed", "leave", "pin_head", "here", "write", "mine"]) assert.equal(i.split(`"app.spot_feed.${k}":`).length - 1, 2, `i18n.ts: app.spot_feed.${k} is not in both languages`);
});

test("75: a joined spot opens its feed, a 404 inside it shows 76", () => {
  const app = read("../shell/App.tsx");
  assert.match(app, /else if \(r\.status < 300\) gate\(\{ at: "spot", id: r\.body\.id \}\)/, "App.tsx: a joined spot opens nothing");
  assert.match(app, /case "spot": return seated \? <SpotFeed [\s\S]{0,200}?onGone=\{\(\) => setScreen\(\{ at: "spot-gone" \}\)\}/, "App.tsx: the spot feed is not drawn or a gone spot shows nothing");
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
  assert.match(f, /\{!spot && failed && <FeedOffline [^>]*retryLabel=\{say\("app\.feed\.retry"\)\} onRetry=\{retry\} \/>\}/, "a failed spot shows no error block");
  assert.match(f, /const retry = \(\) => \{ setFailed\(false\); setTries\(\(n\) => n \+ 1\); \};/, "«Try again» asks for nothing");
  assert.match(f, /\}, \[client, id, tries\]\);/, "a new try does not run the load again");
  assert.match(f, /\{!spot && !failed && \(\s*<div [^>]*role="status" data-testid="spot-feed-loading">/, "a load under way shows nothing");
  assert.equal(read("../i18n.ts").split(`"app.spot_feed.loading":`).length - 1, 2, "i18n.ts: app.spot_feed.loading is not in both languages");
});
