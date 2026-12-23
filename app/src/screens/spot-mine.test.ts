// newdesign4 77 spot-mine: the organiser's spot page at 3 widths from the archive, its sample words gone, every row wired to the node,
// closing asks a second tap, the organiser reaches it from the spot's feed, and its address carries the id.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");

test("77: the archive's screen at 3 widths, its sample words gone, every slot filled by SpotMine", () => {
  for (const [f, src] of [["spot-mine", "phone"], ["spot-mine-tablet", "tablet"], ["spot-mine-laptop", "laptop"]]) {
    const g = read(`../nd4/screens/${f}.gen.tsx`);
    assert.match(g, new RegExp(`^// generated from docs/newdesign4/kit/sosed-design-2026-10-29/screens/kypros-${src}\\.html screen 77`), `${f}: not taken from the archive`);
    assert.doesNotMatch(g, /Warehouse|>128<|46\/300|Pinned message|Second room|Close the spot now|>6:00</, `${f}: the archive's words are written in`);
    for (const id of ["spot-mine-back", "spot-mine-name", "spot-mine-scans", "spot-mine-inside", "spot-mine-phrases", "spot-mine-rotate", "spot-mine-extend", "spot-mine-till", "spot-close"])
      assert.ok(g.includes(`data-testid="${id}"`), `${f}: no ${id}`);
  }
  const f = read("./SpotMine.tsx");
  for (const call of ["client.spot(id)", "client.rotateSpot(id)", "client.extendSpot(id, EXTEND_HOURS)", "client.closeSpot(id)"]) assert.ok(f.includes(call), `SpotMine.tsx: ${call} missing`);
  assert.match(f, /sure \? act\(\(\) => client\.closeSpot\(id\)/, "SpotMine.tsx: one tap closes the spot for good");
  assert.match(f, /!r\.body\.mine\) return setFailed\(true\)/, "SpotMine.tsx: a member's view is drawn as the organiser's");
  // review 10.11: a refused or rate-limited action was silent, two taps in one tick both went, «Close» stayed armed forever
  assert.match(f, /r\.status === 429\) setSaid\(say\("app\.spot_mine\.too_often"/, "SpotMine.tsx: a 429 says nothing about the wait");
  assert.match(f, /note=\{said \?\? say\("app\.spot_mine\.note"\)\}/, "SpotMine.tsx: what an action came back with is never shown");
  assert.match(f, /if \(going\.current\) return;/, "SpotMine.tsx: two taps in one tick both reach the node");
  assert.match(f, /setTimeout\(\(\) => setSure\(false\), 4000\)/, "SpotMine.tsx: «Close» stays armed after the first tap");
  assert.match(read("../shell/App.tsx"), /onClosed=\{\(\) => \{ location\.replace\("\/"\); \}\}/, "App.tsx: Back after closing reopens the closed spot's page");
});

test("77: every spot_mine text exists in RU and EN", () => {
  const i = read("../i18n.ts");
  for (const k of ["title", "open", "closed", "scans", "inside", "phrases", "pin", "no_pin", "door", "live", "rotate", "rotate_note", "till", "on", "off", "note", "close", "close_sure", "refused", "too_often", "at_most"])
    assert.equal(i.split(`"app.spot_mine.${k}":`).length - 1, 2, `i18n.ts: app.spot_mine.${k} is not in both languages`);
  assert.equal(i.split(`"app.spot_feed.manage":`).length - 1, 2, "i18n.ts: app.spot_feed.manage is not in both languages");
});

test("77: the organiser reaches it from the spot's feed, and its address reopens it", async () => {
  assert.match(read("../shell/App.tsx"), /onManage=\{\(\) => gate\(\{ at: "spot-mine", id: screen\.id \}\)\}/, "App.tsx: the organiser cannot reach 77");
  assert.match(read("./SpotFeed.tsx"), /spot\?\.mine \? \(onManage \?\? onBack\)\(\)/, "SpotFeed.tsx: the organiser's «Leave» does not open 77");
  const { pathOf, seatScreen } = await import("../router.ts");
  assert.equal(pathOf({ at: "spot-mine", id: "x/1" }), "/spots/mine/x%2F1");
  assert.deepEqual(seatScreen("/spots/mine/x%2F1"), { at: "spot-mine", id: "x/1" }, "router.ts: /spots/mine/<id> does not reopen 77");
});

// T-082 F33/F37: the archive's «Close the spot now» is flex:1 in a column of auto height — 20 px high until the app pins it.
test("77: «Close the spot now» keeps the archive's 56 px", () => {
  assert.match(read("../../tokens/kit.css"), /\[data-nd4="spot-mine"\] \[data-testid="spot-close"\] \{ flex: none !important; \}/, "spot-close is squeezed to the text's line again");
  assert.match(read("../nd4/screens/spot-mine.gen.tsx"), /data-testid="spot-close" className="btn" style=\{\{ "flex": '1', "height": '56px'/, "the generated button changed: the override may no longer be needed");
});
